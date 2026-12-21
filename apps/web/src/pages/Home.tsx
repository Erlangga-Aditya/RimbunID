import { useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import { prepareImage } from "@/domain/image";
import { CameraIcon, GalleryIcon, HistoryIcon, LeafIcon } from "@/components/icons";

export function Home() {
  const navigate = useNavigate();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setPrepareError(null);
    if (!file) return;
    try {
      const image = await prepareImage(file);
      navigate("/preview", { state: { image } });
    } catch {
      setPrepareError("Gambar tidak dapat diproses. Gunakan foto berformat JPEG, PNG, atau WebP.");
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <span className="topbar__title">RimbunID</span>
        <button
          type="button"
          className="topbar__action"
          onClick={() => navigate("/history")}
          aria-label="Riwayat"
        >
          <HistoryIcon />
        </button>
      </header>

      <main className="home">
        <div className="home__hero" aria-hidden="true">
          <LeafIcon size={72} />
        </div>
        <h2 className="home__title">Deteksi Penyakit Tanaman</h2>
        <p className="home__subtitle">
          Ambil foto atau pilih dari galeri untuk menganalisis kesehatan tanaman Anda dengan AI.
        </p>

        <div className="card home__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => cameraInputRef.current?.click()}
          >
            <CameraIcon />
            Ambil Foto dari Kamera
          </button>
          <button
            type="button"
            className="btn btn--outline"
            onClick={() => galleryInputRef.current?.click()}
          >
            <GalleryIcon />
            Upload dari Galeri
          </button>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={handleFiles}
            aria-label="Kamera"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFiles}
            aria-label="Galeri"
          />
        </div>

        {prepareError ? (
          <p className="error-text" role="alert">
            {prepareError}
          </p>
        ) : null}
      </main>
    </div>
  );
}
