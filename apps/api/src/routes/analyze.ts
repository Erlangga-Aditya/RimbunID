import type { FastifyInstance } from "fastify";
import type { AppConfig } from "../config.js";
import type { GeminiAnalyzer } from "../services/gemini.js";
import type { ResultCache } from "../services/cache.js";
import { buildCacheKey } from "../services/cache-key.js";
import { ValidationError, validateImageBuffer } from "../services/image-validation.js";

export interface AnalyzeRouteDeps {
  config: AppConfig;
  cache: ResultCache;
  analyzer: GeminiAnalyzer;
}

/**
 * POST /api/analyze — satu-satunya endpoint bisnis.
 * Alur: validasi gambar (MIME + signature + ukuran) → cek cache per hash
 * SHA-256 → analisis (dengan batas waktu via AbortController) → simpan cache.
 * Semua error ditangani registerErrorHandling sehingga envelope selalu konsisten.
 */
export function registerAnalyzeRoute(app: FastifyInstance, deps: AnalyzeRouteDeps): void {
  const { config, cache, analyzer } = deps;

  app.post("/api/analyze", async (request, reply) => {
    const file = await request.file();
    if (!file) {
      throw new ValidationError("INVALID_IMAGE", "Tidak ada gambar yang diunggah.");
    }
    const buffer = await file.toBuffer();
    const image = validateImageBuffer(buffer, file.mimetype, config.MAX_IMAGE_BYTES);

    const cachedResult = cache.get(buildCacheKey(config.GEMINI_MODEL, image.hash));
    if (cachedResult) {
      return await reply.send({ result: cachedResult, cached: true });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.GEMINI_TIMEOUT_MS);
    try {
      const result = await analyzer.analyze({ base64: image.base64, mimeType: image.mimeType, signal: controller.signal });
      cache.set(buildCacheKey(config.GEMINI_MODEL, image.hash), result);
      return await reply.send({ result, cached: false });
    } finally {
      clearTimeout(timer);
    }
  });
}
