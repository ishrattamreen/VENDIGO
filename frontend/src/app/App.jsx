import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import ErrorBoundary from "../components/ErrorBoundary";
import { AuthProvider } from "../features/auth/AuthProvider";
import { queryClient } from "./queryClient";
import { router } from "./router";

// AuthProvider sits above the router, so route guards read it via context.
export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
