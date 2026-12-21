import {
  PLANT_ANALYSIS_PROMPT,
  PlantAnalysisResultSchema,
  type PlantAnalysisResult,
  type ApiErrorCode,
} from "@rimbunid/shared";
import type { AppConfig } from "../config.js";

export interface AnalyzeInput {
  base64: string;
  mimeType: string;
  signal?: AbortSignal;
}

export interface GeminiAnalyzer {
  analyze(input: AnalyzeInput): Promise<PlantAnalysisResult>;
}

/** Error bertipe yang dipetakan error handler global ke status HTTP. */
export class GeminiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;
const BACKOFF_BASE_MS = 500;

function backoffMs(attempt: number): number {
  // Eksponensial + jitter acak untuk menghindari thundering herd.
  return BACKOFF_BASE_MS * 2 ** (attempt - 1) + Math.floor(Math.random() * 250);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new GeminiError("GEMINI_TIMEOUT", "Waktu analisis habis. Silakan coba lagi."));
      },
      { once: true },
    );
  });
}

/** Ambil teks JSON dari respons model, toleran terhadap pagar markdown. */
function extractJsonText(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    throw new GeminiError(
      "GEMINI_BAD_RESPONSE",
      "AI mengembalikan respons yang tidak valid. Silakan coba lagi.",
    );
  }
}

/**
 * Klien REST Gemini â€” API key HANYA hidup di sini (server).
 * Retry hanya untuk kegagalan sementara (429/5xx + error jaringan) dengan
 * backoff eksponensial + jitter; dibatasi `AbortSignal` waktu tunggu.
 */
export function createGeminiAnalyzer(config: AppConfig): GeminiAnalyzer {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.GEMINI_MODEL)}:generateContent`;

  return {
    async analyze({ base64, mimeType, signal }): Promise<PlantAnalysisResult> {
      const payload = {
        contents: [
          {
            role: "user",
            parts: [
              { inline_data: { mime_type: mimeType, data: base64 } },
              { text: PLANT_ANALYSIS_PROMPT },
            ],
          },
        ],
        generationConfig: { temperature: 0.2 },
      };

      let lastError: unknown = null;
      for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        if (signal?.aborted) {
          throw new GeminiError("GEMINI_TIMEOUT", "Waktu analisis habis. Silakan coba lagi.");
        }
        try {
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": config.GEMINI_API_KEY,
            },
            body: JSON.stringify(payload),
            signal,
          });

          if (response.ok) {
            const body = (await response.json()) as {
              candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
            };
            const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
            const parsed = PlantAnalysisResultSchema.safeParse(extractJsonText(text));
            if (!parsed.success) {
              throw new GeminiError("GEMINI_BAD_RESPONSE", "AI mengembalikan respons yang tidak valid. Silakan coba lagi.");
            }
            return parsed.data;
          }

          if (response.status === 400 || response.status === 401 || response.status === 403) {
            throw new GeminiError("INTERNAL", "Konfigurasi API tidak valid. Periksa GEMINI_API_KEY.");
          }
          if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_ATTEMPTS) {
            await sleep(backoffMs(attempt), signal);
            continue;
          }
          throw new GeminiError("GEMINI_UNAVAILABLE", "Server AI sedang sibuk. Silakan ulangi beberapa saat lagi.");
        } catch (error) {
          if (error instanceof GeminiError) throw error;
          if (signal?.aborted) {
            throw new GeminiError("GEMINI_TIMEOUT", "Waktu analisis habis. Silakan coba lagi.");
          }
          lastError = error;
          if (attempt < MAX_ATTEMPTS) {
            await sleep(backoffMs(attempt), signal);
            continue;
          }
          throw new GeminiError("GEMINI_UNAVAILABLE", "Gagal menghubungi server AI. Periksa koneksi Anda.");
        }
      }
      throw lastError instanceof Error ? lastError : new GeminiError("GEMINI_UNAVAILABLE", "Server AI sedang tidak tersedia.");
    },
  };
}
