/**
 * Logika domain murni (tanpa dependensi framework) — selalu deterministik
 * dan mudah diuji.
 */
export type HealthTier = "sehat" | "perawatan" | "kritis";

/**
 * Tiga tingkatan kesehatan:
 *  - sehat:     > 80
 *  - perawatan: 40–80
 *  - kritis:    < 40
 */
export function tierOf(percentage: number): HealthTier {
  if (percentage > 80) return "sehat";
  if (percentage >= 40) return "perawatan";
  return "kritis";
}

export function tierLabel(tier: HealthTier): string {
  switch (tier) {
    case "sehat":
      return "Sehat";
    case "perawatan":
      return "Perlu Perawatan";
    case "kritis":
      return "Kritis";
  }
}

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
