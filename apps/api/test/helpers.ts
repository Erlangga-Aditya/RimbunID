import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { parseEnv, type AppConfig } from "../src/config.js";

/** Konfigurasi test default: rate limit longgar, timeout pendek, tanpa key (mock). */
export function testConfig(overrides: Partial<Record<string, string>> = {}): AppConfig {
  return parseEnv({
    NODE_ENV: "test",
    PORT: "8787",
    GEMINI_API_KEY: "",
    GEMINI_TIMEOUT_MS: "1500",
    RATE_LIMIT_MAX: "1000",
    RATE_LIMIT_WINDOW_MS: "60000",
    ...overrides,
  });
}

/** Bangun app siap inject (tanpa buka port) dengan config test. */
export function testApp(overrides: Parameters<typeof buildApp>[1] = {}, configOverrides: Partial<Record<string, string>> = {}): FastifyInstance {
  return buildApp(testConfig(configOverrides), overrides);
}
