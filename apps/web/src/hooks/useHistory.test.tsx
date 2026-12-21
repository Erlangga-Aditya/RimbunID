import { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { listHistory, removeHistory } from "@/services/history";
import { useHistory } from "./useHistory";
import type { PlantAnalysisResult } from "@rimbunid/shared";

function makeResult(name: string): PlantAnalysisResult {
  return {
    plantName: name,
    healthStatus: "Sehat",
    healthPercentage: 88,
    summary: "ok",
    possibleDisease: null,
    causes: null,
    treatmentSteps: null,
    careTips: null,
  };
}

async function wipe(): Promise<void> {
  const rows = await listHistory();
  await Promise.all(rows.map((row) => removeHistory(row.id)));
}

beforeEach(wipe);

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("useHistory", () => {
  it("menampilkan riwayat & invalidate setelah simpan/hapus", async () => {
    const { result } = renderHook(() => useHistory(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.history).toHaveLength(0));

    act(() => {
      result.current.saveMutation.mutate(makeResult("X"));
    });
    await waitFor(() => expect(result.current.history.map((h) => h.plantName)).toEqual(["X"]));

    const id = result.current.history[0]?.id;
    act(() => {
      if (id !== undefined) result.current.deleteMutation.mutate(id);
    });
    await waitFor(() => expect(result.current.history).toHaveLength(0));
  });

  it("menandai isLoading pada pemanggilan pertama", async () => {
    const { result } = renderHook(() => useHistory(), { wrapper: createWrapper() });
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });
});
