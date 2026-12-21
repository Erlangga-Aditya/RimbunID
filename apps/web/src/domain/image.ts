/**
 * Persiapan gambar di sisi klien: downscale (hemat bandwidth & token AI),
 * hash SHA-256 (kunci cache server & idempotensi), konversi data URL
 * (penyimpanan riwayat lokal).
 */
export const MAX_IMAGE_EDGE = 1024;
export const JPEG_QUALITY = 0.85;

export interface PreparedImage {
  blob: Blob;
  mimeType: string;
  /** SHA-256 (hex) dari byte gambar yang dikirim — kunci cache server. */
  hash: string;
  name: string;
}

export async function sha256Hex(input: BufferSource): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Blob → data URL (untuk gambar riwayat yang tersimpan di IndexedDB). */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Gagal membaca gambar."));
    reader.readAsDataURL(blob);
  });
}

export interface PrepareImageOptions {
  maxEdge?: number;
  quality?: number;
}

export async function prepareImage(
  file: File | Blob,
  options: PrepareImageOptions = {},
): Promise<PreparedImage> {
  const maxEdge = options.maxEdge ?? MAX_IMAGE_EDGE;
  const quality = options.quality ?? JPEG_QUALITY;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D tidak tersedia di perangkat ini.");
    }
    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
    return {
      blob,
      mimeType: "image/jpeg",
      hash: await sha256Hex(await blob.arrayBuffer()),
      name: file instanceof File ? file.name : `foto-${Date.now()}.jpg`,
    };
  } finally {
    bitmap.close();
  }
}
