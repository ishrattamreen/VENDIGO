import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useListQuery } from "../../lib/listQuery";
import { queryKeys } from "../../lib/queryKeys";
import * as api from "./api";

const toItem = (i) => ({
  id: i.id,
  name: i.product_name,
  category: i.category ?? "",
  price: Number(i.indicative_price_inr),
  unit: i.quantity_unit,
  stock: Number(i.quantity_value),
});

export const useInventory = () =>
  useListQuery({ queryKey: queryKeys.inventory, queryFn: async () => (await api.listInventory()).map(toItem) });

export function useAddProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ name, category, price, stock, unit }) =>
      api.addInventoryItem({
        product_name: name,
        category,
        indicative_price_inr: price,
        quantity_value: stock,
        quantity_unit: unit,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.inventory });
      qc.invalidateQueries({ queryKey: queryKeys.vendors });
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}
