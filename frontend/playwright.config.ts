import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 4,
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: "**/*.mobile.spec.ts" },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: "**/*.mobile.spec.ts" },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testIgnore: "**/*.mobile.spec.ts" },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] }, testMatch: "**/*.mobile.spec.ts" },
  ],
});
