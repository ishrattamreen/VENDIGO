import { http } from "../../lib/http";

export const listInventory = () => http.get("/api/v1/inventory").then((r) => r.data);
export const addInventoryItem = (payload) => http.post("/api/v1/inventory", payload).then((r) => r.data);
