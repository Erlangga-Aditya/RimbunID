import { useQueryClient } from "@tanstack/react-query";
import { normalizeHealthStatus } from "@rimbunid/shared";
import { useNavigate } from "react-router";
import { ThemeToggle } from "@/components/ThemeToggle";
import { tierOf, formatDate } from "@/domain/health";
import { Spinner } from "@/components/Spinner";
import { BackIcon, TrashIcon } from "@/components/icons";
import type { ResultCacheEntry } from "@/hooks/useAnalysis";
import { useHistory } from "@/hooks/useHistory";
import type { StoredResult } from "@/services/history";

export function History() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { history, isLoading, deleteMutation } = useHistory();

  function openDetail(item: StoredResult) {
    const hash = `history-${item.id}`;
    const entry: ResultCacheEntry = {
      result: item,
      cached: true,
      imageDataUrl: item.imagePath || undefined,
    };
    queryClient.setQueryData(["result", hash], entry);
    navigate(`/result/${hash}`);
  }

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
        <span className="topbar__title">Riwayat</span>
        <span className="topbar__spacer" />
        <ThemeToggle />
      </header>

      <main className="history">
        {isLoading ? (
          <Spinner label="Memuat riwayat..." />
        ) : history.length === 0 ? (
          <p className="empty-state__text">Belum ada riwayat.</p>
        ) : (
          <ul className="history__list">
            {history.map((item) => {
              const tier = tierOf(item.healthPercentage);
              const status = normalizeHealthStatus(item.healthStatus, item.healthPercentage);
              const isDeletingThis =
                deleteMutation.isPending && deleteMutation.variables === item.id;
              return (
                <li key={item.id} className="card history__item">
                  <button
                    type="button"
                    className="history__item-main"
                    onClick={() => openDetail(item)}
                  >
                    {item.imagePath ? (
                      <img
                        className="history__thumb"
                        src={item.imagePath}
                        alt={`Foto ${item.plantName}`}
                      />
                    ) : (
                      <div className="history__thumb history__thumb--empty" aria-hidden="true" />
                    )}
                    <div className="history__meta">
                      <strong className="history__name">{item.plantName}</strong>
                      <span className={`badge badge--${tier}`}>
                        {status} ({item.healthPercentage}%)
                      </span>
                      <time className="history__date" dateTime={new Date(item.createdAt).toISOString()}>
                        {formatDate(item.createdAt)}
                      </time>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="history__delete"
                    onClick={() => void deleteMutation.mutate(item.id)}
                    disabled={isDeletingThis}
                    aria-label={`Hapus ${item.plantName}`}
                  >
                    <TrashIcon />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {deleteMutation.isError ? (
          <p className="error-text" role="alert">
            Gagal menghapus. Silakan coba lagi.
          </p>
        ) : null}
      </main>
    </div>
  );
}
