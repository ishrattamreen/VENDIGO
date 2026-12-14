import { QueryClient } from "@tanstack/react-query";
import { getStatus } from "../lib/errors";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Don't retry client errors (401/403/404/422); do retry flaky networks once.
      retry: (count, error) => {
        const status = getStatus(error);
        return count < 1 && !(status && status < 500);
      },
    },
  },
});
