import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { normalizeHealthStatus } from "@rimbunid/shared";
import { useParams, useNavigate } from "react-router";
import { ThemeToggle } from "@/components/ThemeToggle";
import { tierOf } from "@/domain/health";
import { Spinner } from "@/components/Spinner";
import { SectionCard } from "@/components/SectionCard";
import { BackIcon, BuildIcon, InfoIcon, SaveIcon, SearchIcon, ThumbUpIcon, WarningIcon } from "@/components/icons";
import type { ResultCacheEntry } from "@/hooks/useAnalysis";
import { useHistory } from "@/hooks/useHistory";
import { useSettings } from "@/hooks/useSettings";

const RESULT_NOT_FOUND = "HASIL_TIDAK_DITEMUKAN";

export function Result() {
  const { hash } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { saveMutation } = useHistory();
  const { settings } = useSettings();
  const autoSavedRef = useRef(false);

  const saved = saveMutation.isSuccess;

  // Hasil dibaca dari query cache (diisi useAnalysis saat preview sukses).
  // Bila halaman di-refresh, cache in-memory hilang → tampilkan pengalihan.
  const resultQuery = useQuery({
    queryKey: ["result", hash],
    enabled: hash !== undefined,
    retry: false,
    staleTime: Infinity,
    queryFn: async (): Promise<ResultCacheEntry> => {
      const entry = queryClient.getQueryData<ResultCacheEntry>(["result", hash]);
      if (!entry) throw new Error(RESULT_NOT_FOUND);
      return entry;
    },
  });

  const result = resultQuery.data?.result;
  const imageDataUrl = resultQuery.data?.imageDataUrl;

  useEffect(() => {
    if (
      settings.autoSaveHistory &&
      result &&
      result.id === undefined &&
      !autoSavedRef.current &&
      !saveMutation.isPending &&
      !saveMutation.isSuccess
    ) {
      autoSavedRef.current = true;
      saveMutation.mutate({
        ...result,
        imagePath: imageDataUrl ?? result.imagePath,
      });
    }
  }, [settings.autoSaveHistory, result, imageDataUrl, saveMutation]);

  if (resultQuery.isLoading) {
    return (
      <div className="page">
        <Spinner label="Menyiapkan hasil..." />
      </div>
    );
  }

  if (!result || resultQuery.isError) {
    return (
      <div className="page">
        <div className="card empty-state">
          <p>Tidak ada hasil. Silakan scan tanaman lain.</p>
          <button type="button" className="btn btn--primary" onClick={() => navigate("/home", { replace: true })}>
            Kembali
          </button>
        </div>
      </div>
    );
  }

  const tier = tierOf(result.healthPercentage);
  const status = normalizeHealthStatus(result.healthStatus, result.healthPercentage);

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
        <span className="topbar__title">Hasil Analisis</span>
        <ThemeToggle />
        {!saved && result.id === undefined && (
          <button
            type="button"
            className="topbar__action"
            onClick={() =>
              void saveMutation.mutate({
                ...result,
                imagePath: imageDataUrl ?? result.imagePath,
              })
            }
            disabled={saveMutation.isPending}
            aria-label="Simpan ke riwayat"
          >
            <SaveIcon />
          </button>
        )}
      </header>

      <main className="result">
        <div className="result__overview">
          {imageDataUrl ? (
            <img className="result__image" src={imageDataUrl} alt={`Foto ${result.plantName}`} />
          ) : (
            <div className="result__image result__image--placeholder" aria-hidden="true" />
          )}

          <h2 className="result__name">{result.plantName}</h2>

          <div className="result__status">
            <span className={`badge badge--${tier}`}>{status}</span>
            <span className="result__percentage">{result.healthPercentage}%</span>
          </div>

          {saveMutation.isError ? (
            <p className="error-text" role="alert">
              Gagal menyimpan ke riwayat.
            </p>
          ) : null}

          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={() => navigate("/home", { replace: true })}
          >
            Scan Tanaman Lain
          </button>
        </div>

        <div className="result__sections">
          <SectionCard title="Ringkasan" content={result.summary} icon={<InfoIcon />} />
          {result.possibleDisease ? (
            <SectionCard title="Kemungkinan Penyakit" content={result.possibleDisease} icon={<WarningIcon />} />
          ) : null}
          {result.causes ? <SectionCard title="Penyebab" content={result.causes} icon={<SearchIcon />} /> : null}
          {result.treatmentSteps ? (
            <SectionCard title="Langkah Penanganan" content={result.treatmentSteps} icon={<BuildIcon />} />
          ) : null}
          {result.careTips ? <SectionCard title="Tips Perawatan" content={result.careTips} icon={<ThumbUpIcon />} /> : null}
        </div>
      </main>
    </div>
  );
}
