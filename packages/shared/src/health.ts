export const HEALTH_STATUSES = ["Sehat", "Perlu Perawatan", "Kritis"] as const;
export type HealthStatus = (typeof HEALTH_STATUSES)[number];
export type HealthTier = "sehat" | "perawatan" | "kritis";

const HEALTHY_PERCENTAGE = 80;
const PERLU_PERAWATAN_PERCENTAGE = 40;

/** > 80 sehat, 40–80 perlu perawatan, < 40 kritis. */
export function tierOf(percentage: number): HealthTier {
  if (percentage > HEALTHY_PERCENTAGE) return "sehat";
  if (percentage >= PERLU_PERAWATAN_PERCENTAGE) return "perawatan";
  return "kritis";
}

export function tierLabel(tier: HealthTier): HealthStatus {
  switch (tier) {
    case "sehat":
      return "Sehat";
    case "perawatan":
      return "Perlu Perawatan";
    case "kritis":
      return "Kritis";
  }
}

/**
 * Status hasil AI harus konsisten dengan persentase. Nilai kosong/tak dikenal
 * jatuh ke "Perlu Perawatan" (aman), sedangkan status valid yang tidak cocok
 * diganti menurut tier.
 */
export function normalizeHealthStatus(
  status: string | null | undefined,
  percentage: number,
): HealthStatus {
  const expected = tierLabel(tierOf(percentage));
  const trimmed = status?.trim();
  if (!trimmed) return "Perlu Perawatan";
  return (HEALTH_STATUSES as readonly string[]).includes(trimmed)
    ? trimmed === expected
      ? trimmed
      : expected
    : "Perlu Perawatan";
}