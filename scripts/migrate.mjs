import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import pg from "pg";

try {
  loadEnvFile(".env.migrate.local");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const url = process.env.DATABASE_MIGRATION_URL;
if (!url) throw new Error("Set DATABASE_MIGRATION_URL to the Supabase migration connection.");
if (!URL.canParse(url)) throw new Error("DATABASE_MIGRATION_URL is invalid.");
const migrationUrl = new URL(url);
const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(migrationUrl.hostname);
if (!["postgresql:", "postgres:"].includes(migrationUrl.protocol) ||
    migrationUrl.searchParams.has("host") || migrationUrl.searchParams.getAll("sslmode").length > 1 ||
    (!loopback && migrationUrl.searchParams.get("sslmode") !== "verify-full")) {
  throw new Error("Use a PostgreSQL migration connection with sslmode=verify-full for remote hosts.");
}
const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });

try {
  await client.connect();
  await client.query("SELECT pg_advisory_lock(1327791, 1)");
  await client.query(`
    CREATE SCHEMA IF NOT EXISTS learngraph_migration;
    REVOKE ALL ON SCHEMA learngraph_migration FROM PUBLIC, anon, authenticated;
    CREATE TABLE IF NOT EXISTS learngraph_migration.applied (
      name text PRIMARY KEY, digest text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  const directory = new URL("../db/migrations/", import.meta.url);
  const files = (await readdir(directory)).filter((name) => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort();
  const { rows } = await client.query("SELECT name, digest FROM learngraph_migration.applied ORDER BY name");
  for (const [index, entry] of rows.entries()) {
    if (files[index] !== entry.name) throw new Error("The applied migration order differs from the repository.");
  }
  for (const [index, name] of files.entries()) {
    const sql = (await readFile(new URL(name, directory), "utf8")).replaceAll("\r\n", "\n");
    const digest = createHash("sha256").update(sql).digest("hex");
    if (rows[index]) {
      if (rows[index].digest !== digest) throw new Error("Applied migration changed: " + name);
      continue;
    }
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO learngraph_migration.applied (name, digest) VALUES ($1, $2)", [name, digest]);
      await client.query("COMMIT");
      console.log("Applied " + name);
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("Migration failed for " + name + (error.code ? " (SQLSTATE " + error.code + ")" : ""));
      throw error;
    }
  }
  console.log("Database migrations are current.");
} catch (error) {
  console.error(error.code ? "Database operation failed (" + error.code + ")." : "Database operation failed. Check the connection and migration order.");
  process.exitCode = 1;
} finally {
  await client.end();
}
