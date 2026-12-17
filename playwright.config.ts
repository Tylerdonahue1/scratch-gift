import { defineConfig, devices } from "@playwright/test";

const port = 3000;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL,
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    userAgent: devices["iPhone 14"].userAgent,
    trace: "on-first-retry",
  },
  webServer: {
    command: process.env.CI ? `npm run start -- --port ${port}` : `npm run dev -- --port ${port}`,
    url: `${baseURL}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      ALLOW_TEST_HOOKS: "1",
      RENDER_MOCK_DELAY_MS: "0",
      DATA_DIR: process.env.CI ? "/tmp/scratch-gift-e2e" : ".data/e2e",
    },
  },
});
