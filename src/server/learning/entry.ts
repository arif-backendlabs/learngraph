import "server-only";

import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import entry from "../../../content/v1/entry.json";
import caching from "../../../content/v2/caching.json";
import type { ActivityInput, AssessmentInput } from "@/domain/learning/assessment";
import { type Lesson, type Objective, type Profile, type ProfileInput, type Session, preference } from "@/domain/learning/entry";
import type { Principal } from "@/server/auth/principal";
import { scoped } from "@/server/db/postgres";
import { Problem } from "@/server/problem";
import { applyActivity, cachingObjective, initializeRecommendation, projectProgress, submitAssessment, type ProgressScope } from "./progress";
import { wraparound } from "./reviewed";

const profileRow = z.object({
  adult_acknowledged: z.boolean(),
  preference,
  history_epoch: z.string().regex(/^\d+$/),
});
const objectiveRow = z.object({ slug: z.string(), title: z.string(), summary: z.string() });
const sessionRow = z.object({
  session_id: z.uuid(),
  slug: z.string(),
  title: z.string(),
  summary: z.string(),
  step: z.number().int().positive(),
  revision: z.number().int().nonnegative(),
  state: z.enum(["active", "closed"]),
  preference,
  concept_slug: z.string(),
  catalog_version: z.string(),
  policy_version: z.string(),
  evidence_revision: z.string(),
  history_epoch: z.string(),
  create_digest: z.string(),
  lesson: z.object({
    title: z.string(),
    summary: z.string(),
    example: z.object({ introduction: z.string(), steps: z.array(z.string()) }),
    hint: z.string(),
  }),
});

const historyFields = "adult_ack_at IS NOT NULL AS adult_acknowledged, preference, history_epoch::text";
const sessionProjection = `
  SELECT s.session_id, s.objective_slug AS slug, o.title, o.summary, s.step, s.revision,
         s.state, p.preference, os.concept_slug, s.create_digest, os.lesson, s.catalog_version, s.policy_version,
         s.history_epoch::text, p.evidence_revision::text
    FROM learngraph.learning_session s
    JOIN learngraph.learner_profile p ON p.owner_id = s.owner_id
    JOIN learngraph.objective_step os ON (os.catalog_version, os.objective_slug, os.step_no) =
                                      (s.catalog_version, s.objective_slug, s.step)
    JOIN learngraph.objective o ON (o.catalog_version, o.objective_slug) = (s.catalog_version, s.objective_slug)
   WHERE s.owner_id = $1`;

function toProfile(row: unknown): Profile {
  const profile = profileRow.parse(row);
  return {
    mode: "live",
    adultAcknowledged: profile.adult_acknowledged,
    preference: profile.preference,
    historyVersion: '"' + profile.history_epoch + '"',
  };
}

async function findProfile(client: PoolClient, principal: Principal, lock = false) {
  const result = await client.query(
    `SELECT ${historyFields} FROM learngraph.learner_profile WHERE owner_id = $1${lock ? " FOR NO KEY UPDATE" : ""}`,
    [principal.subject],
  );
  return result.rows[0] ? toProfile(result.rows[0]) : null;
}

async function readEntry(client: PoolClient, principal: Principal) {
  const profile = await findProfile(client, principal);
  const { rows } = await client.query(
    "SELECT objective_slug AS slug, title, summary FROM learngraph.objective WHERE catalog_version = $1 ORDER BY title",
    [caching.catalogVersion],
  );
  return { mode: principal.mode, profile, objectives: z.array(objectiveRow).parse(rows), liveAccess: true };
}

export function bootstrap(principal: Principal) {
  return scoped(principal, (client) => readEntry(client, principal));
}

export function learningHome(principal: Principal) {
  return scoped(principal, async (client) => {
    const entry = await readEntry(client, principal);
    if (!entry.profile?.adultAcknowledged) return { ...entry, pendingVerification: null };
    const { rows: [pending] } = await client.query<{ session_id: string }>(`
      SELECT s.session_id
        FROM learngraph.learning_session s
        JOIN learngraph.issued_question q USING (owner_id, session_id)
       WHERE s.owner_id = $1 AND s.state = 'active' AND s.objective_slug = $2
         AND q.purpose = 'verification' AND q.concept_slug = $3
         AND NOT EXISTS (
           SELECT FROM learngraph.attempt a WHERE (a.owner_id, a.session_id, a.question_id) = (q.owner_id, q.session_id, q.question_id)
         )
       ORDER BY q.issued_at DESC, q.question_id DESC
       LIMIT 1`, [principal.subject, cachingObjective, wraparound]);
    return { ...entry, pendingVerification: pending?.session_id ?? null };
  }, true);
}

export async function saveProfile(principal: Principal, input: ProfileInput) {
  return scoped(principal, async (client) => {
    if (input.adultAcknowledged === true) {
      const inserted = await client.query(
        `INSERT INTO learngraph.learner_profile (owner_id, mode, adult_ack_at, preference)
         VALUES ($1, $2, now(), $3) ON CONFLICT (owner_id) DO NOTHING RETURNING ${historyFields}`,
        [principal.subject, principal.mode, input.preference],
      );
      if (inserted.rows[0]) return toProfile(inserted.rows[0]);
    }
    const existing = await findProfile(client, principal, true);
    if (input.adultAcknowledged === false || (!existing && input.adultAcknowledged === undefined)) {
      throw new Problem(422, "ADULT_ACKNOWLEDGEMENT_REQUIRED", "Confirm that you are 18 or older.", {
        adultAcknowledged: ["Confirm that you are 18 or older."],
      });
    }
    if (!existing) throw new Problem(403, "LIVE_ACCESS_RESTRICTED", "Live learning access is restricted.");
    if (input.preference === existing.preference) return existing;
    const updated = await client.query(
      `UPDATE learngraph.learner_profile SET preference = $2, updated_at = now()
         WHERE owner_id = $1 RETURNING ${historyFields}`,
      [principal.subject, input.preference],
    );
    return toProfile(updated.rows[0]);
  });
}

type SessionRecord = z.infer<typeof sessionRow>;

function progressScope(principal: Principal, record: SessionRecord): ProgressScope {
  return { owner: principal.subject, sessionId: record.session_id, catalogVersion: record.catalog_version,
    policyVersion: record.policy_version, evidenceRevision: record.evidence_revision, objective: record.slug,
    step: record.step, revision: record.revision, lifecycle: record.state };
}

async function projectSession(client: PoolClient, principal: Principal, record: SessionRecord) {
  const objective: Objective = { slug: record.slug, title: record.title, summary: record.summary };
  const path = [record.concept_slug];
  const { nextActivity, ...progress } = await projectProgress(client, progressScope(principal, record), {
    id: objective.slug + "-entry", kind: "explanation", targetConcept: record.concept_slug,
    reasonCode: "objective-entry", reason: "Start with the positions that keys and nodes occupy on a hash ring.",
    conceptPath: path, evidenceIds: [], optional: false,
    controls: record.catalog_version === entry.catalogVersion ? ["reviewed-hint"] : ["reviewed-hint", "request-check"],
  });
  const session: Session = {
    id: record.session_id, objective, mode: "live", step: record.step, revision: record.revision,
    lifecycle: record.state, path: progress.recommendation?.conceptPath ?? path, nextActivity,
  };
  const lesson: Lesson = { source: "reviewed", ...record.lesson };
  return { session, lesson, preference: record.preference, historyVersion: `"${record.history_epoch}"`,
    archivedEntry: record.catalog_version === entry.catalogVersion, ...progress };
}

export async function startSession(principal: Principal, slug: string, historyVersion: string, key: string) {
  const digest = createHash("sha256").update(JSON.stringify({ objectiveSlug: slug })).digest("hex");
  return scoped(principal, async (client) => {
    // The profile lock serializes creation and receipt replay for one owner.
    const profile = await findProfile(client, principal, true);
    if (!profile?.adultAcknowledged) {
      throw new Problem(403, "PROFILE_REQUIRED", "Set up your private learner profile first.");
    }
    if (profile.historyVersion !== historyVersion) {
      throw new Problem(412, "STALE_HISTORY", "Reload your learning page to start a session.");
    }
    const existing = await client.query(sessionProjection + " AND s.create_key = $2", [principal.subject, key]);
    if (existing.rows[0]) {
      const record = sessionRow.parse(existing.rows[0]);
      if (record.create_digest !== digest) {
        throw new Problem(409, "IDEMPOTENCY_CONFLICT", "This request key was already used for another objective.");
      }
      return { created: false, ...await projectSession(client, principal, record) };
    }
    const created = await client.query(
      `INSERT INTO learngraph.learning_session
         (owner_id, catalog_version, objective_slug, policy_version, history_epoch, step, create_key, create_digest)
       SELECT $1, os.catalog_version, os.objective_slug, $2, $3, os.step_no, $4, $5
       FROM learngraph.objective_step os
       WHERE os.catalog_version = $6 AND os.objective_slug = $7 AND os.step_no = 1
       RETURNING session_id`,
      [principal.subject, entry.policyVersion, profile.historyVersion.slice(1, -1), key, digest, caching.catalogVersion, slug],
    );
    if (!created.rows[0]) {
      throw new Problem(422, "UNSUPPORTED_OBJECTIVE", "Choose a supported learning objective.", {
        objectiveSlug: ["Choose a supported learning objective."],
      });
    }
    const stored = await findSession(client, principal, created.rows[0].session_id);
    if (slug === cachingObjective) {
      await initializeRecommendation(client, progressScope(principal, stored), stored.concept_slug);
    }
    return { created: true, ...await projectSession(client, principal, stored) };
  });
}

async function findSession(client: PoolClient, principal: Principal, id: string, lock = false) {
  const { rows } = await client.query(sessionProjection + " AND s.session_id = $2" + (lock ? " FOR NO KEY UPDATE OF s" : ""),
    [principal.subject, id]);
  if (!rows[0]) throw new Problem(404, "SESSION_NOT_FOUND", "This learning session could not be found.");
  return sessionRow.parse(rows[0]);
}

export async function sessionDetails(principal: Principal, id: string) {
  return scoped(principal, async (client) => projectSession(client, principal, await findSession(client, principal, id)), true);
}

async function sessionWrite<T>(principal: Principal, id: string, historyVersion: string,
  run: (client: PoolClient, scope: ProgressScope) => Promise<T>) {
  return scoped(principal, async (client) => {
    const profile = await findProfile(client, principal, true);
    const record = await findSession(client, principal, id, true);
    if (profile?.historyVersion !== historyVersion) {
      throw new Problem(412, "STALE_HISTORY", "Reload your learning page to continue.");
    }
    return run(client, progressScope(principal, record));
  });
}

export function saveAssessment(principal: Principal, id: string, historyVersion: string, key: string, input: AssessmentInput) {
  return sessionWrite(principal, id, historyVersion, (client, scope) => submitAssessment(client, scope, input, key));
}

export function saveActivity(principal: Principal, id: string, historyVersion: string, key: string, input: ActivityInput) {
  return sessionWrite(principal, id, historyVersion, async (client, scope) => {
    if (scope.catalogVersion === entry.catalogVersion) {
      throw new Problem(422, "ARCHIVED_LESSON", "Start a new session to use the assessment activities.");
    }
    const help = await applyActivity(client, scope, input, key);
    return { ...await projectSession(client, principal, await findSession(client, principal, id)), help };
  });
}
