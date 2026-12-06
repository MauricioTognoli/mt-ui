import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "consumer.spec.ts",
  outputDir: process.env.MT_UI_TEST_OUTPUT_DIR,
  workers: 1,
  retries: 0,
  reporter: "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.MT_UI_CONSUMER_URL,
    channel: process.env.MT_UI_BROWSER_CHANNEL || undefined,
  },
});
