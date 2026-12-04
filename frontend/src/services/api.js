import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const ACCESS_KEY = "vendigo_access_token";
const REFRESH_KEY = "vendigo_refresh_token";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

export function getAccessToken() {
  return sessionStorage.getItem(ACCESS_KEY);
}

export function saveTokens(data) {
  const access =
    data?.access_token ||
    data?.session?.access_token ||
    data?.data?.access_token ||
    data?.data?.session?.access_token;

  const refresh =
    data?.refresh_token ||
    data?.session?.refresh_token ||
    data?.data?.refresh_token ||
    data?.data?.session?.refresh_token;

  if (access) sessionStorage.setItem(ACCESS_KEY, access);
  if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);

  return access || null;
}

export function clearTokens() {
  sessionStorage.removeItem(ACCESS_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
}

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* HEALTH */
export async function checkBackendHealth() {
  const response = await api.get("/health");
  return response.data;
}

/* PHONE OTP AUTHENTICATION */

// Request OTP for a new vendor
export async function requestRegistrationOtp(payload) {
  const response = await api.post(
    "/api/v1/auth/register",
    payload
  );
  return response.data;
}

// Request OTP for an existing vendor
export async function requestLoginOtp(payload) {
  const response = await api.post(
    "/api/v1/auth/login",
    payload
  );
  return response.data;
}

// Verify OTP and save returned tokens
export async function verifyVendorOtp(payload) {
  const response = await api.post(
    "/api/v1/auth/verify-otp",
    payload
  );

  saveTokens(response.data);
  return response.data;
}

// Get authenticated vendor profile
export async function getMyProfile() {
  const response = await api.get("/api/v1/auth/me");
  return response.data;
}

// Create vendor application profile after OTP verification
export async function createVendorProfile(payload) {
  const response = await api.post("/api/v1/vendors", payload);
  return response.data;
}

// Log out and clear local session tokens
export async function logoutVendor() {
  try {
    const response = await api.post("/api/v1/auth/logout");
    return response.data;
  } finally {
    clearTokens();
  }
}

/* VENDOR PROFILE */
export async function getVendor(vendorId) {
  const response = await api.get(`/api/v1/vendors/${vendorId}`);
  return response.data;
}

export async function updateVendor(vendorId, payload) {
  const response = await api.put(
    `/api/v1/vendors/${vendorId}`,
    payload
  );
  return response.data;
}

/* INVENTORY */
export async function getVendorInventory(vendorId) {
  const response = await api.get(
    `/api/v1/vendors/${vendorId}/inventory`
  );
  return response.data;
}

export async function addInventoryItem(vendorId, payload) {
  const response = await api.post(
    `/api/v1/vendors/${vendorId}/inventory`,
    payload
  );
  return response.data;
}

export async function updateInventoryItem(inventoryId, payload) {
  const response = await api.put(
    `/api/v1/inventory/${inventoryId}`,
    payload
  );
  return response.data;
}

export async function deleteInventoryItem(inventoryId) {
  const response = await api.delete(
    `/api/v1/inventory/${inventoryId}`
  );
  return response.data;
}

/* GPS AND VENDOR DISCOVERY */
export async function updateVendorLocation(vendorId, payload) {
  const response = await api.post(
    `/api/v1/vendors/${vendorId}/location`,
    payload
  );
  return response.data;
}

export async function getNearbyVendors(
  latitude,
  longitude,
  radius = 5000
) {
  const response = await api.get("/api/v1/vendors/nearby", {
    params: { latitude, longitude, radius },
  });
  return response.data;
}

/* REQUEST STOP */
export async function createStopRequest(payload) {
  const response = await api.post(
    "/api/v1/stop-requests",
    payload
  );
  return response.data;
}

export async function getVendorStopRequests(vendorId) {
  const response = await api.get(
    `/api/v1/vendors/${vendorId}/stop-requests`
  );
  return response.data;
}

/* DIGITAL GHANTI */
export async function getVendorNotifications(vendorId) {
  const response = await api.get(
    `/api/v1/vendors/${vendorId}/notifications`
  );
  return response.data;
}

export async function markNotificationAsRead(notificationId) {
  const response = await api.patch(
    `/api/v1/notifications/${notificationId}/read`
  );
  return response.data;
}

export default api;

// =====================================
// VENDIGO PHONE OTP AUTHENTICATION
// Provisional JSON fields until backend
// schemas are confirmed by Person 1.
// =====================================







// Compatibility exports for Auth.jsx
export { requestRegistrationOtp as registerVendor, requestLoginOtp as loginVendor };
