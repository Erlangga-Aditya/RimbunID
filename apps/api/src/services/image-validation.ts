import { createHash } from "node:crypto";

/** Error validasi gambar dengan kode yang sama persis dengan envelope API. */
export class ValidationError extends Error {
  constructor(
    public readonly code: "INVALID_IMAGE" | "IMAGE_TOO_LARGE",
    message: string,
  ) {
    super(message);
    this.name = "ValidationError";
  }
}

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Verifikasi signature byte asli (bukan hanya klaim content-type). */
function hasSignature(buffer: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") {
    return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === "image/png") {
    const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    return buffer.length >= signature.length && signature.every((byte, i) => buffer[i] === byte);
  }
  if (mime === "image/webp") {
    const riff = ["R", "I", "F", "F"].map((c) => c.charCodeAt(0));
    const webp = ["W", "E", "B", "P"].map((c) => c.charCodeAt(0));
    return (
      buffer.length >= 12 &&
      riff.every((byte, i) => buffer[i] === byte) &&
      webp.every((byte, i) => buffer[8 + i] === byte)
    );
  }
  return false;
}

export interface ValidatedImage {
  hash: string;
  mimeType: string;
  base64: string;
}

/**
 * Validasi menyeluruh: MIME yang diizinkan + signature byte cocok + ukuran
 * dalam batas. Hasil SHA-256 dipakai sebagai kunci cache & idempotensi.
 */
export function validateImageBuffer(buffer: Buffer, declaredMime: string, maxBytes: number): ValidatedImage {
  if (!ALLOWED_MIMES.has(declaredMime) || !hasSignature(buffer, declaredMime)) {
    throw new ValidationError("INVALID_IMAGE", "Format gambar tidak didukung. Gunakan JPEG, PNG, atau WebP.");
  }
  if (buffer.byteLength > maxBytes) {
    throw new ValidationError("IMAGE_TOO_LARGE", "Ukuran gambar melebihi batas yang diizinkan.");
  }
  return {
    hash: createHash("sha256").update(buffer).digest("hex"),
    mimeType: declaredMime,
    base64: buffer.toString("base64"),
  };
}
