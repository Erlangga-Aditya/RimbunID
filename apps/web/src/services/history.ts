import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { PlantAnalysisResultSchema, type PlantAnalysisResult } from "@rimbunid/shared";

/** Bentuk hasil setelah tersimpan: id & createdAt wajib terisi. */
export type StoredResult = PlantAnalysisResult & { id: number; createdAt: number };
export type NewHistoryRecord = Omit<StoredResult, "id">;

interface RimbunIDDB extends DBSchema {
  history: {
    key: number;
    value: StoredResult | NewHistoryRecord;
    indexes: { "by-createdAt": number };
  };
}

let dbPromise: Promise<IDBPDatabase<RimbunIDDB>> | null = null;

function getDb(): Promise<IDBPDatabase<RimbunIDDB>> {
  dbPromise ??= openDB<RimbunIDDB>("RimbunID-history", 1, {
    upgrade(db) {
      const store = db.createObjectStore("history", { keyPath: "id", autoIncrement: true });
      store.createIndex("by-createdAt", "createdAt");
    },
  });
  return dbPromise;
}

/** Riwayat dari yang terbaru (mirip ORDER BY createdAt DESC di versi Android). */
export async function listHistory(): Promise<StoredResult[]> {
  const db = await getDb();
  const rows = (await db.getAll("history")) as StoredResult[];
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

/** Simpan hasil; id auto-increment dikembalikan oleh IndexedDB. */
export async function saveHistory(result: PlantAnalysisResult): Promise<StoredResult> {
  const db = await getDb();
  const record: NewHistoryRecord = {
    ...result,
    createdAt: result.createdAt ?? Date.now(),
    imagePath: result.imagePath ?? "",
  };
  const id = await db.add("history", record);
  return { ...record, id: Number(id) };
}

export async function removeHistory(id: number): Promise<void> {
  const db = await getDb();
  await db.delete("history", id);
}

export async function clearHistory(): Promise<void> {
  const db = await getDb();
  await db.clear("history");
}

/** Impor riwayat dari berkas cadangan JSON; hanya item valid yang disimpan. */
export async function importHistory(items: unknown[]): Promise<number> {
  const validRecords: NewHistoryRecord[] = [];
  for (const item of items) {
    const parsed = PlantAnalysisResultSchema.safeParse(item);
    if (!parsed.success) continue;
    const { id: _id, ...rest } = parsed.data;
    void _id;
    validRecords.push({
      ...rest,
      createdAt: rest.createdAt ?? Date.now(),
      imagePath: rest.imagePath ?? "",
    });
  }
  if (validRecords.length === 0) return 0;

  const db = await getDb();
  const tx = db.transaction("history", "readwrite");
  for (const record of validRecords) {
    await tx.store.add(record);
  }
  await tx.done;
  return validRecords.length;
}
