import { describe, expect, it } from "vitest";
import { buildCacheKey } from "../src/services/cache-key.js";

describe("buildCacheKey", () => {
  it("stabil untuk input yang sama", () => {
    expect(buildCacheKey("gemini-2.5-flash", "hash-1", "v1")).toBe(
      buildCacheKey("gemini-2.5-flash", "hash-1", "v1"),
    );
  });

  it("berbeda bila model, versi prompt, atau foto berubah", () => {
    const base = buildCacheKey("gemini-2.5-flash", "hash-1", "v1");
    expect(buildCacheKey("gemini-2.5-flash", "hash-1", "v2")).not.toBe(base);
    expect(buildCacheKey("gemini-2.5-flash", "hash-2", "v1")).not.toBe(base);
    expect(buildCacheKey("gemini-2.5-pro", "hash-1", "v1")).not.toBe(base);
  });
});