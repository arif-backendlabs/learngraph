import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Pool, type PoolClient } from "pg";
import { learnerA, learnerB, prepareTestDatabase, removeTestLearners } from "../fixtures/postgres";
import { bootstrap, saveProfile, sessionDetails, startSession } from "@/server/learning/entry";

const first = { subject: learnerA, mode: "live" } as const;
const second = { subject: learnerB, mode: "live" } as const;
const slug = "consistent-hashing";
const epoch = '"0"';

let owner: Pool | undefined;
let runtime: Pool | undefined;

beforeAll(async () => {
  const db = await prepareTestDatabase();
  owner = db.owner;
  process.env.DATABASE_URL = db.runtime;
  runtime = new Pool({ connectionString: db.runtime, max: 1 });
  await owner.query("DELETE FROM learngraph.learner_profile WHERE owner_id = ANY($1::uuid[])", [[learnerA, learnerB]]);
});

afterAll(async () => {
  await runtime?.end();
  if (owner) await removeTestLearners(owner);
});

async function context(client: PoolClient, subject: string, isAnonymous = false, otherSubject = subject) {
  await client.query(
    "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
    [JSON.stringify({ sub: subject, is_anonymous: isAnonymous }), otherSubject],
  );
}

describe("entry through native PostgreSQL", () => {
  it("starts without a profile, requires adult consent and returns the same saved preference", async () => {
    expect(await bootstrap(first)).toMatchObject({ profile: null, objectives: [{ slug }] });
    await expect(startSession(first, slug, epoch, randomUUID())).rejects.toMatchObject({ status: 403 });
    await expect(saveProfile(first, { preference: "guided" })).rejects.toMatchObject({ status: 422 });
    const created = await saveProfile(first, { preference: "guided", adultAcknowledged: true });
    expect(created).toEqual({ mode: "live", adultAcknowledged: true, preference: "guided", historyVersion: epoch });
    expect(await saveProfile(first, { preference: "guided", adultAcknowledged: true })).toEqual(created);
    expect((await bootstrap(first)).profile).toEqual(created);
    await saveProfile(second, { preference: "direct", adultAcknowledged: true });
    expect((await bootstrap(second)).profile?.preference).toBe("direct");
  });

  it("starts distinct sessions, replays a concurrent duplicate and rejects stale or changed requests", async () => {
    const key = randomUUID();
    const [one, two] = await Promise.all([
      startSession(first, slug, epoch, key),
      startSession(first, slug, epoch, key),
    ]);
    expect([one.created, two.created].sort()).toEqual([false, true]);
    expect(one.session.id).toBe(two.session.id);
    const three = await startSession(first, slug, epoch, randomUUID());
    expect(three.session.id).not.toBe(one.session.id);
    await expect(startSession(first, "another-goal", epoch, key)).rejects.toMatchObject({ status: 409 });
    await expect(startSession(first, "another-goal", epoch, randomUUID())).rejects.toMatchObject({ status: 422 });
    await expect(startSession(first, slug, '"1"', key)).rejects.toMatchObject({ status: 412 });
    const independent = await startSession(second, slug, epoch, key);
    expect(independent.session.id).not.toBe(one.session.id);

    const read = await sessionDetails(first, one.session.id);
    expect(read.session.path).toEqual(["hash"]);
    expect(read.lesson).toMatchObject({ title: "Place a key on the ring", source: "reviewed" });
    expect(Object.keys(read.lesson).sort()).toEqual(["example", "hint", "source", "summary", "title"]);
    await expect(sessionDetails(second, one.session.id)).rejects.toMatchObject({ status: 404, code: "SESSION_NOT_FOUND" });
    await expect(sessionDetails(second, randomUUID())).rejects.toMatchObject({ status: 404, code: "SESSION_NOT_FOUND" });
  });

  it("enforces RLS on unfiltered SQL, initial claims, mode, writes and transaction cleanup", async () => {
    const client = await runtime!.connect();
    try {
      const relation = "SELECT owner_id FROM learngraph.learning_session";
      const profiles = "SELECT owner_id FROM learngraph.learner_profile";
      expect((await client.query(relation)).rows).toEqual([]);
      await client.query("BEGIN");
      await context(client, learnerA);
      expect((await client.query(relation)).rows).toEqual([{ owner_id: learnerA }, { owner_id: learnerA }]);
      expect((await client.query(profiles)).rows).toEqual([{ owner_id: learnerA }]);
      expect((await client.query("UPDATE learngraph.learner_profile SET preference = 'guided' WHERE owner_id = $1", [learnerB])).rowCount).toBe(0);
      await client.query("COMMIT");
      expect((await client.query(relation)).rows).toEqual([]);

      await client.query("BEGIN");
      await context(client, learnerB, true);
      expect((await client.query(profiles)).rows).toEqual([]);
      await context(client, learnerB, false, learnerA);
      expect((await client.query(relation)).rows).toEqual([]);
      await context(client, learnerB);
      expect((await client.query(relation)).rows).toEqual([{ owner_id: learnerB }]);
      await expect(client.query(`
        INSERT INTO learngraph.learning_session
          (owner_id, catalog_version, objective_slug, policy_version, history_epoch, step, create_key, create_digest)
        VALUES ($1, 'catalog-v1', $2, 'learning-v1', 0, 1, $3, repeat('a', 64))
      `, [learnerA, slug, randomUUID()])).rejects.toMatchObject({ code: "42501" });
      await client.query("ROLLBACK");
      expect((await client.query(relation)).rows).toEqual([]);
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });

  it("forces RLS and leaves browser roles and the runtime role without privileged grants", async () => {
    const check = await owner!.query(`
      SELECT rolbypassrls, rolsuper FROM pg_roles WHERE rolname = 'learngraph_app';
    `);
    expect(check.rows).toEqual([{ rolbypassrls: false, rolsuper: false }]);
    const grants = await owner!.query(`
      SELECT has_schema_privilege('anon', 'learngraph', 'USAGE') AS anon_access,
        has_schema_privilege('authenticated', 'learngraph', 'USAGE') AS browser_access,
        has_column_privilege('learngraph_app', 'learngraph.learner_profile', 'mode', 'UPDATE') AS change_mode,
        has_table_privilege('learngraph_app', 'learngraph.objective', 'INSERT') AS write_curriculum,
        (SELECT bool_and(relrowsecurity AND relforcerowsecurity)
         FROM pg_class WHERE oid IN ('learngraph.learner_profile'::regclass, 'learngraph.learning_session'::regclass)) AS forced
    `);
    expect(grants.rows).toEqual([{ anon_access: false, browser_access: false, change_mode: false, write_curriculum: false, forced: true }]);
  });
});
