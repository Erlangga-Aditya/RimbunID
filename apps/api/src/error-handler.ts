import type { FastifyInstance } from "fastify";
import { GeminiError } from "./services/gemini.js";
import { ValidationError } from "./services/image-validation.js";

/**
 * Pemetaan error â†’ envelope API yang konsisten (kode & status sesuai
 * @rimbunid/shared). Klien web selalu menerima salah satu dari dua bentuk:
 * AnalyzeResponse | { error: { code, message } }.
 */
export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ValidationError) {
      const status = error.code === "IMAGE_TOO_LARGE" ? 413 : 400;
      return reply.code(status).send({ error: { code: error.code, message: error.message } });
    }
    if (error instanceof GeminiError) {
      const status =
        error.code === "GEMINI_TIMEOUT" ? 504 : error.code === "GEMINI_BAD_RESPONSE" ? 422 : 502;
      return reply.code(status).send({ error: { code: error.code, message: error.message } });
    }
    const errWithStatus = error as { code?: string; statusCode?: number };
    if (
      errWithStatus.code === "FST_ERR_MULTIPART_FILE_SIZE_LIMIT_EXCEEDED" ||
      errWithStatus.code === "FST_REQ_FILE_TOO_LARGE" ||
      errWithStatus.statusCode === 413
    ) {
      return reply
        .code(413)
        .send({ error: { code: "IMAGE_TOO_LARGE", message: "Ukuran gambar melebihi batas yang diizinkan." } });
    }
    if (errWithStatus.statusCode === 429) {
      return reply.code(429).send({
        error: {
          code: "RATE_LIMITED",
          message: "Terlalu banyak permintaan. Silakan tunggu sebentar sebelum mencoba lagi.",
        },
      });
    }
    request.log.error(error);
    return reply.code(500).send({ error: { code: "INTERNAL", message: "Terjadi kesalahan tak terduga. Silakan coba lagi." } });
  });

  app.setNotFoundHandler((request, reply) => {
    void request;
    return reply.code(404).send({ error: { code: "INTERNAL", message: "Endpoint tidak ditemukan." } });
  });
}
