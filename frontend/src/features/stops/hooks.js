import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useListQuery } from "../../lib/listQuery";
import { queryKeys } from "../../lib/queryKeys";
import * as api from "./api";

/** The message shown in "Request activity". */
export const stopRequestMessage = (r) => `Stop request sent to ${r.vendorName} in ${r.vendorArea}.`;

export const useStopRequests = () =>
  useListQuery({
    queryKey: queryKeys.stopRequests,
    queryFn: async () =>
      (await api.listStopRequests()).map((r) => ({
        id: r.id,
        vendorName: r.vendor_name,
        vendorArea: r.vendor_area,
      })),
  });

export function useSendStopRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createStopRequest,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.stopRequests });
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
