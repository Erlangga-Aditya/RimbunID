import { useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router";
import { ApiError } from "@/api/client";
import { Spinner } from "@/components/Spinner";
import { BackIcon } from "@/components/icons";
import { useAnalysis } from "@/hooks/useAnalysis";
import type { PreviewState } from "@/navigation";

export function Preview() {
  const location = useLocation();
  const navigate = useNavigate();
  const analysis = useAnalysis();
  const abortRef = useRef<AbortController | null>(null);

  const image = location.state ? (location.state as PreviewState).image : undefined;

  const imageUrl = useMemo(() => (image ? URL.createObjectURL(image.blob) : ""), [image]);
  useEffect(() => () => URL.revokeObjectURL(imageUrl), [imageUrl]);

  // Pindah layar / unmount = batalkan request yang masih berjalan.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Sukses → lanjut ke layar hasil (gagalnya sudah ditangani di bawah).
  useEffect(() => {
    if (analysis.isSuccess && image) {
      navigate(`/result/${image.hash}`, { replace: true });
    }
  }, [analysis.isSuccess, image, navigate]);

  if (!image) {
    return <NavigateHome />;
  }

  function submit(): void {
    if (!image) return;
    const controller = new AbortController();
    abortRef.current = controller;
    analysis.mutate({ image, signal: controller.signal });
  }

  const error = analysis.error as ApiError | null;

  return (
    <div className="page">
      <header className="topbar">
        <button
          type="button"
          className="topbar__action topbar__back"
          onClick={() => navigate("/home")}
          aria-label="Kembali"
        >
          <BackIcon />
        </button>
        <span className="topbar__title">Pratinjau Gambar</span>
        <span className="topbar__spacer" />
      </header>

      <main className="preview">
        <img className="preview__image" src={imageUrl} alt="Foto tanaman" />

        {error ? (
          <p className="error-text" role="alert">
            {error.message}
          </p>
        ) : null}

        {analysis.isPending ? (
          <Spinner label="Menganalisis kondisi tanaman..." />
        ) : (
          <div className="preview__actions">
            <button type="button" className="btn btn--outline" onClick={() => navigate("/home")}>
              Ganti Foto
            </button>
            <button type="button" className="btn btn--primary" onClick={submit}>
              Kirim
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

/** Akses langsung/refresh ke /preview tanpa state → kembalikan ke Home. */
function NavigateHome() {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/home", { replace: true });
  }, [navigate]);
  return null;
}
