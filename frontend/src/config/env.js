const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (import.meta.env.PROD && !apiBaseUrl) {
  throw new Error("VITE_API_BASE_URL must be set for production builds.");
}

export const env = {
  apiBaseUrl: (apiBaseUrl || "http://127.0.0.1:8000").replace(/\/$/, ""),
  // Fake in-memory backend for UI work. Dev server only: always false in production builds.
  useMocks: import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === "true",
};
