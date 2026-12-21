import { beforeEach, describe, expect, it } from "vitest";
import { listHistory, removeHistory, saveHistory } from "./history";
import type { PlantAnalysisResult } from "@rimbunid/shared";

function makeResult(name: string): PlantAnalysisResult {
  return {
    plantName: name,
    healthStatus: "Sehat",
    healthPercentage: 90,
    summary: "segar",
    possibleDisease: null,
    causes: null,
    treatmentSteps: null,
    careTips: null,
    imagePath: "data:image/jpeg;base64,QUJD",
  };
}

async function wipe(): Promise<void> {
  const rows = await listHistory();
  await Promise.all(rows.map((row) => removeHistory(row.id)));
}

beforeEach(wipe);

describe("layanan riwayat (IndexedDB)", () => {
  it("list kosong â†’ []", async () => {
    expect(await listHistory()).toEqual([]);
  });

  it("save menghasilkan id & createdAt; list terurut terbaru dulu", async () => {
    const a = await saveHistory(makeResult("A"));
    await new Promise((r) => setTimeout(r, 5));
    const b = await saveHistory(makeResult("B"));

    expect(a.id).not.toBe(b.id);
    expect(a.createdAt).toBeTypeOf("number");
    expect(a.createdAt).toBeLessThanOrEqual(b.createdAt);

    const rows = await listHistory();
    expect(rows.map((row) => row.plantName)).toEqual(["B", "A"]);
  });

  it("remove menghapus entri secara spesifik", async () => {
    const a = await saveHistory(makeResult("A"));
    const b = await saveHistory(makeResult("B"));
    await removeHistory(a.id);
    expect(await listHistory()).toEqual([b]);
  });
});
