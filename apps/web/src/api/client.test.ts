import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, analyzePlantImage } from "./client";
import type { PreparedImage } from "@/domain/image";

function makeImage(hash = "abc"): PreparedImage {
  return {
    blob: new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" }),
    mimeType: "image/jpeg",
    hash,
    name: "x.jpg",
  };
}

const VALID_BODY = {
  result: { plantName: "Padi", healthStatus: "Sehat", healthPercentage: 90, summary: "segar" },
  cached: false,
};

function responseOf(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

beforeEach(() => vi.unstubAllGlobals());

describe("analyzePlantImage", () => {
  it("mengirim multipart & memvalidasi respons sukses", async () => {
    const fetchMock = vi.fn().mockResolvedValue(responseOf(200, VALID_BODY));
    vi.stubGlobal("fetch", fetchMock);
    const response = await analyzePlantImage(makeImage());
    expect(response.result.plantName).toBe("Padi");
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("/api/analyze");
    expect((init as RequestInit).body).toBeInstanceOf(FormData);
  });

  it("memetakan envelope error ke ApiError (kode & status)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        responseOf(502, { error: { code: "GEMINI_UNAVAILABLE", message: "Server AI sedang sibuk." } }),
      ),
    );
    const error = (await analyzePlantImage(makeImage()).catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("GEMINI_UNAVAILABLE");
    expect(error.status).toBe(502);
    expect(error.message).toBe("Server AI sedang sibuk.");
  });

  it("fallback INTERNAL bila badan respons tidak terbaca", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error("bukan json");
        },
      } as unknown as Response),
    );
    const error = (await analyzePlantImage(makeImage()).catch((e) => e)) as ApiError;
    expect(error.code).toBe("INTERNAL");
    expect(error.status).toBe(500);
  });

  it("membungkus kegagalan jaringan menjadi INTERNAL", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const error = (await analyzePlantImage(makeImage()).catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("INTERNAL");
    expect(error.message).toMatch(/server/i);
  });

  it("meneruskan AbortError apa adanya (tidak dibungkus)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Aborted", "AbortError")));
    const controller = new AbortController();
    await expect(analyzePlantImage(makeImage(), controller.signal)).rejects.toMatchObject({
      name: "AbortError",
    });
  });

  it("menolak respons sukses yang bukan envelope valid", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(responseOf(200, { salah: "bentuk" })));
    const error = (await analyzePlantImage(makeImage()).catch((e) => e)) as ApiError;
    expect(error.code).toBe("INTERNAL");
  });

  it("memakai VITE_API_BASE bila di-set", async () => {
    vi.stubEnv("VITE_API_BASE", "https://api.contoh.com");
    const fetchMock = vi.fn().mockResolvedValue(responseOf(200, VALID_BODY));
    vi.stubGlobal("fetch", fetchMock);
    await analyzePlantImage(makeImage());
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("https://api.contoh.com/api/analyze");
  });
});
