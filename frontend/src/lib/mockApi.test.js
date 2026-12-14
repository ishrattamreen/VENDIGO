import { beforeEach, describe, expect, it } from "vitest";
import { mockAdapter, mockSettings } from "./mockApi";

mockSettings.delayMs = 0;

async function call(method, url, data, { auth = true } = {}) {
  try {
    return await mockAdapter({
      method,
      url,
      data: data && JSON.stringify(data),
      headers: auth ? { Authorization: "Bearer x" } : {},
    });
  } catch (error) {
    return error.response;
  }
}
const signIn = async (mode) => {
  await call("post", `/api/v1/auth/${mode}`, { phone: "+919876543210" }, { auth: false });
  return call("post", "/api/v1/auth/verify-otp", { phone: "+919876543210", token: "123456" }, { auth: false });
};

beforeEach(() => sessionStorage.clear());

describe("mock API", () => {
  it("requires a token outside the auth endpoints", async () => {
    expect((await call("get", "/api/v1/vendors/me", null, { auth: false })).status).toBe(401);
  });

  it("rejects a wrong OTP and accepts the demo code", async () => {
    await call("post", "/api/v1/auth/login", { phone: "+919876543210" }, { auth: false });
    const bad = await call(
      "post",
      "/api/v1/auth/verify-otp",
      { phone: "+919876543210", token: "000000" },
      { auth: false },
    );
    expect(bad.status).toBe(401);
    expect((await signIn("login")).data.access_token).toBe("mock-access");
  });

  it("refresh answers like verify-otp, including the user", async () => {
    const refreshed = (await call("post", "/api/v1/auth/refresh", { refresh_token: "r" }, { auth: false })).data;
    expect(Object.keys(refreshed).sort()).toEqual([
      "access_token",
      "expires_in",
      "refresh_token",
      "token_type",
      "user",
    ]);
  });

  it("logout works without an access token, like the real endpoint", async () => {
    const response = await call("post", "/api/v1/auth/logout", { refresh_token: "r" }, { auth: false });
    expect(response.status).toBe(200);
  });

  it("registration leaves no vendor until the profile is created", async () => {
    await signIn("register");
    expect((await call("get", "/api/v1/vendors/me")).status).toBe(404);
    const created = await call("post", "/api/v1/vendors/register", {
      display_name: "My Cart",
      vendor_category: "Fruits",
      locality: "Kondapur",
    });
    expect(created.status).toBe(201);
    expect((await call("get", "/api/v1/vendors/me")).data.display_name).toBe("My Cart");
    expect((await call("get", "/api/v1/notifications")).data).toHaveLength(2);
  });

  it("login gives the demo vendor with stock, and go-live adds a notification", async () => {
    await signIn("login");
    expect((await call("get", "/api/v1/inventory")).data).toHaveLength(4);
    const vendor = (await call("put", "/api/v1/vendors/me/availability", { is_live: false })).data;
    expect(vendor.is_live).toBe(false);
    expect((await call("get", "/api/v1/notifications")).data[0].message).toBe("Your cart is now offline.");
  });

  it("adds inventory and lists vendors with product names", async () => {
    await signIn("login");
    await call("post", "/api/v1/inventory", {
      product_name: "Carrots",
      category: "Vegetables",
      indicative_price_inr: 50,
      quantity_value: 9,
      quantity_unit: "unit",
    });
    expect((await call("get", "/api/v1/inventory")).data).toHaveLength(5);
    const vendors = (await call("get", "/api/v1/vendors")).data;
    expect(vendors).toHaveLength(3);
    expect(vendors[0].products).toContain("Carrots");
  });

  it("stop requests: works for others, blocked for your own cart", async () => {
    await signIn("login");
    expect((await call("post", "/api/v1/stop-requests", { vendor_id: "v-2" })).status).toBe(201);
    expect((await call("post", "/api/v1/stop-requests", { vendor_id: "v-me" })).status).toBe(400);
    expect((await call("get", "/api/v1/stop-requests")).data[0].vendor_name).toBe("Lakshmi Fruit Corner");
    expect((await call("get", "/api/v1/notifications")).data[0].message).toBe(
      "Stop request sent to Lakshmi Fruit Corner in Hitech City.",
    );
  });

  it("clears notifications and 404s unknown routes", async () => {
    await signIn("login");
    await call("delete", "/api/v1/notifications");
    expect((await call("get", "/api/v1/notifications")).data).toEqual([]);
    expect((await call("get", "/api/v1/nope")).status).toBe(404);
  });
});
