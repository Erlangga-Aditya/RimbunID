import { describe, expect, it, beforeEach } from "vitest";
import { THEME_STORAGE_KEY, readThemeMode, resolveTheme, writeThemeMode } from "./theme";

describe("theme storage", () => {
  beforeEach(() => localStorage.clear());

  it("memakai sistem sebagai default bila belum ada pilihan", () => {
    expect(readThemeMode()).toBe("system");
  });

  it("membaca mode yang tersimpan", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    expect(readThemeMode()).toBe("dark");
  });

  it("abaikan nilai yang tidak dikenali", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "blue");
    expect(readThemeMode()).toBe("system");
  });

  it("menyimpan mode yang dipilih pengguna", () => {
    writeThemeMode("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("menyelesaikan mode sistem menurut tema perangkat", () => {
    expect(resolveTheme("system", "dark")).toBe("dark");
    expect(resolveTheme("light", "dark")).toBe("light");
    expect(resolveTheme("dark", "light")).toBe("dark");
  });
});