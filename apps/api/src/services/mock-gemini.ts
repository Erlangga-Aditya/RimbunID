import type { PlantAnalysisResult } from "@rimbunid/shared";
import { GeminiError, type GeminiAnalyzer } from "./gemini.js";

/**
 * Analyzer mock â€” dipakai mode dev/E2E tanpa API key (isMockMode) dan oleh
 * test. Hasilnya deterministik & skemanya valid sesuai PlantAnalysisResultSchema.
 */
const CANNED: PlantAnalysisResult = {
  plantName: "Padi",
  healthStatus: "Perlu Perawatan",
  healthPercentage: 62,
  summary: "Daun menunjukkan bercak kekuningan di beberapa ujung.",
  possibleDisease: "Bercak daun",
  causes: "Kelembapan tinggi dan sirkulasi udara buruk.",
  treatmentSteps: "Pangkas daun terdampak, siram secukupnya, amati 3 hari.",
  careTips: "Pastikan jarak antar tanaman cukup dan sinar matahari pagi.",
};

export function createMockAnalyzer(delayMs = 300): GeminiAnalyzer {
  return {
    async analyze({ signal }): Promise<PlantAnalysisResult> {
      if (signal?.aborted) {
        throw new GeminiError("GEMINI_TIMEOUT", "Waktu analisis habis. Silakan coba lagi.");
      }
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, delayMs);
        signal?.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(new Error("Aborted"));
          },
          { once: true },
        );
      });
      return { ...CANNED };
    },
  };
}
