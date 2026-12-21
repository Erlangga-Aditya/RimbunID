import { describe, expect, it, vi } from "vitest";
import { blobToDataUrl, prepareImage, sha256Hex } from "./image";

type GlobalMocks = Record<string, unknown>;
const g = globalThis as unknown as GlobalMocks;

function mockCreateImageBitmap(impl: () => Promise<unknown>): void {
  g.createImageBitmap = vi.fn(impl);
}

describe("sha256Hex", () => {
  it("vektor baku: buffer kosong", async () => {
    expect(await sha256Hex(new ArrayBuffer(0))).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("deterministik & 64 karakter hex", async () => {
    const bytes = new TextEncoder().encode("pea");
    expect(await sha256Hex(bytes)).toBe(await sha256Hex(bytes));
    expect(await sha256Hex(bytes)).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("prepareImage", () => {
  it("downscale besar → sisi maks 1024, hasil valid", async () => {
    mockCreateImageBitmap(async () => ({ width: 4000, height: 3000, close: vi.fn() }));
    const prepared = await prepareImage(new Blob([new Uint8Array(4)], { type: "image/jpeg" }));
    expect(prepared.mimeType).toBe("image/jpeg");
    expect(prepared.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(prepared.blob.size).toBeGreaterThan(0);
    expect(prepared.name).toMatch(/^foto-\d+\.jpg$/);
  });

  it("memakai nama file asli bila tersedia", async () => {
    mockCreateImageBitmap(async () => ({ width: 100, height: 100, close: vi.fn() }));
    const prepared = await prepareImage(new File([new Uint8Array(4)], "buku.jpg", { type: "image/jpeg" }));
    expect(prepared.name).toBe("buku.jpg");
  });

  it("menggagalkan file yang tidak bisa didekode", async () => {
    mockCreateImageBitmap(async () => {
      throw new Error("unsupported format");
    });
    await expect(prepareImage(new Blob([]))).rejects.toThrow(/unsupported/);
  });
});

describe("blobToDataUrl", () => {
  it("menghasilkan data URL base64 dari isi blob", async () => {
    const url = await blobToDataUrl(new Blob(["hi"]));
    expect(url.endsWith("base64,aGk=")).toBe(true);
  });

  it("menolak bila FileReader gagal", async () => {
    const original = globalThis.FileReader.prototype.readAsDataURL;
    vi.spyOn(globalThis.FileReader.prototype, "readAsDataURL").mockImplementation(function (this: FileReader) {
      setTimeout(() => this.onerror?.(new ProgressEvent("error") as ProgressEvent<FileReader>), 0);
      return;
    });
    await expect(blobToDataUrl(new Blob(["x"]))).rejects.toThrow();
    vi.restoreAllMocks();
    void original;
  });
});
