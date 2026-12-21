import { describe, expect, it } from "vitest";
import { cleanupText, formatDate, tierLabel, tierOf } from "./health";

describe("tierOf", () => {
  it("sehat untuk > 80", () => {
    expect(tierOf(81)).toBe("sehat");
    expect(tierOf(100)).toBe("sehat");
  });

  it("perawatan untuk 40–80 (inklusif)", () => {
    expect(tierOf(80)).toBe("perawatan");
    expect(tierOf(40)).toBe("perawatan");
    expect(tierOf(55)).toBe("perawatan");
  });

  it("kritis untuk < 40", () => {
    expect(tierOf(39)).toBe("kritis");
    expect(tierOf(0)).toBe("kritis");
  });
});

describe("tierLabel", () => {
  it("label untuk setiap tingkat", () => {
    expect(tierLabel("sehat")).toBe("Sehat");
    expect(tierLabel("perawatan")).toBe("Perlu Perawatan");
    expect(tierLabel("kritis")).toBe("Kritis");
  });
});

describe("cleanupText", () => {
  it("merapikan baris kosong bertumpuk", () => {
    expect(cleanupText("  a\n\n\n\nb  ")).toBe("a\n\nb");
  });

  it("membiarkan teks normal utuh", () => {
    expect(cleanupText("halo\nselamat")).toBe("halo\nselamat");
  });
});

describe("formatDate", () => {
  it("menghasilkan teks non-kosong berisi tahun", () => {
    expect(formatDate(Date.parse("2026-03-15T01:00:00Z"))).toMatch(/202[0-9]/);
  });
});
