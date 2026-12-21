import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { checkApiHealth } from "@/api/client";
import { BackIcon } from "@/components/icons";
import { useHistory } from "@/hooks/useHistory";
import { useSettings } from "@/hooks/useSettings";
import { useTheme } from "@/hooks/useTheme";
import type { ImageQuality } from "@/settings/settings";
import type { ThemeMode } from "@/theme/theme";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Settings() {
  const navigate = useNavigate();
  const { mode, setMode } = useTheme();
  const { settings, updateSettings } = useSettings();
  const { history, clearMutation, importMutation } = useHistory();

  const importInputRef = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [storageUsage, setStorageUsage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const healthQuery = useQuery({
    queryKey: ["api-health"],
    queryFn: ({ signal }) => checkApiHealth(signal),
    retry: false,
    staleTime: 60_000,
  });

  useEffect(() => {
    let active = true;
    if (typeof navigator !== "undefined" && typeof navigator.storage?.estimate === "function") {
      navigator.storage
        .estimate()
        .then((estimate) => {
          if (active && typeof estimate.usage === "number") {
            setStorageUsage(formatBytes(estimate.usage));
          }
        })
        .catch(() => {
          // Abaikan bila browser membatasi API estimasi penyimpanan.
        });
    }
    return () => {
      active = false;
    };
  }, [history.length]);

  function handleExport(): void {
    setFeedback(null);
    const payload = JSON.stringify(history, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `rimbunid-riwayat-${dateStamp}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setFeedback({ type: "ok", text: `Berhasil mengekspor ${history.length} riwayat.` });
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFeedback(null);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) {
        setFeedback({ type: "error", text: "Format berkas tidak valid. Harus berupa daftar riwayat JSON." });
        return;
      }
      const count = await importMutation.mutateAsync(parsed);
      if (count === 0) {
        setFeedback({ type: "error", text: "Tidak ada data riwayat valid di dalam berkas." });
      } else {
        setFeedback({ type: "ok", text: `Berhasil mengimpor ${count} riwayat ke perangkat ini.` });
      }
    } catch {
      setFeedback({ type: "error", text: "Gagal membaca berkas JSON." });
    }
  }

  async function handleClearAll(): Promise<void> {
    setFeedback(null);
    try {
      await clearMutation.mutateAsync();
      setConfirmClear(false);
      setFeedback({ type: "ok", text: "Semua riwayat lokal telah dihapus." });
    } catch {
      setFeedback({ type: "error", text: "Gagal menghapus riwayat lokal." });
    }
  }

  const themeOptions: Array<{ value: ThemeMode; label: string }> = [
    { value: "system", label: "Sistem" },
    { value: "light", label: "Terang" },
    { value: "dark", label: "Gelap" },
  ];

  const qualityOptions: Array<{ value: ImageQuality; label: string }> = [
    { value: "standard", label: "Standar (1024px)" },
    { value: "compact", label: "Hemat Kuota (720px)" },
  ];

  const serverStatusText = healthQuery.isLoading
    ? "Memeriksa..."
    : healthQuery.isError
      ? "Tidak terhubung"
      : healthQuery.data?.mock
        ? "Terhubung (Mode Mock)"
        : "Terhubung";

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
        <span className="topbar__title">Pengaturan</span>
        <span className="topbar__spacer" />
      </header>

      <main className="settings">
        <section className="card settings__section">
          <h2 className="section__title">Tampilan</h2>
          <div className="settings__row">
            <div>
              <div className="settings__label">Tema Aplikasi</div>
              <p className="muted">Sesuaikan tampilan terang, gelap, atau ikuti perangkat.</p>
            </div>
            <div className="settings__segmented" role="group" aria-label="Pilihan tema">
              {themeOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`settings__chip ${mode === option.value ? "is-active" : ""}`}
                  onClick={() => setMode(option.value)}
                  aria-pressed={mode === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card settings__section">
          <h2 className="section__title">Analisis & Foto</h2>
          <label className="settings__toggle">
            <div>
              <div className="settings__label">Auto-simpan hasil ke riwayat</div>
              <p className="muted">Simpan hasil scan secara otomatis ke perangkat setelah analisis selesai.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSaveHistory}
              onChange={(event) => updateSettings({ autoSaveHistory: event.target.checked })}
            />
          </label>

          <div className="settings__row">
            <div>
              <div className="settings__label">Kualitas Foto Upload</div>
              <p className="muted">Hemat kuota memperkecil resolusi foto sebelum dikirim ke AI.</p>
            </div>
            <div className="settings__segmented" role="group" aria-label="Kualitas foto">
              {qualityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`settings__chip ${settings.imageQuality === option.value ? "is-active" : ""}`}
                  onClick={() => updateSettings({ imageQuality: option.value })}
                  aria-pressed={settings.imageQuality === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card settings__section">
          <h2 className="section__title">Penyimpanan Lokal</h2>
          <p className="muted">
            Riwayat tersimpan lokal di browser perangkat ini ({history.length} item
            {storageUsage ? ` • ~${storageUsage} terpakai` : ""}).
          </p>

          <div className="settings__actions">
            <button
              type="button"
              className="btn btn--outline"
              onClick={handleExport}
              disabled={history.length === 0}
            >
              Ekspor Riwayat (JSON)
            </button>
            <button
              type="button"
              className="btn btn--outline"
              onClick={() => importInputRef.current?.click()}
              disabled={importMutation.isPending}
            >
              Impor Riwayat (JSON)
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(event) => void handleImport(event)}
              aria-label="Impor berkas JSON"
            />
          </div>

          {!confirmClear ? (
            <button
              type="button"
              className="btn btn--danger-outline"
              onClick={() => setConfirmClear(true)}
              disabled={history.length === 0 || clearMutation.isPending}
            >
              Hapus Semua Riwayat
            </button>
          ) : (
            <div className="settings__confirm" role="alert">
              <span>Yakin ingin menghapus seluruh {history.length} riwayat lokal?</span>
              <div className="settings__actions">
                <button type="button" className="btn btn--outline" onClick={() => setConfirmClear(false)}>
                  Batal
                </button>
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => void handleClearAll()}
                  disabled={clearMutation.isPending}
                >
                  Ya, Hapus Semua
                </button>
              </div>
            </div>
          )}

          {feedback ? (
            <p className={feedback.type === "error" ? "error-text" : "settings__success"} role="status">
              {feedback.text}
            </p>
          ) : null}
        </section>

        <section className="card settings__section">
          <h2 className="section__title">Tentang Aplikasi</h2>
          <div className="settings__meta">
            <span>Status Server API</span>
            <strong>{serverStatusText}</strong>
          </div>
          <p className="muted">
            Foto dikirim ke server AI hanya untuk proses analisis dan tidak disimpan di server. Semua riwayat tersimpan
            di perangkat Anda.
          </p>
        </section>
      </main>
    </div>
  );
}
