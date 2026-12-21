import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

/**
 * Konfigurasi runtime API â€” divalidasi dengan Zod sehingga nilai environment
 * yang salah gagal cepat saat startup, bukan saat request.
 */
export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(8787),
  HOST: z.string().default("0.0.0.0"),
  /** Dipisah koma. Contoh: http://localhost:5173,https://RimbunID.example.com */
  CORS_ORIGINS: z.string().default("http://localhost:5173,http://localhost:4321"),
  GEMINI_API_KEY: z.string().default(""),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  MAX_IMAGE_BYTES: z.coerce.number().int().positive().default(8 * 1024 * 1024),
  CACHE_MAX_ENTRIES: z.coerce.number().int().positive().default(64),
  CACHE_TTL_MS: z.coerce.number().int().positive().default(24 * 60 * 60 * 1000),
  /** Jika diisi, API juga menyajikan build web statis (deploy satu proses). */
  SERVE_STATIC_DIR: z.string().optional(),
});

export type AppConfig = z.infer<typeof EnvSchema>;

/** Parse record environment menjadi konfigurasi valid (dipakai test tanpa dotenv). */
export function parseEnv(record: Record<string, string | undefined>): AppConfig {
  return EnvSchema.parse(record);
}

/**
 * Muat .env dari direktori yang diberikan (variabel yang sudah ada di
 * process.env selalu menang â€” sehingga override CI/E2E tetap bekerja).
 */
export function loadConfig(cwd = process.cwd()): AppConfig {
  dotenv.config({ path: path.resolve(cwd, ".env") });
  return EnvSchema.parse(process.env);
}

/**
 * Mode mock: hanya di luar produksi dan tanpa API key â€” dipakai dev & E2E
 * agar alur lengkap bisa berjalan tanpa konsumsi kuota Gemini.
 */
export function isMockMode(config: AppConfig): boolean {
  return config.NODE_ENV !== "production" && config.GEMINI_API_KEY === "";
}

/** Guard produksi: kunci wajib ada, selain itu tolak start. */
export function assertProductionConfig(config: AppConfig): void {
  if (config.NODE_ENV === "production" && config.GEMINI_API_KEY === "") {
    throw new Error("GEMINI_API_KEY wajib diisi di lingkungan produksi.");
  }
}
