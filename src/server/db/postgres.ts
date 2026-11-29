import "server-only";

import { Pool, type PoolClient } from "pg";
import type { Principal } from "@/server/auth/principal";
import { databaseUrl } from "@/server/env";

let pool: Pool | undefined;

export async function scoped<T>(principal: Principal, run: (client: PoolClient) => Promise<T>, snapshot = false) {
  pool ??= new Pool({
    connectionString: databaseUrl(),
    max: 3,
    connectionTimeoutMillis: 4000,
    idleTimeoutMillis: 10000,
    allowExitOnIdle: true,
  }).on("error", () => {
    console.error(JSON.stringify({ operation: "idle_database_connection", outcome: "unavailable" }));
  });

  const client = await pool.connect();
  try {
    await client.query(snapshot ? "BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY" : "BEGIN");
    const context = await client.query(
      `SELECT set_config('request.jwt.claims', $1, true),
              set_config('request.jwt.claim.sub', $2, true),
              set_config('statement_timeout', '5000', true)
       WHERE current_user = 'learngraph_app' AND session_user = 'learngraph_app'
         AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname = current_user AND (rolsuper OR rolbypassrls))`,
      [JSON.stringify({ sub: principal.subject, is_anonymous: false }), principal.subject],
    );
    if (!context.rowCount) throw new Error("The dedicated database role is required");
    const result = await run(client);
    await client.query("COMMIT");
    client.release();
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
      client.release();
    } catch {
      client.release(true);
    }
    throw error;
  }
}
