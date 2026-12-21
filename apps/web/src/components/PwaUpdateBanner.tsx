import { useRegisterSW } from "virtual:pwa-register/react";

/** Banner kecil ketika versi PWA baru tersedia (auto-update Workbox). */
export function PwaUpdateBanner() {
  const { needRefresh, updateServiceWorker } = useRegisterSW();
  if (!needRefresh[0]) return null;
  return (
    <div className="pwa-banner" role="status">
      <span>Ada versi baru tersedia.</span>
      <button type="button" onClick={() => void updateServiceWorker()}>
        Perbarui
      </button>
    </div>
  );
}
