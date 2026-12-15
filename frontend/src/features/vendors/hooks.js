import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useListQuery } from "../../lib/listQuery";
import { queryKeys } from "../../lib/queryKeys";
import * as api from "./api";
import { toVendor } from "./model";

export const useVendors = () =>
  useListQuery({
    queryKey: queryKeys.vendors,
    queryFn: async () => (await api.listVendors()).map(toVendor),
    refetchInterval: 30_000,
  });

/** Shared by the mutations below: refresh "my vendor", the vendor list and notifications. */
function useRefreshVendorData() {
  const qc = useQueryClient();
  return (vendor) => {
    if (vendor) qc.setQueryData(queryKeys.me, toVendor(vendor));
    qc.invalidateQueries({ queryKey: queryKeys.vendors });
    qc.invalidateQueries({ queryKey: queryKeys.notifications });
  };
}

export function useCreateVendorProfile() {
  const refresh = useRefreshVendorData();
  return useMutation({ mutationFn: api.createVendorProfile, onSuccess: refresh });
}

export function useUpdateMyVendor() {
  const refresh = useRefreshVendorData();
  return useMutation({ mutationFn: api.updateMyVendor, onSuccess: refresh });
}

export function useSetLive() {
  const refresh = useRefreshVendorData();
  return useMutation({ mutationFn: api.setAvailability, onSuccess: refresh });
}
