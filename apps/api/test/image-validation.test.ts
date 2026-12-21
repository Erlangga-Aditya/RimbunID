import { describe, expect, it } from "vitest";
import { ValidationError, validateImageBuffer } from "../src/services/image-validation.js";

const JPEG_BYTES = Buffer.from("ffd8ffe000104a4649460001", "hex");
const PNG_BYTES = Buffer.from("89504e470d0a1a0a0000000d", "hex");
const WEBP_BYTES = Buffer.from("524946461c000000574542505650", "hex"); // RIFF....WEBP

describe("validateImageBuffer", () => {
  it("menerima JPEG/PNG/WebP yang signature-nya cocok dengan MIME", () => {
    const jpeg = validateImageBuffer(JPEG_BYTES, "image/jpeg", 1024);
    expect(jpeg.mimeType).toBe("image/jpeg");
    expect(jpeg.hash).toHaveLength(64);
    expect(Buffer.from(jpeg.base64, "base64").equals(JPEG_BYTES)).toBe(true);
    expect(validateImageBuffer(PNG_BYTES, "image/png", 1024).mimeType).toBe("image/png");
    expect(validateImageBuffer(WEBP_BYTES, "image/webp", 1024).mimeType).toBe("image/webp");
  });

  it("menolak MIME di luar daftar (mis. PDF)", () => {
    expect(() => validateImageBuffer(Buffer.from("%PDF-1"), "application/pdf", 1024)).toThrow(
      ValidationError,
    );
  });

  it("menolak klaim MIME yang tidak cocok dengan isi byte", () => {
    expect(() => validateImageBuffer(PNG_BYTES, "image/jpeg", 1024)).toThrow(/Format gambar/);
    expect(() => validateImageBuffer(Buffer.from("plain"), "image/png", 1024)).toThrow(ValidationError);
  });

  it("membatasi ukuran melebihi MAX", () => {
    expect(() => validateImageBuffer(JPEG_BYTES, "image/jpeg", JPEG_BYTES.length - 1)).toThrow(
      /Ukuran gambar/,
    );
    expect(() => validateImageBuffer(JPEG_BYTES, "image/jpeg", JPEG_BYTES.length)).not.toThrow();
  });

  it("memproduksi hash deterministik (SHA-256 hex)", () => {
    const a = validateImageBuffer(JPEG_BYTES, "image/jpeg", 1024);
    const b = validateImageBuffer(JPEG_BYTES, "image/jpeg", 1024);
    expect(a.hash).toBe(b.hash);
  });
});
