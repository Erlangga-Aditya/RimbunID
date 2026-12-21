export type ImageQuality = "standard" | "compact";

export interface AppSettings {
  autoSaveHistory: boolean;
  imageQuality: ImageQuality;
}

export const SETTINGS_STORAGE_KEY = "rimbunid-settings";

export const DEFAULT_SETTINGS: AppSettings = {
  autoSaveHistory: false,
  imageQuality: "standard",
};

function isImageQuality(value: unknown): value is ImageQuality {
  return value === "standard" || value === "compact";
}

export function readSettings(storage: Pick<Storage, "getItem"> = localStorage): AppSettings {
  try {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      autoSaveHistory:
        typeof parsed.autoSaveHistory === "boolean"
          ? parsed.autoSaveHistory
          : DEFAULT_SETTINGS.autoSaveHistory,
      imageQuality: isImageQuality(parsed.imageQuality)
        ? parsed.imageQuality
        : DEFAULT_SETTINGS.imageQuality,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(
  settings: AppSettings,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Abaikan kegagalan penyimpanan (mis. mode privasi).
  }
}

export function getImagePreset(quality: ImageQuality): { maxEdge: number; quality: number } {
  if (quality === "compact") {
    return { maxEdge: 720, quality: 0.75 };
  }
  return { maxEdge: 1024, quality: 0.85 };
}
