import { useCallback, useEffect, useState } from "react";
import { readThemeMode, resolveTheme, writeThemeMode, type ResolvedTheme, type ThemeMode } from "@/theme/theme";

function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Mengelola tema: default mengikuti sistem, pengguna bisa mengunci ke terang
 * atau gelap. Pilihan disimpan di localStorage dan diterapkan sebelum UI
 * memuat lewat inline script di index.html agar tidak ada flash.
 */
export function useTheme() {
  const [mode, setModeState] = useState<ThemeMode>(readThemeMode);
  const [systemThemeValue, setSystemThemeValue] = useState<ResolvedTheme>(systemTheme);
  const resolvedTheme = resolveTheme(mode, systemThemeValue);

  const setMode = useCallback((next: ThemeMode) => {
    writeThemeMode(next);
    setModeState(next);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;

    if (mode !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemThemeValue(systemTheme());
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [mode, resolvedTheme]);

  const toggle = useCallback(() => {
    setMode(resolveTheme(mode, systemThemeValue) === "dark" ? "light" : "dark");
  }, [mode, setMode, systemThemeValue]);

  return { mode, resolvedTheme, setMode, toggle };
}