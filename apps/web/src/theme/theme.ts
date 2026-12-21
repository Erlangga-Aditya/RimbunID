export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "rimbunid-theme";

function isThemeMode(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

/** Dibaca pilihan pengguna; nilai rusak/tak ada kembali ke "system". */
export function readThemeMode(storage: Pick<Storage, "getItem"> = localStorage): ThemeMode {
  try {
    const stored = storage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

/** Menyimpan pilihan; gagal penyimpanan (mis. mode privasi) tidak boleh menggagalkan aplikasi. */
export function writeThemeMode(mode: ThemeMode, storage: Pick<Storage, "setItem"> = localStorage): void {
  try {
    storage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Diabaikan sengaja: aplikasi tetap bisa dipakai, hanya tidak terlanjut.
  }
}

export function resolveTheme(mode: ThemeMode, systemTheme: ResolvedTheme): ResolvedTheme {
  return mode === "system" ? systemTheme : mode;
}