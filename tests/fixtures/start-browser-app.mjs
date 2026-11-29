import { cp } from "node:fs/promises";
import { learnerA, learnerB, testDatabase } from "./postgres.ts";

const port = process.argv[2];
if (port !== "3100" && port !== "3102") throw new Error("Use a browser fixture port.");

const { runtime } = testDatabase();
// Apply the fixture only to this child. The local app script loads the repository's .env.local.
for (const key of ["DATABASE_CA_PEM", "DATABASE_MIGRATION_URL", "VERCEL", "VERCEL_ENV"]) {
  delete process.env[key];
}
Object.assign(process.env, {
  HOSTNAME: "127.0.0.1",
  PORT: port,
  APP_ORIGIN: `http://127.0.0.1:${port}`,
  SUPABASE_URL: "http://127.0.0.1:3101",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture",
  LIVE_ALLOWED_SUBJECTS: [learnerA, learnerB].join(","),
  DATABASE_URL: runtime,
  NEXT_TELEMETRY_DISABLED: "1",
  // Next's standalone startup uses this marker to skip reloading packaged dotenv files.
  __NEXT_PROCESSED_ENV: "true",
});

await cp(".next/static", ".next/standalone/.next/static", { recursive: true });
await import("../../.next/standalone/server.js");
