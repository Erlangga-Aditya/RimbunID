import { afterEach, describe, expect, it, vi } from "vitest";
import { PlantAnalysisResultSchema, type PlantAnalysisResult } from "@rimbunid/shared";
import { createGeminiAnalyzer, GeminiError } from "../src/services/gemini.js";
import { parseEnv } from "../src/config.js";

const VALID_BODY: PlantAnalysisResult = {
  plantName: "Padi",
  healthStatus: "Sehat",
  healthPercentage: 90,
  summary: "Lumayan segar.",
};

function okResponse(body: unknown = { candidates: [{ content: { parts: [{ text: JSON.stringify(VALID_BODY) }] } }] }) {
  return {
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue(body),
  };
}

function geminiOk(body?: unknown) {
  return vi.fn().mockResolvedValue(okResponse(body)) as unknown as ReturnType<typeof fetch>;
}

function statusResponse(status: number) {
  return {
    ok: false,
    status,
    json: vi.fn().mockResolvedValue({}),
  };
}

function geminiStatus(status: number) {
  return vi.fn().mockResolvedValue(statusResponse(status)) as unknown as ReturnType<typeof fetch>;
}

function analyzer() {
  return createGeminiAnalyzer(parseEnv({ GEMINI_API_KEY: "test-key", GEMINI_TIMEOUT_MS: "100" }));
}

afterEach(() => vi.unstubAllGlobals());

describe("createGeminiAnalyzer", () => {
  it("mem-parse respons valid (dipvalidasi skema shared)", async () => {
    vi.stubGlobal("fetch", geminiOk());
    const result = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" });
    expect(PlantAnalysisResultSchema.parse(result)).toMatchObject(VALID_BODY);
  });

  it("toleran terhadap pagar markdown di sekitar JSON", async () => {
    const fenced = {
      candidates: [{ content: { parts: [{ text: "```json\n" + JSON.stringify(VALID_BODY) + "\n```" }] } }],
    };
    vi.stubGlobal("fetch", geminiOk(fenced));
    const result = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" });
    expect(result.plantName).toBe("Padi");
  });

  it("menolak respons yang bukan JSON valid", async () => {
    vi.stubGlobal("fetch", geminiOk({ candidates: [{ content: { parts: [{ text: "maaf, ini teks bebas" }] } }] }));
    await expect(analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" })).rejects.toThrow(GeminiError);
  });

  it("menggagal dengan BAD_RESPONSE saat payload model tak lolos skema", async () => {
    vi.stubGlobal("fetch", geminiOk({ candidates: [{ content: { parts: [{ text: JSON.stringify([1, 2, 3]) }] } }] }));
    const error = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" }).catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect((error as GeminiError).code).toBe("GEMINI_BAD_RESPONSE");
  });

  it("mencoba ulang 429 lalu sukses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(statusResponse(429))
      .mockResolvedValueOnce(okResponse());
    vi.stubGlobal("fetch", fetchMock);
    const result = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" });
    expect(result.plantName).toBe("Padi");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("menyerah setelah 3x 503 → UNAVAILABLE", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(statusResponse(503));
    vi.stubGlobal("fetch", fetchMock);
    const error = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" }).catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect((error as GeminiError).code).toBe("GEMINI_UNAVAILABLE");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("memetakan 400 (key tak valid) ke error konfigurasi", async () => {
    vi.stubGlobal("fetch", geminiStatus(400));
    const error = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" }).catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect((error as GeminiError).code).toBe("INTERNAL");
  });

  it("menggagal cepat saat sinyal sudah abort sebelum memanggil API", async () => {
    const controller = new AbortController();
    controller.abort();
    const error = await analyzer()
      .analyze({ base64: "AAAA", mimeType: "image/jpeg", signal: controller.signal })
      .catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect((error as GeminiError).code).toBe("GEMINI_TIMEOUT");
  });

  it("mengganti kegagalan jaringan dengan UNAVAILABLE setelah retry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const error = await analyzer().analyze({ base64: "AAAA", mimeType: "image/jpeg" }).catch((e) => e);
    expect(error).toBeInstanceOf(GeminiError);
    expect((error as GeminiError).code).toBe("GEMINI_UNAVAILABLE");
  });
});
