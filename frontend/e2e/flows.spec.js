import { expect, test } from "@playwright/test";

// The mock backend accepts any phone number; the one-time code is always 123456.
const PHONE = "+91 98765 43210";
const OTP = "123456";

async function requestCode(page, { register }) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  if (register) await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Phone number").fill(PHONE);
  await page.getByRole("button", { name: "Send verification code →" }).click();
  await expect(page.getByText("If this number is eligible, an OTP has been requested.")).toBeVisible();
}

async function enterCode(page, code = OTP) {
  await page.getByLabel("One-time password").fill(code);
  await page.getByRole("button", { name: "Verify and continue →" }).click();
}

async function signIn(page) {
  await requestCode(page, { register: false });
  await enterCode(page);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

const goTo = (page, name) => page.getByRole("navigation", { name: "Main" }).getByRole("button", { name }).click();

test("a signed-out visitor is sent to the login screen", async ({ page }) => {
  await page.goto("/inventory");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
});

test("a wrong code shows an error and stays on the code screen", async ({ page }) => {
  await requestCode(page, { register: false });
  await enterCode(page, "000000");
  await expect(page.getByRole("alert")).toContainText("OTP verification failed");
  await expect(page.getByLabel("One-time password")).toBeVisible();
});

test("a new vendor registers, creates a shop and lands on the overview", async ({ page }) => {
  await requestCode(page, { register: true });
  await enterCode(page);

  await expect(page.getByText("Phone verified! Complete your vendor profile.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Meet your new storefront." })).toBeVisible();

  await page.getByLabel("Shop / vendor name").fill("Test Cart");
  await page.getByLabel("Business type").selectOption("Fruits");
  await page.getByLabel("Locality").fill("Kondapur");
  await page.getByRole("button", { name: "Complete registration →" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await goTo(page, "Vendor Dashboard");
  await expect(page.getByRole("heading", { name: "Test Cart" })).toBeVisible();
  await expect(page.getByText("📍 Kondapur, Hyderabad")).toBeVisible();
  await goTo(page, "Digital Ghanti");
  await expect(page.getByText("Welcome to VENDIGO!")).toBeVisible();
});

test("a returning vendor can use every part of the app", async ({ page }) => {
  await signIn(page);

  // Overview
  await expect(page.getByText("Registered vendors")).toBeVisible();

  // Vendor dashboard: go offline, then live again
  await goTo(page, "Vendor Dashboard");
  await page.getByRole("button", { name: "● Go Offline" }).click();
  await expect(page.getByRole("button", { name: "○ Go Live" })).toBeVisible();
  await page.getByRole("button", { name: "○ Go Live" }).click();
  await expect(page.getByRole("button", { name: "● Go Offline" })).toBeVisible();

  // Inventory: add a product
  await goTo(page, "Inventory");
  await page.getByLabel("Product name").fill("Fresh carrots");
  await page.getByLabel("Price (₹)").fill("25");
  await page.getByLabel("Stock quantity").fill("10");
  await page.getByRole("button", { name: "Add to inventory +" }).click();
  const row = page.getByRole("row", { name: /Fresh carrots/ });
  await expect(row).toContainText("₹25/unit");
  await expect(row).toContainText("10 available");

  // Marketplace: search, then ask a live vendor to stop
  await goTo(page, "Marketplace");
  await page.getByLabel("Search vendors, products or areas").fill("lakshmi");
  const card = page.locator(".vendor-card", { hasText: "Lakshmi Fruit Corner" });
  await expect(card).toHaveCount(1);
  await card.getByRole("button", { name: "Request a stop →" }).click();

  // Request Stop: the request is listed
  await goTo(page, "Request Stop");
  await expect(page.getByText("✓ Stop request sent to Lakshmi Fruit Corner in Hitech City.")).toBeVisible();

  // Notifications: it was recorded, and can be cleared
  await goTo(page, "Digital Ghanti");
  await expect(page.getByText("Stop request sent to Lakshmi Fruit Corner in Hitech City.")).toBeVisible();
  await expect(page.getByText("Fresh carrots added to your inventory.")).toBeVisible();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByText("You're all caught up! No notifications right now.")).toBeVisible();
});

test("the map page lists vendors with sample distances", async ({ page }) => {
  await signIn(page);
  await goTo(page, "Live Map");
  await expect(page.getByText("These are illustrative sample coordinates")).toBeVisible();
  await expect(page.locator(".vendor-card", { hasText: "Street Snacks Hub" })).toContainText("away (sample)");
});

test("the session survives a reload, and signing out ends it", async ({ page }) => {
  await signIn(page);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/inventory");
  await expect(page).toHaveURL(/\/login$/);
});
