import { http } from "../../lib/http";

export const getMyVendor = () => http.get("/api/v1/vendors/me").then((r) => r.data);
export const listVendors = () => http.get("/api/v1/vendors").then((r) => r.data);
export const createVendorProfile = (payload) => http.post("/api/v1/vendors/register", payload).then((r) => r.data);
export const updateMyVendor = (payload) => http.put("/api/v1/vendors/me", payload).then((r) => r.data);
export const setAvailability = (isLive) =>
  http.put("/api/v1/vendors/me/availability", { is_live: isLive }).then((r) => r.data);
