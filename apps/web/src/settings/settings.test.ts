import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  getImagePreset,
  readSettings,
  SETTINGS_STORAGE_KEY,
  writeSettings,
} from "./settings";

describe("settings", () => {
  it("mengembalikan default bila storage kosong atau rusak", () => {
    const empty = { getItem: () => null };
    expect(readSettings(empty)).toEqual(DEFAULT_SETTINGS);

    const broken = { getItem: () => "{bukan-json" };
    expect(readSettings(broken)).toEqual(DEFAULT_SETTINGS);
  });

  it("memvalidasi field parsial dan mengabaikan nilai tidak dikenal", () => {
    const partial = {
      getItem: () => JSON.stringify({ autoSaveHistory: true, imageQuality: "ultra" }),
    };
    expect(readSettings(partial)).toEqual({
      autoSaveHistory: true,
      imageQuality: "standard",
    });
  });

  it("menyimpan dan membaca kembali pengaturan", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    writeSettings({ autoSaveHistory: true, imageQuality: "compact" }, storage);
    expect(store.has(SETTINGS_STORAGE_KEY)).toBe(true);
    expect(readSettings(storage)).toEqual({
      autoSaveHistory: true,
      imageQuality: "compact",
    });
  });

  it("memberikan preset resolusi sesuai kualitas gambar", () => {
    expect(getImagePreset("standard")).toEqual({ maxEdge: 1024, quality: 0.85 });
    expect(getImagePreset("compact")).toEqual({ maxEdge: 720, quality: 0.75 });
  });
});
