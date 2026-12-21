import { describe, expect, it, vi } from "vitest";
import { testApp } from "./helpers.js";

const JPEG_MIN = Buffer.from("ffd8ffe000104a464946", "hex");
const PNG_BYTES = Buffer.from("89504e470d0a1a0a0000000d", "hex");

/** Susun payload multipart (satu file gambar) untuk app.inject(). */
function multipartPayload(filename: string, mimeType: string, data: Buffer): Buffer {
  const boundary = "----RimbunID-test-boundary";
  const header =
    `--${boundary}\r\n` +
    `Content-Disposition: form-data; name="image"; filename="${filename}"\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;
  const footer = `\r\n--${boundary}--`;
  return Buffer.concat([Buffer.from(header), data, Buffer.from(footer)]);
}

function injectMultipart(url: string, payload: Buffer, boundary: string) {
  return (app: Parameters<typeof app.inject>[0]) =>
    app.inject({
      method: "POST",
      url,
      headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
      payload,
    });
}

const BOUNDARY = "----RimbunID-test-boundary";

describe("POST /api/analyze", () => {
  it("berhasil: validasi + cache miss â†’ hasil segar (analyzer dipanggil sekali)", async () => {
    const analyzer = { analyze: vi.fn().mockResolvedValue({
      plantName: "Mangga", healthStatus: "Sehat", healthPercentage: 88, summary: "Baik",
    }) };
    const app = testApp({ analyzer: analyzer as never, cache: undefined } as never);
    const inject = injectMultipart("/api/analyze", multipartPayload("m.jpg", "image/jpeg", JPEG_MIN), BOUNDARY);

    const first = await inject(app);
    expect(first.statusCode).toBe(200);
    expect(first.json().result.plantName).toBe("Mangga");
    expect(first.json().cached).toBe(false);
    expect(analyzer.analyze).toHaveBeenCalledTimes(1);

    const second = await inject(app);
    expect(second.statusCode).toBe(200);
    expect(second.json().cached).toBe(true);
    expect(analyzer.analyze).toHaveBeenCalledTimes(1); // cache hit â€” tidak dipanggil lagi
  });

  it("menolak MIME yang tak didukung (400 INVALID_IMAGE)", async () => {
    const app = testApp();
    const bad = multipartPayload("x.pdf", "application/pdf", Buffer.from("%PDF"));
    const response = await injectMultipart("/api/analyze", bad, BOUNDARY)(app);
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("INVALID_IMAGE");
  });

  it("menolak klaim JPEG dengan byte PNG (400)", async () => {
    const app = testApp();
    const response = await injectMultipart("/api/analyze", multipartPayload("x.jpg", "image/jpeg", PNG_BYTES), BOUNDARY)(app);
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("INVALID_IMAGE");
  });

  it("membatasi ukuran gambar (413 IMAGE_TOO_LARGE)", async () => {
    const app = testApp({}, { MAX_IMAGE_BYTES: "9" });
    const response = await injectMultipart("/api/analyze", multipartPayload("x.jpg", "image/jpeg", JPEG_MIN), BOUNDARY)(app);
    expect(response.statusCode).toBe(413);
    expect(response.json().error.code).toBe("IMAGE_TOO_LARGE");
  });

  it("membatasi frekuensi per IP (429 RATE_LIMITED)", async () => {
    const app = testApp({}, { RATE_LIMIT_MAX: "2", RATE_LIMIT_WINDOW_MS: "60000" });
    const payload = multipartPayload("x.jpg", "image/jpeg", JPEG_MIN);
    for (let i = 0; i < 2; i++) {
      expect((await injectMultipart("/api/analyze", payload, BOUNDARY)(app)).statusCode).toBe(200);
    }
    const limited = await injectMultipart("/api/analyze", payload, BOUNDARY)(app);
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe("RATE_LIMITED");
  });

  it("memetakan timeout analyzer ke 504 GEMINI_TIMEOUT", async () => {
    const analyzer = {
      analyze: vi.fn(async () => {
        throw new (await import("../src/services/gemini.js")).GeminiError("GEMINI_TIMEOUT", "Habis.");
      }),
    };
    const app = testApp({ analyzer: analyzer as never });
    const response = await injectMultipart("/api/analyze", multipartPayload("x.jpg", "image/jpeg", JPEG_MIN), BOUNDARY)(app);
    expect(response.statusCode).toBe(504);
    expect(response.json().error.code).toBe("GEMINI_TIMEOUT");
  });

  it("health endpoint menjawab ok + flag mode", async () => {
    const app = testApp();
    const response = await app.inject({ method: "GET", url: "/api/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true, mock: true });
  });

  it("endpoint tak dikenal â†’ envelope 404", async () => {
    const app = testApp();
    const response = await app.inject({ method: "GET", url: "/api/tidak-ada" });
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("INTERNAL");
  });

  it("header keamanan & CORS terpasang", async () => {
    const app = testApp();
    const response = await app.inject({
      method: "GET",
      url: "/api/health",
      headers: { origin: "http://localhost:5173" },
    });
    expect(response.headers["content-security-policy"]).toBeDefined();
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });
});
