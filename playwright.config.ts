import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  // Specs are independent (fixtures only). The app spaces WarEra requests 250 ms apart, so run them in parallel.
  fullyParallel: true,
  workers: 4,
  outputDir: "output/playwright/test-results",
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4180",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "node start-server.mjs",
    env: { PORT: "4180", ADMIN_STATS_TOKEN: "e2e-only-token" },
    url: "http://127.0.0.1:4180/readyz",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
