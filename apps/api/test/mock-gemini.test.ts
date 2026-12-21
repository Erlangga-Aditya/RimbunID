import { describe, expect, it } from "vitest";
import { PlantAnalysisResultSchema } from "@rimbunid/shared";
import { createMockAnalyzer } from "../src/services/mock-gemini.js";

describe("createMockAnalyzer", () => {
  it("mengembalikan hasil deterministik yang valid sesuai skema shared", async () => {
    const result = await createMockAnalyzer(0).analyze({ base64: "AAAA", mimeType: "image/jpeg" });
    expect(PlantAnalysisResultSchema.parse(result)).toMatchObject(result);
    expect(result.plantName).toBe("Padi");
    expect(result.healthPercentage).toBe(62);
  });

  it("menghormati abort (gagal cepat)", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      createMockAnalyzer(0).analyze({ base64: "AAAA", mimeType: "image/jpeg", signal: controller.signal }),
    ).rejects.toThrow();
  });
});
