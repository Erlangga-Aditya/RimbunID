import { useEffect, useRef, useState } from "react";
import { CameraIcon } from "@/components/icons";

interface CameraModalProps {
  onCapture: (file: File) => void;
  onFallbackFile: () => void;
  onClose: () => void;
}

/** Modal kamera live via getUserMedia untuk perangkat desktop/laptop. */
export function CameraModal({ onCapture, onFallbackFile, onClose }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;

    async function startCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          setReady(true);
        }
      } catch {
        if (active) {
          setError("Kamera tidak dapat diakses. Pastikan izin kamera diberikan atau pilih file dari perangkat.");
        }
      }
    }

    void startCamera();

    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function takePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const file = new File([blob], `kamera-${Date.now()}.jpg`, { type: "image/jpeg" });
        onCapture(file);
      },
      "image/jpeg",
      0.92,
    );
  }

  return (
    <div className="camera-modal__backdrop" role="dialog" aria-modal="true" aria-label="Kamera">
      <div className="card camera-modal">
        <div className="camera-modal__head">
          <h3 className="camera-modal__title">Ambil Foto Tanaman</h3>
          <button type="button" className="camera-modal__close" onClick={onClose} aria-label="Tutup kamera">
            ✕
          </button>
        </div>

        {error ? (
          <div className="camera-modal__error">
            <p className="error-text" role="alert">
              {error}
            </p>
            <button type="button" className="btn btn--outline" onClick={onFallbackFile}>
              Pilih File dari Perangkat
            </button>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted className="camera-modal__video" />
            <div className="camera-modal__actions">
              <button type="button" className="btn btn--outline" onClick={onClose}>
                Batal
              </button>
              <button type="button" className="btn btn--primary" onClick={takePhoto} disabled={!ready}>
                <CameraIcon />
                Ambil Foto
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
