import { useCallback, useState } from "react";
import { readSettings, writeSettings, type AppSettings } from "@/settings/settings";

/** Mengelola preferensi aplikasi di localStorage. */
export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(readSettings);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeSettings(next);
      return next;
    });
  }, []);

  return { settings, updateSettings };
}
