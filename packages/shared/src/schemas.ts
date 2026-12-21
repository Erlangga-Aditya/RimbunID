import { z } from "zod";
import { normalizeHealthStatus } from "./health.js";

/**
 * Skema hasil analisis tanaman — SATU sumber kebenaran.
 * Dipakai bersama oleh API (validasi respons Gemini), Web (validasi respons
 * server + bentuk data riwayat), dan semua test. Tidak ada duplikasi bentuk.
 */
const optionalText = z
  .string()
  .nullish()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed === undefined || trimmed === "" ? null : trimmed;
  });

export const PlantAnalysisResultSchema = z.object({
  /** Id lokal riwayat — diisi oleh klien setelah disimpan. */
  id: z.number().int().positive().optional(),
  plantName: z.string().min(1).catch("Tidak diketahui"),
  healthStatus: z
    .string()
    .min(1)
    .nullish()
    .transform((value) => value?.trim() || null)
    .catch(null),
  /** Bilang bulat 0–100; nilai tak valid difallback ke 0. */
  healthPercentage: z.coerce.number().min(0).max(100).transform((v) => Math.round(v)).catch(0),
  summary: z.string().catch(""),
  possibleDisease: optionalText,
  causes: optionalText,
  treatmentSteps: optionalText,
  careTips: optionalText,
  /** Gambar (data URL) — diisi oleh klien. */
  imagePath: z.string().optional(),
  /** Timestamp unix ms — diisi oleh klien. */
  createdAt: z.number().int().optional(),
  })
  .transform((value) => ({
    ...value,
    healthStatus: normalizeHealthStatus(value.healthStatus, value.healthPercentage),
  }));

export type PlantAnalysisResult = z.infer<typeof PlantAnalysisResultSchema>;

/** Envelope sukses untuk POST /api/analyze. */
export const AnalyzeResponseSchema = z.object({
  result: PlantAnalysisResultSchema,
  /** true bila hasil diambil dari cache server (foto identik). */
  cached: z.boolean(),
});

export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;

export const ApiErrorCodeSchema = z.enum([
  "INVALID_IMAGE",
  "IMAGE_TOO_LARGE",
  "RATE_LIMITED",
  "GEMINI_TIMEOUT",
  "GEMINI_UNAVAILABLE",
  "GEMINI_BAD_RESPONSE",
  "INTERNAL",
]);

export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

/** Envelope error yang dikembalikan API. */
export const ApiErrorSchema = z.object({
  error: z.object({
    code: ApiErrorCodeSchema,
    message: z.string(),
  }),
});

export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;

/**
 * Prompt ke model Gemini (bahasa Indonesia) — disimpan di shared agar API dan
 * test memakai prompt yang sama persis.
 */
export const PLANT_ANALYSIS_PROMPT = `Analisis foto tanaman berikut. Tentukan apakah tanaman terlihat sehat atau sakit. Jika sakit, jelaskan kemungkinan penyakit atau masalahnya, penyebab yang mungkin terjadi, tingkat kesehatan tanaman dalam persentase, serta langkah penanganan dan tips perawatan yang mudah dipahami.
Berikan jawaban HANYA dalam format JSON murni dengan field:
{
  "plantName": "Nama Tanaman",
  "healthStatus": "Sehat / Perlu Perawatan / Kritis",
  "healthPercentage": 80,
  "summary": "Ringkasan kondisi tanaman",
  "possibleDisease": "Nama penyakit",
  "causes": "Penyebab penyakit",
  "treatmentSteps": "Langkah penanganan",
  "careTips": "Tips perawatan"
}`;

/** Ringkasan cepat untuk versi prompt; cache otomatis berubah bila prompt berubah. */
function hashText(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export const PROMPT_VERSION = `fnv1a-${hashText(PLANT_ANALYSIS_PROMPT)}`;
