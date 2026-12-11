import { http } from "../../lib/http";

export const listNotifications = () => http.get("/api/v1/notifications").then((r) => r.data);
export const clearNotifications = () => http.delete("/api/v1/notifications").then((r) => r.data);
