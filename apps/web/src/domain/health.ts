import { tierOf, tierLabel, type HealthTier } from "@rimbunid/shared";

export { tierOf, tierLabel };
export type { HealthTier };

/** Rapikan teks AI: kumpulkan baris kosong yang bertumpuk maksimal dua. */
export function cleanupText(text: string): string {
  return text.replace(/\n{3,}/g, "\n\n").trim();
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}