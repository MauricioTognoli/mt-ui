import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: ["consumer.spec.ts", "theme.spec.ts", "motion.spec.ts"],
  outputDir: process.env.MT_UI_TEST_OUTPUT_DIR,
  workers: 1,
  retries: 0,
  reporter: "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.MT_UI_CONSUMER_URL,
    channel: process.env.MT_UI_BROWSER_CHANNEL || undefined,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
});
