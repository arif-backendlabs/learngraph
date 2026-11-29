import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Pool, type PoolClient } from "pg";
import type { Principal } from "@/server/auth/principal";
import { databaseConfig } from "@/server/env";
import { learnerA, learnerB, prepareTestDatabase, removeTestLearners } from "../fixtures/postgres";
import { bootstrap, learningHome, saveActivity, saveAssessment, saveProfile, sessionDetails, startSession } from "@/server/learning/entry";

const first = { subject: learnerA, mode: "live" } as const;
const second = { subject: learnerB, mode: "live" } as const;
const slug = "consistent-hashing";
const epoch = '"0"';

let owner: Pool | undefined;
let runtime: Pool | undefined;
let runtimeUrl: string;

function useLoopbackDatabase(url: string) {
  vi.stubEnv("APP_ORIGIN", undefined);
  vi.stubEnv("DATABASE_CA_PEM", undefined);
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("VERCEL_ENV", undefined);
  vi.stubEnv("DATABASE_URL", url);
}

beforeAll(async () => {
  const db = await prepareTestDatabase();
  owner = db.owner;
  runtimeUrl = db.runtime;
  useLoopbackDatabase(runtimeUrl);
  runtime = new Pool({ connectionString: runtimeUrl, max: 1 });
  await owner.query("DELETE FROM learngraph.learner_profile WHERE owner_id = ANY($1::uuid[])", [[learnerA, learnerB]]);
});

afterAll(async () => {
  try {
    await runtime?.end();
    if (owner) await removeTestLearners(owner);
  } finally {
    vi.unstubAllEnvs();
  }
});

async function context(client: PoolClient, subject: string, isAnonymous = false, otherSubject = subject) {
  await client.query(
    "SELECT set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)",
    [JSON.stringify({ sub: subject, is_anonymous: isAnonymous }), otherSubject],
  );
}

describe("entry through native PostgreSQL", () => {
  it("uses the loopback fixture despite inherited hosted database settings", async () => {
    expect(databaseConfig().connectionString === runtimeUrl).toBe(true);

    vi.stubEnv("APP_ORIGIN", "https://preview.example.test");
    vi.stubEnv("DATABASE_CA_PEM", "synthetic conflicting PEM");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("DATABASE_URL", "synthetic conflicting database URL");

    useLoopbackDatabase(runtimeUrl);

    expect(databaseConfig().connectionString === runtimeUrl).toBe(true);
    expect(await bootstrap(first)).toMatchObject({ profile: null });
  });

  it("starts without a profile, requires adult consent and returns the same saved preference", async () => {
    expect(await bootstrap(first)).toMatchObject({ profile: null, objectives: [{ slug }, { slug: "distributed-caching" }] });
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

const caching = "distributed-caching";
const sound = "There is no node at or above 90, so the walk restarts at 0 and reaches 10.";
const interval = "Node 5 now owns the interval after 70 through 5, crossing zero.";
const path = ["cache-change", "cache-assignment", "ownership", "traversal", "wraparound"];

async function issueHashingQuestion(principal: Principal = first) {
  const { session } = await startSession(principal, slug, epoch, randomUUID());
  return saveActivity(principal, session.id, epoch, randomUUID(), {
    revision: session.revision, action: "request-check", activityId: session.nextActivity.id,
  });
}

describe("assessment and caching through native PostgreSQL", () => {
  it("preserves a session pinned to the unmodified BLD-001 catalog", async () => {
    const key = randomUUID();
    const original = await owner!.query(`INSERT INTO learngraph.learning_session
      (owner_id, catalog_version, objective_slug, policy_version, history_epoch, step, create_key, create_digest)
      VALUES ($1, 'catalog-v1', 'consistent-hashing', 'learning-v1', 0, 1, $2, repeat('a', 64)) RETURNING session_id`,
    [learnerA, key]);
    const id = original.rows[0].session_id;
    const view = await sessionDetails(first, id);
    expect(view).toMatchObject({ archivedEntry: true, session: { lifecycle: "active", path: ["hash"], revision: 0 },
      lesson: { title: "Place a key on the ring" } });
    expect(view.session.nextActivity.controls).toEqual(["reviewed-hint"]);
    const versions = await owner!.query("SELECT distinct catalog_version FROM learngraph.objective WHERE objective_slug = $1", [caching]);
    expect(versions.rows).toEqual([{ catalog_version: "catalog-v2" }]);
    await owner!.query("DELETE FROM learngraph.learning_session WHERE session_id = $1", [id]);
  });

  it("persists one receipt for concurrent submissions, closes the source, and explains the new session with owned evidence", async () => {
    const ready = await issueHashingQuestion();
    const id = ready.session.id;
    const question = ready.question!;
    expect(Object.keys(question).sort()).toEqual(["concept", "helpUsed", "id", "prompt", "purpose", "requiresReasoning", "source"]);
    expect((await sessionDetails(first, id)).feedback).toBeUndefined();
    const input = { revision: ready.session.revision, questionId: question.id, result: "10", reasoning: "" };
    await expect(saveAssessment(second, id, epoch, randomUUID(), input)).rejects.toMatchObject({ status: 404, code: "SESSION_NOT_FOUND" });
    const foreign = await issueHashingQuestion(second);
    await expect(saveAssessment(second, foreign.session.id, epoch, randomUUID(), input)).rejects.toMatchObject({ status: 404, code: "QUESTION_NOT_FOUND" });
    await expect(saveAssessment(first, id, '"1"', randomUUID(), input)).rejects.toMatchObject({ status: 412 });
    await expect(saveAssessment(first, id, epoch, randomUUID(), { ...input, revision: 0 })).rejects.toMatchObject({ status: 409 });

    const key = randomUUID();
    const [one, two, three] = await Promise.all([key, key, randomUUID()].map((key) => saveAssessment(first, id, epoch, key, input)));
    expect([one.created, two.created, three.created].sort()).toEqual([false, false, true]);
    expect(one.feedback).toEqual(two.feedback);
    expect(one.feedback).toEqual(three.feedback);
    expect(one.feedback).toMatchObject({ resultVerdict: "correct", reasoningVerdict: "ambiguous", assisted: false });
    await expect(saveAssessment(first, id, epoch, key, { ...input, result: "70" })).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    await expect(saveAssessment(first, id, epoch, randomUUID(), { ...input, result: "70" })).rejects.toMatchObject({ code: "ASSESSMENT_ALREADY_SUBMITTED" });
    const aggregate = (await owner!.query(`SELECT count(DISTINCT a.attempt_id)::int AS attempts, count(e.evidence_id)::int AS evidence
      FROM learngraph.attempt a JOIN learngraph.evidence e USING (owner_id, attempt_id) WHERE a.session_id = $1`, [id])).rows[0];
    expect(aggregate).toEqual({ attempts: 1, evidence: 1 });
    const read = await sessionDetails(first, id);
    const close = await saveActivity(first, id, epoch, randomUUID(), {
      revision: read.session.revision, action: "continue", activityId: read.feedback!.nextActivity.id,
    });
    expect(close.session.lifecycle).toBe("closed");
    expect((await saveAssessment(first, id, epoch, key, input)).feedback).toEqual(one.feedback);

    const startKey = randomUUID();
    const [next, replay] = await Promise.all([1, 2].map(() => startSession(first, caching, epoch, startKey)));
    expect(next.session.id).toBe(replay.session.id);
    expect(next.session.id).not.toBe(id);
    expect(next.session.nextActivity).toMatchObject({ reasonCode: "relevant-insufficient", optional: true, conceptPath: path,
      evidenceIds: one.feedback.evidenceIds });
    expect(next.evidence).toMatchObject([{ id: one.feedback.evidenceIds[0], objective: slug, concept: "wraparound",
      sessionId: id, questionId: question.id, prompt: question.prompt, result: "10", reasoning: "", assistance: false, uncertainty: true,
      assessedAt: expect.stringMatching(/Z$/) }]);
    const secondCaching = await startSession(second, caching, epoch, randomUUID());
    expect(secondCaching.session.nextActivity).toMatchObject({ reasonCode: "relevant-unassessed", optional: true, evidenceIds: [] });
    expect(secondCaching.evidence).toEqual([]);
    expect((await sessionDetails(first, next.session.id)).evidence).toEqual(next.evidence);

    const skip = { revision: next.session.revision, action: "skip" as const, activityId: next.session.nextActivity.id };
    const skipKey = randomUUID();
    const skipped = await saveActivity(first, next.session.id, epoch, skipKey, skip);
    expect(skipped.session.nextActivity).toMatchObject({ kind: "continue", optional: false });
    expect(skipped.question).toBeUndefined();
    expect(skipped.evidence).toEqual(next.evidence);
    expect((await saveActivity(first, next.session.id, epoch, skipKey, skip)).session).toEqual(skipped.session);
    await expect(saveActivity(first, next.session.id, epoch, randomUUID(), { ...skip, revision: skipped.session.revision,
      action: "take-offer" })).rejects.toMatchObject({ status: 422 });
    expect((await owner!.query("SELECT count(*)::int AS count FROM learngraph.attempt")).rows[0].count).toBe(1);
  });

  it("records assistance, keeps gaps provisional, and rolls back every write on a database failure", async () => {
    const ready = await issueHashingQuestion();
    const id = ready.session.id;
    const questionId = ready.question!.id;
    const hint = { revision: ready.session.revision, action: "hint" as const, questionId };
    const hintKey = randomUUID();
    const assisted = await saveActivity(first, id, epoch, hintKey, hint);
    expect(assisted.question?.helpUsed).toBe(true);
    expect(assisted.help?.hint).not.toContain("Node 10");
    expect((await saveActivity(first, id, epoch, hintKey, hint)).help).toEqual(assisted.help);
    const input = { revision: assisted.session.revision, questionId, result: "70", reasoning: "" };
    await expect(saveAssessment(first, id, epoch, hintKey, input)).rejects.toMatchObject({ code: "IDEMPOTENCY_CONFLICT" });
    const key = randomUUID();
    const before = await owner!.query("SELECT evidence_revision FROM learngraph.learner_profile WHERE owner_id = $1", [learnerA]);
    await owner!.query("ALTER TABLE learngraph.evidence ADD CONSTRAINT test_reject_evidence CHECK (false) NOT VALID");
    try {
      await expect(saveAssessment(first, id, epoch, key, input)).rejects.toMatchObject({ code: "23514" });
      const after = await sessionDetails(first, id);
      expect(after.session.revision).toBe(assisted.session.revision);
      expect(after.question).toEqual(assisted.question);
      expect(after.feedback).toBeUndefined();
      expect((await owner!.query("SELECT evidence_revision FROM learngraph.learner_profile WHERE owner_id = $1", [learnerA])).rows)
        .toEqual(before.rows);
      expect((await owner!.query("SELECT * FROM learngraph.session_operation WHERE operation_key = $1", [key])).rowCount).toBe(0);
    } finally {
      await owner!.query("ALTER TABLE learngraph.evidence DROP CONSTRAINT test_reject_evidence");
    }
    const { feedback } = await saveAssessment(first, id, epoch, key, input);
    expect(feedback).toMatchObject({ assisted: true, resultVerdict: "incorrect", reasoningVerdict: "ambiguous" });
    const next = await startSession(first, caching, epoch, randomUUID());
    expect(next.session.nextActivity).toMatchObject({ reasonCode: "relevant-gap", evidenceIds: feedback.evidenceIds });
    expect(next.evidence[0].misconception).toBeUndefined();
  });

  it("takes one optional check and later bypasses it only with two qualifying families", async () => {
    const ready = await issueHashingQuestion();
    const { feedback: hashingFeedback } = await saveAssessment(first, ready.session.id, epoch, randomUUID(), {
      revision: ready.session.revision, questionId: ready.question!.id, result: "10", reasoning: sound,
    });
    const next = await startSession(first, caching, epoch, randomUUID());
    expect(next.session.nextActivity.optional).toBe(true);
    expect((await learningHome(first)).pendingVerification).toBeNull();
    const command = { revision: next.session.revision, action: "take-offer" as const, activityId: next.session.nextActivity.id };
    const key = randomUUID();
    const [started, replay] = await Promise.all([key, key].map((key) => saveActivity(first, next.session.id, epoch, key, command)));
    expect(started.question?.id).toBe(replay.question?.id);
    expect(started.question).toMatchObject({ concept: "wraparound", purpose: "verification", helpUsed: false });
    expect((await learningHome(first)).pendingVerification).toBe(next.session.id);
    expect((await learningHome(second)).pendingVerification).toBeNull();
    const { feedback } = await saveAssessment(first, next.session.id, epoch, randomUUID(), {
      revision: started.session.revision, questionId: started.question!.id, result: "0, 5, 90", reasoning: interval,
    });
    expect(feedback.evidenceIds).toHaveLength(2);
    expect((await learningHome(first)).pendingVerification).toBeNull();
    const completed = await sessionDetails(first, next.session.id);
    expect(completed.session.nextActivity).toMatchObject({ kind: "continue", reasonCode: "verification-completed", optional: false });
    const teaching = await saveActivity(first, next.session.id, epoch, randomUUID(), {
      revision: completed.session.revision, action: "continue", activityId: completed.session.nextActivity.id,
    });
    expect(teaching.feedback).toEqual(completed.feedback);
    expect(teaching.lesson.title).toBe("Route keys after a cache node joins");
    const wrap = completed.evidence.find(({ sessionId, concept }) => sessionId === next.session.id && concept === "wraparound");
    const continued = await startSession(first, caching, epoch, randomUUID());
    expect(continued.session.nextActivity).toMatchObject({ kind: "continue", targetConcept: "cache-change", optional: false,
      reasonCode: "prerequisite-supported", evidenceIds: [wrap?.id, hashingFeedback.evidenceIds[0]] });
    expect(continued.evidence.map(({ concept }) => concept)).toEqual(["wraparound", "wraparound"]);
  });

  it("isolates all new learner relations across pooled contexts and excludes unrelated records", async () => {
    const open = await startSession(second, caching, epoch, randomUUID());
    const next = await startSession(second, caching, epoch, randomUUID());
    const take = await saveActivity(second, next.session.id, epoch, randomUUID(), {
      revision: next.session.revision, action: "take-offer", activityId: next.session.nextActivity.id,
    });
    const refreshed = await sessionDetails(second, open.session.id);
    expect(refreshed.session.nextActivity).toMatchObject({ reasonCode: "verification-unavailable", optional: false, evidenceIds: [] });
    await expect(saveActivity(second, open.session.id, epoch, randomUUID(), {
      revision: open.session.revision, action: "take-offer", activityId: open.session.nextActivity.id,
    })).rejects.toMatchObject({ status: 422 });
    await saveAssessment(second, next.session.id, epoch, randomUUID(), {
      revision: take.session.revision, questionId: take.question!.id, result: "5, 8", reasoning: "",
    });
    // Leave an existing, unrelated cache-change fixture as the only evidence under the second learner.
    await owner!.query("DELETE FROM learngraph.evidence WHERE owner_id = $1 AND concept_slug = 'wraparound'", [learnerB]);
    const unrelated = await startSession(second, caching, epoch, randomUUID());
    expect(unrelated.session.nextActivity).toMatchObject({ reasonCode: "verification-unavailable", evidenceIds: [], optional: false,
      reason: expect.stringContaining("There is no saved wraparound assessment") });

    const tables = ["issued_question", "attempt", "evidence", "session_operation", "recommendation", "recommendation_evidence"];
    const { rows } = await owner!.query(`SELECT relname, relrowsecurity, relforcerowsecurity,
        has_table_privilege('anon', c.oid, 'SELECT') AS anon,
        has_table_privilege('authenticated', c.oid, 'SELECT') AS browser
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'learngraph' AND c.relname = ANY($1)`, [tables]);
    expect(rows).toHaveLength(tables.length);
    for (const row of rows) expect(row).toMatchObject({ relrowsecurity: true, relforcerowsecurity: true, anon: false, browser: false });
    const client = await runtime!.connect();
    try {
      for (const table of tables) expect((await client.query(`SELECT owner_id FROM learngraph.${table}`)).rows).toEqual([]);
      await client.query("BEGIN");
      await context(client, learnerB);
      for (const table of tables) {
        expect((await client.query(`SELECT owner_id FROM learngraph.${table} WHERE owner_id <> $1`, [learnerB])).rows).toEqual([]);
      }
      const own = await client.query("SELECT evidence_id FROM learngraph.evidence");
      expect(own.rowCount).toBe(1);
      const foreign = (await owner!.query("SELECT evidence_id FROM learngraph.evidence WHERE owner_id = $1 LIMIT 1", [learnerA])).rows[0];
      await expect(client.query("INSERT INTO learngraph.recommendation_evidence VALUES ($1, $2, $3)",
        [learnerB, unrelated.session.id, foreign.evidence_id])).rejects.toMatchObject({ code: "23503" });
      await client.query("ROLLBACK");
      expect((await client.query("SELECT * FROM learngraph.evidence")).rows).toEqual([]);
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
});
