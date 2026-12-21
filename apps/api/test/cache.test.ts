import { describe, expect, it } from "vitest";
import { ResultCache } from "../src/services/cache.js";

describe("ResultCache", () => {
  it("kembali undefined untuk hash yang belum ada", () => {
    const cache = new ResultCache(2, 1000);
    expect(cache.get("x")).toBeUndefined();
  });

  it("set lalu get mengembalikan hasil", () => {
    const result = { plantName: "Padi", healthStatus: "Sehat", healthPercentage: 90, summary: "ok" };
    const cache = new ResultCache(2, 1000);
    cache.set("h1", result);
    expect(cache.get("h1")).toEqual(result);
    expect(cache.size).toBe(1);
  });

  it("membuang entri yang melewati TTL (jam palsu)", () => {
    let now = 1_000_000;
    const cache = new ResultCache(4, 500, () => now);
    cache.set("a", { plantName: "A", healthStatus: "Sehat", healthPercentage: 50, summary: "" });
    now = 1_000_000 + 499;
    expect(cache.get("a")).toBeDefined();
    now = 1_000_000 + 500;
    expect(cache.get("a")).toBeUndefined();
  });

  it("mengusir entri paling lama (LRU) saat melewati kapasitas", () => {
    const now = 0;
    const cache = new ResultCache(2, 10_000, () => now);
    const r = (n: string) => ({ plantName: n, healthStatus: "Sehat", healthPercentage: 10, summary: "" });
    cache.set("a", r("a"));
    cache.set("b", r("b"));
    cache.get("a"); // "a" baru digunakan
    cache.set("c", r("c")); // "b" yang ter-usir
    expect(cache.get("b")).toBeUndefined();
    expect(cache.get("a")).toBeDefined();
    expect(cache.get("c")).toBeDefined();
    expect(cache.size).toBe(2);
  });
});
