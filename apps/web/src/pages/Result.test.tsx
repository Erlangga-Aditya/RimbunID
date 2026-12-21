import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import type { PlantAnalysisResult } from "@rimbunid/shared";
import { listHistory, removeHistory } from "@/services/history";
import { Result } from "./Result";
import type { ResultCacheEntry } from "@/hooks/useAnalysis";

const CANNED: PlantAnalysisResult = {
  plantName: "Mangga",
  healthStatus: "Sehat",
  healthPercentage: 91,
  summary: "Daun hijau merata.",
  possibleDisease: null,
  causes: null,
  treatmentSteps: null,
  careTips: "Siram 2x seminggu.",
};

function makeClient(entry?: ResultCacheEntry, hash = "h1") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (entry) client.setQueryData(["result", hash], entry);
  return client;
}

function renderResult(client: QueryClient, hash = "h1") {
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/result/${hash}`]}>
        <Routes>
          <Route path="/result/:hash" element={<Result />} />
          <Route path="/home" element={<div>home-probe</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Result", () => {
  beforeEach(async () => {
    const rows = await listHistory();
    for (const row of rows) await removeHistory(row.id);
  });

  it("menampilkan seluruh section hasil yang terisi", async () => {
    const client = makeClient({ result: CANNED, cached: false, imageDataUrl: "data:image/jpeg;base64,QUJD" });
    renderResult(client);

    expect(await screen.findByText("Mangga")).toBeInTheDocument();
    expect(screen.getByText("Sehat")).toBeInTheDocument();
    expect(screen.getByText("91%")).toBeInTheDocument();
    expect(screen.getByText("Ringkasan")).toBeInTheDocument();
    expect(screen.getByText("Tips Perawatan")).toBeInTheDocument();
    // Section kosong tidak dirender.
    expect(screen.queryByText("Kemungkinan Penyakit")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan ke riwayat" })).toBeInTheDocument();
  });

  it("simpan ke riwayat sekali saja, lalu tombol hilang", async () => {
    const client = makeClient({ result: CANNED, cached: false });
    renderResult(client);

    await userEvent.setup().click(await screen.findByRole("button", { name: "Simpan ke riwayat" }));
    await waitFor(async () => expect(await listHistory()).toHaveLength(1));
    expect(screen.queryByRole("button", { name: "Simpan ke riwayat" })).not.toBeInTheDocument();
  });

  it("hash tak dikenal â†’ tawarkan kembali ke beranda", async () => {
    renderResult(makeClient(undefined), "tidak-ada");
    expect(await screen.findByText(/Tidak ada hasil/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Kembali" }));
    expect(await screen.findByText("home-probe")).toBeInTheDocument();
  });
});
