import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { describe, expect, it, type Mock } from "vitest";
import { Home } from "./Home";
import type { PreparedImage } from "@/domain/image";

function Probe() {
  const location = useLocation();
  const image = location.state ? ((location.state as { image?: PreparedImage }).image) : undefined;
  return <div>preview:{image ? "ok" : "kosong"}</div>;
}

function renderHome() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/home"]}>
        <Routes>
          <Route path="/home" element={<Home />} />
          {/* Probe: memverifikasi navigasi + state tanpa efek layar Preview sungguhan. */}
          <Route path="/preview" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

function jpegFile(name = "leaf.jpg"): File {
  return new File([new Uint8Array([0xff, 0xd8, 0xff])], name, { type: "image/jpeg" });
}

function imageBitmapMock(): Mock {
  return globalThis.createImageBitmap as unknown as Mock;
}

describe("Home", () => {
  it("menampilkan elemen utama layar", () => {
    renderHome();
    expect(screen.getByText("Deteksi Penyakit Tanaman")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ambil Foto dari Kamera/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upload dari Galeri/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Riwayat" })).toBeInTheDocument();
  });

  it("upload galeri → downscale → masuk ke /preview dengan state gambar", async () => {
    renderHome();
    const user = userEvent.setup();
    await user.upload(screen.getByLabelText("Galeri"), jpegFile());
    await waitFor(() => expect(screen.getByText("preview:ok")).toBeInTheDocument());
  });

  it("menampilkan error bila gambar gagal diproses", async () => {
    renderHome();
    imageBitmapMock().mockRejectedValueOnce(new Error("format rusak"));
    const user = userEvent.setup();
    await user.upload(screen.getByLabelText("Galeri"), jpegFile());
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(/tidak dapat diproses/),
    );
  });
});
