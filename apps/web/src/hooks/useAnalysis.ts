import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AnalyzeResponse } from "@rimbunid/shared";
import { analyzePlantImage } from "@/api/client";
import type { PreparedImage } from "@/domain/image";
import { blobToDataUrl } from "@/domain/image";

/** Entry cache hasil: respons API + data URL gambar (agar Result tahan refresh). */
export type ResultCacheEntry = AnalyzeResponse & { imageDataUrl?: string };

/**
 * Mutation analisis: abortable (race condition pindah layar), hasil
 * disimpan ke query cache per hash â€” layar Result membacanya lagi.
 */
export function useAnalysis() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ image, signal }: { image: PreparedImage; signal?: AbortSignal }) =>
      analyzePlantImage(image, signal),
    onSuccess: async (response, variables) => {
      const key = ["result", variables.image.hash] as const;
      // Tulis sinkron dulu agar layar Result yang navigasi langsung menemukan
      // entri cache; data URL ditambahkan belakangan secara aman.
      const entry: ResultCacheEntry = { ...response };
      queryClient.setQueryData(key, entry);
      const imageDataUrl = await blobToDataUrl(variables.image.blob).catch(() => undefined);
      if (imageDataUrl) {
        queryClient.setQueryData(key, (prev: ResultCacheEntry | undefined) =>
          prev ? { ...prev, imageDataUrl } : entry,
        );
      }
    },
  });
}
