import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  build: { sourcemap: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.js"],
    globals: true,
    // Playwright specs run with `npm run e2e`, not under vitest.
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
