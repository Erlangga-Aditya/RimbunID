import { describe, expect, it } from "vitest";
import { assertProductionConfig, isMockMode, parseEnv } from "../src/config.js";

describe("parseEnv", () => {
  it("memberi default yang aman saat record kosong", () => {
    const config = parseEnv({});
    expect(config.PORT).toBe(8787);
    expect(config.GEMINI_MODEL).toBe("gemini-2.5-flash");
    expect(config.RATE_LIMIT_MAX).toBe(10);
    expect(config.MAX_IMAGE_BYTES).toBe(8 * 1024 * 1024);
    expect(config.NODE_ENV).toBe("development");
  });

  it("memvalidasi nilai numerik", () => {
    const config = parseEnv({ PORT: "9000", RATE_LIMIT_MAX: "5" });
    expect(config.PORT).toBe(9000);
    expect(config.RATE_LIMIT_MAX).toBe(5);
  });

  it("menolak port di luar rentang", () => {
    expect(() => parseEnv({ PORT: "0" })).toThrow();
    expect(() => parseEnv({ PORT: "99999" })).toThrow();
  });
});

describe("isMockMode", () => {
  it("aktif di luar produksi tanpa key", () => {
    expect(isMockMode(parseEnv({ NODE_ENV: "development", GEMINI_API_KEY: "" }))).toBe(true);
    expect(isMockMode(parseEnv({ NODE_ENV: "test", GEMINI_API_KEY: "" }))).toBe(true);
  });

  it("tidak pernah aktif di produksi", () => {
    expect(isMockMode(parseEnv({ NODE_ENV: "production", GEMINI_API_KEY: "" }))).toBe(false);
    expect(isMockMode(parseEnv({ NODE_ENV: "production", GEMINI_API_KEY: "k" }))).toBe(false);
  });

  it("mati saat key terisi di dev", () => {
    expect(isMockMode(parseEnv({ NODE_ENV: "development", GEMINI_API_KEY: "k" }))).toBe(false);
  });
});

describe("assertProductionConfig", () => {
  it("tolak produksi tanpa key", () => {
    expect(() => assertProductionConfig(parseEnv({ NODE_ENV: "production", GEMINI_API_KEY: "" }))).toThrow(
      /GEMINI_API_KEY/,
    );
  });

  it("lulus produksi dengan key / dev tanpa key", () => {
    expect(() => assertProductionConfig(parseEnv({ NODE_ENV: "production", GEMINI_API_KEY: "k" }))).not.toThrow();
    expect(() => assertProductionConfig(parseEnv({ NODE_ENV: "development", GEMINI_API_KEY: "" }))).not.toThrow();
  });
});
