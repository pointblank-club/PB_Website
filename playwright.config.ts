import { defineConfig, devices } from "@playwright/test";
import { config as loadEnv } from "dotenv";

// Specs that read live data skip themselves when there is no database (as in CI).
loadEnv({ path: ".env.local", quiet: true });

const PORT = 3000;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // WebKit stands in for iOS Safari, Chromium for Android Chrome.
  // Specs named *.mobile.spec.ts or *.desktop.spec.ts run only where they apply; the rest run everywhere.
  projects: [
    {
      name: "iphone",
      use: { ...devices["iPhone 15"] },
      testIgnore: /\.desktop\.spec\.ts$/,
    },
    {
      name: "pixel",
      use: { ...devices["Pixel 7"] },
      testIgnore: /\.desktop\.spec\.ts$/,
    },
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
      testIgnore: /\.mobile\.spec\.ts$/,
    },
  ],
  // Expects a production build (`pnpm build`); reuses a server you already have running locally.
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
