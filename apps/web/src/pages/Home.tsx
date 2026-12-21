import { useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import { prepareImage } from "@/domain/image";
import { CameraModal } from "@/components/CameraModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CameraIcon, GalleryIcon, HistoryIcon, LeafIcon, SettingsIcon } from "@/components/icons";
import { useSettings } from "@/hooks/useSettings";
import { getImagePreset } from "@/settings/settings";

function isMobileDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const uaMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const coarsePointer =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    navigator.maxTouchPoints > 0;
  return uaMobile || coarsePointer;
}

export function Home() {
  const navigate = useNavigate();
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const { settings } = useSettings();

  async function processFile(file: File) {
    setPrepareError(null);
    try {
      const image = await prepareImage(file, getImagePreset(settings.imageQuality));
      navigate("/preview", { state: { image } });
    } catch {
      setPrepareError("Gambar tidak dapat diproses. Gunakan foto berformat JPEG, PNG, atau WebP.");
    }
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await processFile(file);
  }

  function handleCameraClick() {
    if (!isMobileDevice() && typeof navigator !== "undefined" && typeof navigator.mediaDevices?.getUserMedia === "function") {
      setShowCameraModal(true);
      return;
    }
    cameraInputRef.current?.click();
  }

  return (
    <div className="page">
      <header className="topbar">
        <span className="topbar__title">RimbunID</span>
        <ThemeToggle />
        <button
          type="button"
          className="topbar__action"
          onClick={() => navigate("/history")}
          aria-label="Riwayat"
        >
          <HistoryIcon />
        </button>
        <button
          type="button"
          className="topbar__action"
          onClick={() => navigate("/settings")}
          aria-label="Pengaturan"
        >
          <SettingsIcon />
        </button>
      </header>

      <main className="home">
        <div className="home__intro">
          <div className="home__hero" aria-hidden="true">
            <LeafIcon size={72} />
          </div>
          <h2 className="home__title">Deteksi Penyakit Tanaman</h2>
          <p className="home__subtitle">
            Ambil foto atau pilih dari galeri untuk menganalisis kesehatan tanaman Anda dengan AI.
          </p>
        </div>

        <div className="home__panel">
          <div className="card home__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleCameraClick}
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
        </div>
      </main>

      {showCameraModal ? (
        <CameraModal
          onCapture={(file) => {
            setShowCameraModal(false);
            void processFile(file);
          }}
          onFallbackFile={() => {
            setShowCameraModal(false);
            cameraInputRef.current?.click();
          }}
          onClose={() => setShowCameraModal(false)}
        />
      ) : null}
    </div>
  );
}
