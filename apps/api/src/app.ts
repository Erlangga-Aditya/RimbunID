import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { isMockMode, type AppConfig } from "./config.js";
import { ResultCache } from "./services/cache.js";
import { createGeminiAnalyzer, type GeminiAnalyzer } from "./services/gemini.js";
import { createMockAnalyzer } from "./services/mock-gemini.js";
import { registerAnalyzeRoute } from "./routes/analyze.js";
import { registerErrorHandling } from "./error-handler.js";

export interface AppOverrides {
  /** Disuntik test agar analyzer/cache bisa diganti tanpa mock mode. */
  analyzer?: GeminiAnalyzer;
  cache?: ResultCache;
}

/**
 * Menyusun Fastify instance lengkap (plugin + rute + error handling).
 * Dipisah dari server.ts agar test bisa membangun app tanpa membuka port.
 */
export function buildApp(config: AppConfig, overrides: AppOverrides = {}): FastifyInstance {
  const app = Fastify({
    logger: config.NODE_ENV === "production",
    trustProxy: true,
  });

  const analyzer = overrides.analyzer ?? (isMockMode(config) ? createMockAnalyzer() : createGeminiAnalyzer(config));
  const cache = overrides.cache ?? new ResultCache(config.CACHE_MAX_ENTRIES, config.CACHE_TTL_MS);

  // Hardening: header keamanan + CSP ketat (PWA tetap berfungsi: semua aset same-origin).
  app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", "'unsafe-inline'"],
        "img-src": ["'self'", "data:", "blob:"],
        "connect-src": ["'self'"],
        "font-src": ["'self'"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
      },
    },
  });

  // CORS hanya untuk origin yang diizinkan (dev cross-origin); produksi same-origin.
  app.register(cors, {
    origin: config.CORS_ORIGINS.split(",").map((entry: string) => entry.trim()),
  });

  // Rate limit per IP — pengaman utama abuse di endpoint publik.
  app.register(rateLimit, {
    global: true,
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW_MS,
    keyGenerator: (request) => request.ip,
    errorResponseBuilder: (request, context) => {
      void request;
      void context;
      return {
        statusCode: 429,
        error: {
          code: "RATE_LIMITED",
          message: `Terlalu banyak permintaan. Silakan tunggu sebentar sebelum mencoba lagi.`,
        },
      };
    },
  });

  // Multipart: satu file, dibatasi ukuran — melebihi limit → 413 via error handler.
  app.register(multipart, {
    limits: { fileSize: config.MAX_IMAGE_BYTES, files: 1 },
  });

  app.get("/api/health", async () => ({ ok: true, mock: isMockMode(config) }));

  app.after(() => {
    registerAnalyzeRoute(app, { config, cache, analyzer });
  });
  registerErrorHandling(app);

  // Opsional: sajikan build web statis → deploy satu proses, PWA same-origin penuh.
  if (config.SERVE_STATIC_DIR) {
    app.register(fastifyStatic, { root: config.SERVE_STATIC_DIR });
    app.get("/*", async (request, reply) => {
      if (request.url.startsWith("/api/")) {
        return await reply
          .code(404)
          .send({ error: { code: "INTERNAL", message: "Endpoint tidak ditemukan." } });
      }
      return await reply.sendFile("index.html");
    });
  }

  return app;
}
