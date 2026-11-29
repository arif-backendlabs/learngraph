import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";
import { learnerA, learnerB, testDatabase } from "./tests/fixtures/postgres";

const app = "http://127.0.0.1:3100";
process.env.BLD001_TEST_APP_PASSWORD ??= randomBytes(24).toString("hex");
const database = testDatabase();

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
    command: "node scripts/start.mjs",
    url: app,
    env: {
      APP_ORIGIN: app,
      PORT: "3100",
      SUPABASE_URL: "http://127.0.0.1:3101",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
      LIVE_ALLOWED_SUBJECTS: [learnerA, learnerB].join(","),
      DATABASE_URL: database.runtime,
      NEXT_TELEMETRY_DISABLED: "1",
    },
    timeout: 60000,
  },
});
