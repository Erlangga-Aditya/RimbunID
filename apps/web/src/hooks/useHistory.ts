import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearHistory,
  importHistory,
  listHistory,
  removeHistory,
  saveHistory,
  type StoredResult,
} from "@/services/history";

/**
 * State riwayat via TanStack Query: cache + invalidasi otomatis setelah
 * simpan/hapus — satu sumber kebenaran, tanpa state duplikat di komponen.
 */
export function useHistory() {
  const queryClient = useQueryClient();

  const historyQuery = useQuery({
    queryKey: ["history"],
    queryFn: listHistory,
    refetchOnMount: "always",
  });

  const saveMutation = useMutation({
    mutationFn: saveHistory,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["history"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: removeHistory,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["history"] }),
  });

  const clearMutation = useMutation({
    mutationFn: clearHistory,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["history"] }),
  });

  const importMutation = useMutation({
    mutationFn: importHistory,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["history"] }),
  });

  return {
    history: (historyQuery.data ?? []) as StoredResult[],
    isLoading: historyQuery.isLoading,
    saveMutation,
    deleteMutation,
    clearMutation,
    importMutation,
  };
}
