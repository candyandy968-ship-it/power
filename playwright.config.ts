import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

const integrated = existsSync("supabase/migrations/20261212000400_orders.sql");
const executablePath = process.env["PINDI_CHROMIUM_PATH"];

export default defineConfig({
  testDir: "./tests/e2e",
  testIgnore: integrated ? [] : "**/integrated/**",
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  forbidOnly: Boolean(process.env["CI"]),
  use: {
    baseURL: "http://127.0.0.1:4173",
    serviceWorkers: "block",
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node tests/support/serve-vercel.mjs",
    url: "http://127.0.0.1:4173",
    timeout: 90_000,
    env: {
      VITE_SUPABASE_URL: "http://127.0.0.1:54329",
      VITE_SUPABASE_ANON_KEY: "qa-browser-fixture",
    },
  },
});
