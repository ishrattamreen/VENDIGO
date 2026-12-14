import axios from "axios";
import { env } from "../config/env";
import { singleFlight } from "./singleFlight";
import { tokenStorage } from "./tokenStorage";

export const SESSION_EXPIRED_EVENT = "vendigo:session-expired";

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

// Dev-only: swap the network for the fake backend. Lazy import keeps it out of prod bundles.
if (env.useMocks) {
  http.defaults.adapter = (config) => import("./mockApi").then((m) => m.mockAdapter(config));
}

http.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function refreshAccessToken() {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) throw new Error("No refresh token");
  const { data } = await axios.post(
    `${env.apiBaseUrl}/api/v1/auth/refresh`,
    { refresh_token: refreshToken },
    { timeout: 15_000 },
  );
  if (!tokenStorage.saveFromResponse(data)) throw new Error("Refresh returned no token");
}

// Concurrent 401s share one refresh call.
const refreshOnce = singleFlight(refreshAccessToken);

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const unauthorized = error.response?.status === 401;

    if (!unauthorized || !original || original.skipAuthRefresh || original._retried) {
      throw error;
    }
    original._retried = true;

    try {
      await refreshOnce();
      return http(original);
    } catch {
      tokenStorage.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      throw error;
    }
  },
);
