import {
  AnalyzeResponseSchema,
  ApiErrorSchema,
  type AnalyzeResponse,
  type ApiErrorCode,
} from "@rimbunid/shared";
import type { PreparedImage } from "@/domain/image";

/** Error API yang terstruktur â€” pesan & kode sesuai envelope server. */
export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function baseUrl(): string {
  return (import.meta.env.VITE_API_BASE as string | undefined) ?? "";
}

/**
 * Klien POST /api/analyze â€” multipart + AbortController (race condition
 * pindah layar = request dibatalkan), respons divalidasi Zod shared.
 */
export async function analyzePlantImage(image: PreparedImage, signal?: AbortSignal): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("image", image.blob, image.name || "foto.jpg");

  let response: Response;
  try {
    response = await fetch(`${baseUrl()}/api/analyze`, { method: "POST", body: form, signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("INTERNAL", "Tidak dapat terhubung ke server. Periksa koneksi Anda.");
  }

  if (response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    const parsed = AnalyzeResponseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError("INTERNAL", "Respons server tidak valid.");
    }
    return parsed.data;
  }

  let code: ApiErrorCode = "INTERNAL";
  let message = "Terjadi kesalahan tak terduga.";
  try {
    const parsed = ApiErrorSchema.safeParse(await response.json());
    if (parsed.success) {
      code = parsed.data.error.code;
      message = parsed.data.error.message;
    }
  } catch {
    // Badan respons bukan envelope â€” pertahankan default.
  }
  throw new ApiError(code, message, response.status);
}

export interface ApiHealthStatus {
  ok: boolean;
  mock: boolean;
}

export async function checkApiHealth(signal?: AbortSignal): Promise<ApiHealthStatus> {
  const response = await fetch(`${baseUrl()}/api/health`, { signal });
  if (!response.ok) {
    throw new Error(`Status ${response.status}`);
  }
  return (await response.json()) as ApiHealthStatus;
}
