/**
 * Dev-only fake backend: replaces axios's network adapter so the whole UI works with no
 * server. Start it with `npm run dev:mock` (see config/env.js). It follows
 * docs/api-contract.md and uses the demo data from the original VENDIGO prototype.
 *
 * Demo login: any phone number, OTP 123456.
 *  - "Create account" -> new account, goes through the profile step.
 *  - "Login"          -> existing demo vendor with data.
 * State lives in sessionStorage: it survives a reload and resets with the tab.
 */
import { AxiosError } from "axios";
// ".js" is explicit so scripts/dump_mock.mjs can load this file in plain Node (Vite does not need it).
import { SAMPLE_POSITIONS } from "../config/map.js";

const STORE_KEY = "vendigo_mock_db";
const DEMO_OTP = "123456";

export const mockSettings = { delayMs: 300 };

const OTHER_VENDORS = [
  {
    id: "v-2",
    display_name: "Lakshmi Fruit Corner",
    vendor_category: "Fruits",
    locality: "Hitech City",
    is_live: true,
    products: "Mangoes, Bananas, Apples",
    pos: SAMPLE_POSITIONS[1],
  },
  {
    id: "v-3",
    display_name: "Street Snacks Hub",
    vendor_category: "Snacks",
    locality: "Kondapur",
    is_live: false,
    products: "Samosa, Mirchi Bajji",
    pos: SAMPLE_POSITIONS[2],
  },
];

const welcomeNotifications = () => [
  { id: "n-1", message: "Welcome to VENDIGO!" },
  { id: "n-2", message: "Your marketplace is ready." },
];

const demoVendor = () => ({
  id: "v-me",
  display_name: "My Vendor Cart",
  vendor_category: "Vegetables",
  locality: "Madhapur",
  is_live: true,
  latitude: SAMPLE_POSITIONS[0][0],
  longitude: SAMPLE_POSITIONS[0][1],
});

const demoInventory = () => [
  {
    id: "i-1",
    product_name: "Tomatoes",
    category: "Vegetables",
    indicative_price_inr: 30,
    quantity_unit: "kg",
    quantity_value: 20,
  },
  {
    id: "i-2",
    product_name: "Onions",
    category: "Vegetables",
    indicative_price_inr: 35,
    quantity_unit: "kg",
    quantity_value: 15,
  },
  {
    id: "i-3",
    product_name: "Fresh Mangoes",
    category: "Fruits",
    indicative_price_inr: 80,
    quantity_unit: "kg",
    quantity_value: 12,
  },
  {
    id: "i-4",
    product_name: "Coriander",
    category: "Vegetables",
    indicative_price_inr: 10,
    quantity_unit: "bunch",
    quantity_value: 25,
  },
];

const seedDb = () => ({
  mode: "login",
  vendor: demoVendor(),
  inventory: demoInventory(),
  stops: [],
  notifications: welcomeNotifications(),
});

function loadDb() {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY)) ?? seedDb();
  } catch {
    return seedDb();
  }
}
const saveDb = (db) => sessionStorage.setItem(STORE_KEY, JSON.stringify(db));

const ok = (data, status = 200) => ({ status, data });
const fail = (status, detail) => ({ status, data: { detail } });
const uid = (prefix) => `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e4)}`;
const notify = (db, message) => db.notifications.unshift({ id: uid("n"), message });

const session = (phone) => ({
  access_token: "mock-access",
  refresh_token: "mock-refresh",
  token_type: "bearer",
  expires_in: 3600,
  user: { id: "u-me", phone },
});
const otpSent = { message: "If this number is eligible, an OTP has been requested." };

/** Vendors as the list endpoint returns them (own vendor first, then the others). */
function listVendors(db) {
  const own = db.vendor && { ...db.vendor, products: db.inventory.map((i) => i.product_name).join(", ") };
  const others = OTHER_VENDORS.map(({ pos, ...v }) => ({ ...v, latitude: pos[0], longitude: pos[1] }));
  return [own, ...others].filter(Boolean);
}

// [method, path pattern, handler({ db, body, match })]
const routes = [
  [
    "POST",
    /^\/auth\/register$/,
    ({ db }) => {
      db.mode = "register";
      return ok(otpSent);
    },
  ],
  [
    "POST",
    /^\/auth\/login$/,
    ({ db }) => {
      db.mode = "login";
      return ok(otpSent);
    },
  ],
  [
    "POST",
    /^\/auth\/verify-otp$/,
    ({ db, body }) => {
      if (String(body.token) !== DEMO_OTP) return fail(401, "OTP verification failed (demo code is 123456)");
      if (db.mode === "register") Object.assign(db, { vendor: null, inventory: [], stops: [], notifications: [] });
      else if (!db.vendor) Object.assign(db, seedDb());
      return ok(session(body.phone));
    },
  ],
  ["POST", /^\/auth\/refresh$/, () => ok(session("+910000000000"))],
  ["POST", /^\/auth\/logout$/, () => ok({ message: "Logged out successfully" })],

  ["GET", /^\/vendors\/me$/, ({ db }) => (db.vendor ? ok(db.vendor) : fail(404, "Vendor profile not found"))],
  [
    "POST",
    /^\/vendors\/register$/,
    ({ db, body }) => {
      if (db.vendor) return fail(409, "Vendor profile already exists");
      db.vendor = { ...demoVendor(), ...body, is_live: false };
      db.notifications = welcomeNotifications();
      return ok(db.vendor, 201);
    },
  ],
  [
    "PUT",
    /^\/vendors\/me$/,
    ({ db, body }) => {
      Object.assign(db.vendor, body);
      return ok(db.vendor);
    },
  ],
  [
    "PUT",
    /^\/vendors\/me\/availability$/,
    ({ db, body }) => {
      db.vendor.is_live = Boolean(body.is_live);
      notify(db, db.vendor.is_live ? "Your cart is now live!" : "Your cart is now offline.");
      return ok(db.vendor);
    },
  ],
  ["GET", /^\/vendors$/, ({ db }) => ok(listVendors(db))],

  ["GET", /^\/inventory$/, ({ db }) => ok(db.inventory)],
  [
    "POST",
    /^\/inventory$/,
    ({ db, body }) => {
      const item = { id: uid("i"), ...body };
      db.inventory.unshift(item);
      notify(db, `${body.product_name} added to your inventory.`);
      return ok(item, 201);
    },
  ],

  ["GET", /^\/stop-requests$/, ({ db }) => ok(db.stops)],
  [
    "POST",
    /^\/stop-requests$/,
    ({ db, body }) => {
      const target = listVendors(db).find((v) => v.id === body.vendor_id);
      if (!target) return fail(404, "Vendor not found");
      if (target.id === db.vendor?.id) return fail(400, "You can't request a stop from your own cart.");
      const request = {
        id: uid("s"),
        vendor_id: target.id,
        vendor_name: target.display_name,
        vendor_area: target.locality,
      };
      db.stops.unshift(request);
      notify(db, `Stop request sent to ${target.display_name} in ${target.locality}.`);
      return ok(request, 201);
    },
  ],

  ["GET", /^\/notifications$/, ({ db }) => ok(db.notifications)],
  [
    "DELETE",
    /^\/notifications$/,
    ({ db }) => {
      db.notifications = [];
      return ok({ message: "Notifications cleared" });
    },
  ],
];

const PUBLIC = /^\/auth\/(register|login|verify-otp|refresh|logout)$/;

export async function mockAdapter(config) {
  await new Promise((resolve) => setTimeout(resolve, mockSettings.delayMs));

  const path = new URL(config.url, "http://mock").pathname.replace(/^\/api\/v1/, "");
  const method = (config.method ?? "get").toUpperCase();
  const db = loadDb();

  let result;
  const authHeader = config.headers?.Authorization ?? config.headers?.get?.("Authorization");
  if (!PUBLIC.test(path) && !authHeader) {
    result = fail(401, "Authentication credentials are required");
  } else {
    let body = {};
    try {
      body = config.data ? JSON.parse(config.data) : {};
    } catch {
      // non-JSON body: ignore
    }
    const route = routes.find(([m, pattern]) => m === method && pattern.test(path));
    result = route
      ? route[2]({ db, body, match: path.match(route[1]) })
      : fail(404, `Mock API has no handler for ${method} ${path}`);
  }

  saveDb(db);
  console.debug(`[mock] ${method} ${path} -> ${result.status}`);

  const response = {
    data: result.data,
    status: result.status,
    statusText: String(result.status),
    headers: {},
    config,
    request: {},
  };
  if (result.status >= 400) {
    throw new AxiosError(
      `Request failed with status code ${result.status}`,
      result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response,
    );
  }
  return response;
}
