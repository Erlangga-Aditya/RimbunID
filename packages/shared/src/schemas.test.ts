import { describe, expect, it } from "vitest";
import {
  AnalyzeResponseSchema,
  ApiErrorSchema,
  PLANT_ANALYSIS_PROMPT,
  PlantAnalysisResultSchema,
} from "./schemas.js";

const valid = {
  plantName: "Padi",
  healthStatus: "Sehat",
  healthPercentage: 92,
  summary: "Daun hijau segar, tidak ada bercak.",
};

describe("PlantAnalysisResultSchema", () => {
  it("mem-parse payload valid tanpa perubahan", () => {
    const out = PlantAnalysisResultSchema.parse(valid);
    expect(out).toMatchObject(valid);
  });

  it("menormalisasi field opsional kosong menjadi null", () => {
    const out = PlantAnalysisResultSchema.parse({ ...valid, possibleDisease: "   " });
    expect(out.possibleDisease).toBeNull();
  });

  it("memberi fallback saat field wajib hilang", () => {
    const out = PlantAnalysisResultSchema.parse({});
    expect(out.plantName).toBe("Tidak diketahui");
    expect(out.healthStatus).toBe("Tidak diketahui");
    expect(out.healthPercentage).toBe(0);
    expect(out.summary).toBe("");
  });

  it("membulatkan healthPercentage dari string desimal", () => {
    const out = PlantAnalysisResultSchema.parse({ ...valid, healthPercentage: "87.4" });
    expect(out.healthPercentage).toBe(87);
  });

  it("membuang healthPercentage di luar rentang 0–100", () => {
    const out = PlantAnalysisResultSchema.parse({ ...valid, healthPercentage: 140 });
    expect(out.healthPercentage).toBe(0);
  });
});

describe("AnalyzeResponseSchema", () => {
  it("membungkus result + flag cached", () => {
    const out = AnalyzeResponseSchema.parse({ result: valid, cached: true });
    expect(out.cached).toBe(true);
    expect(out.result.plantName).toBe("Padi");
  });
});

describe("ApiErrorSchema", () => {
  it("menerima envelope error yang valid", () => {
    const out = ApiErrorSchema.parse({ error: { code: "RATE_LIMITED", message: "Lambat-lambat dulu." } });
    expect(out.error.code).toBe("RATE_LIMITED");
  });

  it("menolak kode error yang tidak dikenal", () => {
    expect(() => ApiErrorSchema.parse({ error: { code: "NOPE", message: "x" } })).toThrow();
  });
});

describe("PLANT_ANALYSIS_PROMPT", () => {
  it("instruksi non-trivial yang meminta format JSON", () => {
    expect(PLANT_ANALYSIS_PROMPT.length).toBeGreaterThan(100);
    expect(PLANT_ANALYSIS_PROMPT).toContain("JSON");
    expect(PLANT_ANALYSIS_PROMPT).toContain("healthPercentage");
  });
});
