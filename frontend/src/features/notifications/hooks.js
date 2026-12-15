import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useListQuery } from "../../lib/listQuery";
import { queryKeys } from "../../lib/queryKeys";
import * as api from "./api";

export const useNotifications = () =>
  useListQuery({
    queryKey: queryKeys.notifications,
    queryFn: async () => (await api.listNotifications()).map((n) => ({ id: n.id, message: n.message })),
    refetchInterval: 30_000,
  });

export function useClearNotifications() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.clearNotifications,
    onSuccess: () => qc.setQueryData(queryKeys.notifications, []),
  });
}
