import { http } from "../../lib/http";

// Auth endpoints must never trigger the refresh-and-retry flow.
const noRefresh = { skipAuthRefresh: true };

export const requestRegistrationOtp = (phone) =>
  http.post("/api/v1/auth/register", { phone }, noRefresh).then((r) => r.data);

export const requestLoginOtp = (phone) => http.post("/api/v1/auth/login", { phone }, noRefresh).then((r) => r.data);

export const verifyOtp = (phone, token) =>
  http.post("/api/v1/auth/verify-otp", { phone, token }, noRefresh).then((r) => r.data);

export const logout = (refreshToken) =>
  http.post("/api/v1/auth/logout", { refresh_token: refreshToken }, noRefresh).then((r) => r.data);
