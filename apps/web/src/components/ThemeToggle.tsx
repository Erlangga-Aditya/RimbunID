import { useTheme } from "@/hooks/useTheme";
import { MoonIcon, SunIcon } from "@/components/icons";

/** Tombol cepat beralih mode terang/gelap; default tetap mengikuti sistem. */
export function ThemeToggle() {
  const { resolvedTheme, toggle } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      className="topbar__action theme-toggle"
      onClick={toggle}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      title={isDark ? "Mode terang" : "Mode gelap"}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}