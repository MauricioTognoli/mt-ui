import path from "node:path";

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  outputDir: path.resolve(__dirname, "..", "..", "test-results", "site"),
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  retries: 0,
  reporter: "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.MT_UI_TEST_BASE_URL,
    channel: process.env.MT_UI_BROWSER_CHANNEL || undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    locale: "en-US",
    serviceWorkers: "block",
  },
});
