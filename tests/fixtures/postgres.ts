import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";

export const learnerA = "2a12ccae-3ca2-47d6-b451-885809274a50";
export const learnerB = "8f258116-9c16-4809-8baa-1ba1f194ce13";

export function testDatabase() {
  if (!process.env.BLD001_TEST_DATABASE_URL) {
    throw new Error("BLOCKED: Set BLD001_TEST_DATABASE_URL for the dedicated loopback PostgreSQL test database.");
  }
  const ownerUrl = new URL(process.env.BLD001_TEST_DATABASE_URL);
  if (!["postgresql:", "postgres:"].includes(ownerUrl.protocol) ||
      !["127.0.0.1", "localhost", "[::1]"].includes(ownerUrl.hostname) ||
      ownerUrl.pathname !== "/learngraph_bld001_test" || ownerUrl.searchParams.has("host")) {
    throw new Error("Use a dedicated loopback PostgreSQL database named learngraph_bld001_test.");
  }
  const password = process.env.BLD001_TEST_APP_PASSWORD ?? randomBytes(24).toString("hex");
  const runtime = new URL(ownerUrl);
  runtime.username = "learngraph_app";
  runtime.password = password;
  return { owner: ownerUrl.href, runtime: runtime.href, password };
}

export async function prepareTestDatabase() {
  const config = testDatabase();
  const owner = new Pool({ connectionString: config.owner, connectionTimeoutMillis: 4000 });
  try {
    // Supabase provides these Auth objects in production. This fixture provides their minimum SQL shape.
    await owner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
      END $$;
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE TABLE IF NOT EXISTS auth.users (id uuid PRIMARY KEY);
    `);
    execFileSync(process.execPath, ["scripts/migrate.mjs"], {
      env: { ...process.env, DATABASE_MIGRATION_URL: config.owner },
      stdio: "inherit",
    });
    const { rows: [command] } = await owner.query(
      "SELECT format('ALTER ROLE learngraph_app LOGIN PASSWORD %L', $1::text) AS ddl", [config.password],
    );
    await owner.query(command.ddl);
    await owner.query("INSERT INTO auth.users (id) VALUES ($1), ($2) ON CONFLICT DO NOTHING", [learnerA, learnerB]);
    return { owner, runtime: config.runtime };
  } catch (error) {
    await owner.end();
    throw error;
  }
}

export async function removeTestLearners(owner: Pool) {
  try {
    await owner.query("DELETE FROM auth.users WHERE id = ANY($1::uuid[])", [[learnerA, learnerB]]);
  } finally {
    await owner.end();
  }
}
