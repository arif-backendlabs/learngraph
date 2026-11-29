import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

const app = "http://127.0.0.1:3100";
process.env.BLD001_TEST_APP_PASSWORD ??= randomBytes(24).toString("hex");

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: app,
    channel: process.env.BLD001_BROWSER_CHANNEL || undefined,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "node tests/fixtures/start-browser-app.mjs 3100",
    url: app,
    timeout: 60000,
  },
});
