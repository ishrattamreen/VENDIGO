import { http } from "../../lib/http";

export const listStopRequests = () => http.get("/api/v1/stop-requests").then((r) => r.data);
export const createStopRequest = (vendorId) =>
  http.post("/api/v1/stop-requests", { vendor_id: vendorId }).then((r) => r.data);
