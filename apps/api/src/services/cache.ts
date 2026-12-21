import type { PlantAnalysisResult } from "@rimbunid/shared";

interface Entry {
  result: PlantAnalysisResult;
  expiresAt: number;
}

/**
 * Cache LRU in-memory untuk hasil analisis, keyed oleh hash SHA-256 gambar.
 * Foto yang sama tidak dianalisis ulang â€” respons instan & hemat kuota.
 * `now` disuntik agar TTL bisa dites deterministik.
 */
export class ResultCache {
  private readonly entries = new Map<string, Entry>();

  constructor(
    private readonly maxEntries: number,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  get(hash: string): PlantAnalysisResult | undefined {
    const entry = this.entries.get(hash);
    if (!entry) return undefined;
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(hash);
      return undefined;
    }
    // Segarkan posisi LRU.
    this.entries.delete(hash);
    this.entries.set(hash, entry);
    return entry.result;
  }

  set(hash: string, result: PlantAnalysisResult): void {
    this.entries.delete(hash);
    this.entries.set(hash, { result, expiresAt: this.now() + this.ttlMs });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
  }

  get size(): number {
    return this.entries.size;
  }
}
