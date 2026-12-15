import { useQuery } from "@tanstack/react-query";

/**
 * useQuery for lists. While loading, `data` is an empty list, so a page can read `data.length`
 * safely; QueryBoundary still shows the loading screen until the real data arrives.
 */
export function useListQuery(options) {
  const query = useQuery(options);
  return { ...query, data: query.data ?? [] };
}
