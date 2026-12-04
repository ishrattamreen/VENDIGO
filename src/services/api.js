import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
  timeout: 10000,
});

export default API;

export const getVendors = () => API.get("/vendors");
export const getProducts = () => API.get("/products");
export const searchProducts = (query) =>
  API.get("/search", { params: { q: query } });

export const registerVendor = (data) => API.post("/vendors", data);
export const addInventory = (data) => API.post("/inventory", data);
export const sendStopRequest = (data) => API.post("/requests", data);
