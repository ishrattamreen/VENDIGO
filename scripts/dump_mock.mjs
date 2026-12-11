// Prints the mock backend's responses as JSON so scripts/check_contract.py can compare them with the
// real backend's response models. Needs `npm ci` in frontend/ (the mock imports axios).
const store = new Map();
globalThis.sessionStorage = {
  getItem: (key) => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};
console.debug = () => {};

const { mockAdapter, mockSettings } = await import("../frontend/src/lib/mockApi.js");
mockSettings.delayMs = 0;

const out = {};
async function record(method, path, data, { auth = true, keep = true } = {}) {
  const config = {
    method,
    url: `/api/v1${path}`,
    data: data && JSON.stringify(data),
    headers: auth ? { Authorization: "Bearer demo" } : {},
  };
  try {
    const response = await mockAdapter(config);
    if (keep) out[`${method.toUpperCase()} /api/v1${path}`] = response.data;
  } catch (error) {
    throw new Error(`mock ${method.toUpperCase()} ${path} failed with ${error.response?.status}`);
  }
}

const phone = "+919876543210";
const otp = { phone, token: "123456" };

// New account: no vendor until the profile is created.
await record("post", "/auth/register", { phone }, { auth: false });
await record("post", "/auth/verify-otp", otp, { auth: false, keep: false });
await record("post", "/vendors/register", { display_name: "My Cart", vendor_category: "Fruits", locality: "Kondapur" });

// Existing demo vendor with data.
await record("post", "/auth/login", { phone }, { auth: false });
await record("post", "/auth/verify-otp", otp, { auth: false });
await record("post", "/auth/refresh", { refresh_token: "r" }, { auth: false });
await record("get", "/vendors/me");
await record("put", "/vendors/me", { display_name: "Renamed Cart", locality: "Madhapur" });
await record("put", "/vendors/me/availability", { is_live: true });
await record("get", "/vendors");
await record("post", "/inventory", { product_name: "Carrots", category: "Vegetables", indicative_price_inr: 50, quantity_value: 9, quantity_unit: "unit" });
await record("get", "/inventory");
await record("post", "/stop-requests", { vendor_id: "v-2" });
await record("get", "/stop-requests");
await record("get", "/notifications");
await record("delete", "/notifications");
await record("post", "/auth/logout", { refresh_token: "r" }, { auth: false });

console.log(JSON.stringify(out));
