import { describe, expect, it } from "vitest";
import { normalizeHealthStatus, tierOf, tierLabel } from "./health.js";

describe("tierOf", () => {
  it("memakai batas 80 untuk sehat", () => {
    expect(tierOf(81)).toBe("sehat");
    expect(tierOf(80)).toBe("perawatan");
  });

  it("memakai batas 40 untuk perlu perawatan", () => {
    expect(tierOf(40)).toBe("perawatan");
    expect(tierOf(39)).toBe("kritis");
  });

  it("menangani ujung rentang", () => {
    expect(tierOf(0)).toBe("kritis");
    expect(tierOf(100)).toBe("sehat");
  });
});

describe("tierLabel", () => {
  it("menerjemahkan tier ke label Indonesia", () => {
    expect(tierLabel("sehat")).toBe("Sehat");
    expect(tierLabel("perawatan")).toBe("Perlu Perawatan");
    expect(tierLabel("kritis")).toBe("Kritis");
  });
});

describe("normalizeHealthStatus", () => {
  it("mempertahankan status yang sudah konsisten", () => {
    expect(normalizeHealthStatus("Sehat", 92)).toBe("Sehat");
    expect(normalizeHealthStatus("Perlu Perawatan", 62)).toBe("Perlu Perawatan");
    expect(normalizeHealthStatus("Kritis", 20)).toBe("Kritis");
  });

  it("menyetarakan status yang tidak cocok dengan persentase", () => {
    expect(normalizeHealthStatus("Sehat", 40)).toBe("Perlu Perawatan");
    expect(normalizeHealthStatus("Kritis", 90)).toBe("Sehat");
  });

  it("menjaga nilai aman bila status kosong atau tak dikenal", () => {
    expect(normalizeHealthStatus(null, 90)).toBe("Perlu Perawatan");
    expect(normalizeHealthStatus("   ", 90)).toBe("Perlu Perawatan");
    expect(normalizeHealthStatus("Sakit", 90)).toBe("Perlu Perawatan");
  });
});