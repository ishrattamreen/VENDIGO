import { defineConfig } from "@playwright/test";

// End-to-end tests drive the real UI in a browser against the mock backend (no server needed).
//   npm run e2e:install   (once: downloads the browser)
//   npm run e2e
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure" },
  webServer: {
    command: "npm run dev:mock -- --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
