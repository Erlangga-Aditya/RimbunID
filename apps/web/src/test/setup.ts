import "@testing-library/jest-dom/vitest";
import "fake-indexeddb/auto";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => cleanup());
import { webcrypto } from "node:crypto";
import { vi } from "vitest";

/**
 * jsdom tidak punya canvas API & (di beberapa runtime) crypto.subtle →
 * stub deterministik agar logika domain tetap teruji penuh.
 */
class FakeOffscreenCanvas {
  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  getContext(): CanvasRenderingContext2D {
    return { drawImage: vi.fn() } as unknown as CanvasRenderingContext2D;
  }

  convertToBlob(options?: { type?: string }): Promise<Blob> {
    return Promise.resolve(
      new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: options?.type ?? "image/png" }),
    );
  }
}

const globals = globalThis as unknown as Record<string, unknown>;

if (!globals.OffscreenCanvas) {
  globals.OffscreenCanvas = FakeOffscreenCanvas;
}

if (!globals.createImageBitmap) {
  globals.createImageBitmap = vi.fn(async () => ({
    width: 2048,
    height: 1024,
    close: vi.fn(),
  }));
}

if (!globalThis.crypto?.subtle) {
  (globalThis as { crypto?: Crypto }).crypto = webcrypto as unknown as Crypto;
}

if (!globalThis.requestAnimationFrame) {
  globalThis.requestAnimationFrame = (callback: FrameRequestCallback) =>
    setTimeout(() => callback(Date.now()), 0) as unknown as number;
  globalThis.cancelAnimationFrame = (id: number) => clearTimeout(id);
}

/**
 * jsdom di vitest tidak bisa membaca byte Blob melalui
 * URL.createObjectURL (muncul "Vitest cannot read the bytes of a jsdom
 * Blob"). Tirukan agar Preview (object URL untuk pratinjau gambar) tetap
 * dapat dirender dalam test tanpa berkas asli — ini hanya stub lingkungan
 * uji, tidak mengubah kode produksi.
 */
globalThis.URL.createObjectURL = ((_blob: unknown) =>
  "blob:peahalth-mock"
) as typeof globalThis.URL.createObjectURL;
globalThis.URL.revokeObjectURL = (() => {}) as typeof globalThis.URL.revokeObjectURL;
