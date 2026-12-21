import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { PlantAnalysisResult } from "@rimbunid/shared";
import { prepareImage } from "@/domain/image";
import { History } from "./History";
import { Preview } from "./Preview";
import { Result } from "./Result";

/**
 * Tirukan klien API agar uji deterministik dan tidak tergantung jaringan /
 * perilaku fetch jsdom. Fokus uji ada pada perilaku Preview itu sendiri:
 * navigasi ke layar hasil saat sukses dan tampilan pesan error saat gagal.
 * Jalur error tetap diuji (mutasi ditolak â†’ alert ditampilkan).
 */
const mockAnalyzePlantImage = vi.hoisted(() => vi.fn());
vi.mock("@/api/client", () => ({
  analyzePlantImage: mockAnalyzePlantImage,
}));

const CANNED: PlantAnalysisResult = {
  plantName: "Padi",
  healthStatus: "Perlu Perawatan",
  healthPercentage: 62,
  summary: "Daun kekuningan di beberapa ujung.",
  possibleDisease: "Bercak daun",
  causes: "Kelembapan tinggi.",
  treatmentSteps: "Pangkas daun terdampak.",
  careTips: "Sediakan ruang antar tanaman.",
};

const serverError = {
  code: "GEMINI_UNAVAILABLE" as const,
  message: "Server AI sedang sibuk. Silakan ulangi beberapa saat lagi.",
  status: 502,
};

async function preparedJpeg() {
  return prepareImage(new File([new Uint8Array([0xff, 0xd8])], "p.jpg", { type: "image/jpeg" }));
}

function renderPreviewAt(image: Awaited<ReturnType<typeof preparedJpeg>>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: "/preview", state: { image } }]}>
        <Routes>
          <Route path="/preview" element={<Preview />} />
          <Route path="/result/:hash" element={<Result />} />
          <Route path="/history" element={<History />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

describe("Preview", () => {
  beforeEach(() => {
    mockAnalyzePlantImage.mockReset();
  });

  it("berhasil: kirim â†’ spinner â†’ lanjut ke layar hasil", async () => {
    mockAnalyzePlantImage.mockResolvedValueOnce({ result: CANNED, cached: false });
    const image = await preparedJpeg();
    renderPreviewAt(image);

    expect(screen.getByAltText("Foto tanaman")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Kirim" }));
    await expect(screen.findByText("Padi")).resolves.toBeVisible();
    expect(screen.getByText("Bercak daun")).toBeInTheDocument();
  });

  it("error: envelope 502 ditunjukkan (jalur error benar-benar hidup)", async () => {
    mockAnalyzePlantImage.mockRejectedValueOnce(serverError);
    const image = await preparedJpeg();
    renderPreviewAt(image);

    await userEvent.setup().click(screen.getByRole("button", { name: "Kirim" }));
    const alert = await screen.findByText(serverError.message);
    expect(alert).toHaveAttribute("role", "alert");
  });

  it("akses tanpa state gambar â†’ dikembalikan ke home", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={["/preview"]}>
          <Routes>
            <Route path="/preview" element={<Preview />} />
            <Route path="/home" element={<div>home-probe</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText("home-probe")).toBeInTheDocument();
  });
});
