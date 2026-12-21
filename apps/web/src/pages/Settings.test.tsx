import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearHistory, listHistory, saveHistory } from "@/services/history";
import { SETTINGS_STORAGE_KEY } from "@/settings/settings";
import { THEME_STORAGE_KEY } from "@/theme/theme";
import { Settings } from "./Settings";

function renderSettings() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/settings"]}>
        <Routes>
          <Route path="/settings" element={<Settings />} />
          <Route path="/home" element={<div>Home</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

describe("Settings", () => {
  beforeEach(async () => {
    localStorage.clear();
    await clearHistory();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ok: true, mock: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("mengubah tema, auto-simpan, dan kualitas gambar", async () => {
    renderSettings();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Gelap" }));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Hemat Kuota/ }));

    const saved = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}") as Record<string, unknown>;
    expect(saved).toEqual({ autoSaveHistory: true, imageQuality: "compact" });
  });

  it("menghapus semua riwayat setelah konfirmasi", async () => {
    await saveHistory({
      plantName: "Cabai",
      healthStatus: "Sehat",
      healthPercentage: 92,
      summary: "Bagus",
      possibleDisease: null,
      causes: null,
      treatmentSteps: null,
      careTips: null,
    });

    renderSettings();
    const user = userEvent.setup();

    await waitFor(() => expect(screen.getByText(/1 item/)).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Hapus Semua Riwayat" }));
    await user.click(screen.getByRole("button", { name: "Ya, Hapus Semua" }));

    await waitFor(async () => {
      expect(await listHistory()).toEqual([]);
      expect(screen.getByText(/Semua riwayat lokal telah dihapus/)).toBeInTheDocument();
    });
  });

  it("menampilkan status server API dari /api/health", async () => {
    renderSettings();
    await waitFor(() => expect(screen.getByText("Terhubung (Mode Mock)")).toBeInTheDocument());
  });
});
