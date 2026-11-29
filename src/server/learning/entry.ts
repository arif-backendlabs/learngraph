import "server-only";

import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import entry from "../../../content/v1/entry.json";
import { type Lesson, type Objective, type Profile, type ProfileInput, type Session, preference } from "@/domain/learning/entry";
import type { Principal } from "@/server/auth/principal";
import { scoped } from "@/server/db/postgres";
import { Problem } from "@/server/problem";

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
  state: z.literal("active"),
  preference,
  concept_slug: z.string(),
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
         s.state, p.preference, os.concept_slug, s.create_digest, os.lesson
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

export async function bootstrap(principal: Principal) {
  return scoped(principal, async (client) => {
    const profile = await findProfile(client, principal);
    const { rows } = await client.query(
      "SELECT objective_slug AS slug, title, summary FROM learngraph.objective WHERE catalog_version = $1 ORDER BY title",
      [entry.catalogVersion],
    );
    return { mode: principal.mode, profile, objectives: z.array(objectiveRow).parse(rows), liveAccess: true };
  });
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

function projectSession(row: unknown): { session: Session; lesson: Lesson; preference: z.infer<typeof preference> } {
  const record = sessionRow.parse(row);
  const objective: Objective = { slug: record.slug, title: record.title, summary: record.summary };
  const path = [record.concept_slug];
  return {
    session: {
      id: record.session_id, objective, mode: "live", step: record.step,
      revision: record.revision, lifecycle: record.state, path,
      nextActivity: {
        id: objective.slug + "-entry",
        kind: "explanation",
        targetConcept: record.concept_slug,
        reasonCode: "objective-entry",
        reason: "Start with the positions that keys and nodes occupy on a hash ring.",
        conceptPath: path,
        evidenceIds: [],
        optional: false,
        controls: ["reviewed-hint"],
      },
    },
    lesson: { source: "reviewed", ...record.lesson },
    preference: record.preference,
  };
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
      if (sessionRow.parse(existing.rows[0]).create_digest !== digest) {
        throw new Problem(409, "IDEMPOTENCY_CONFLICT", "This request key was already used for another objective.");
      }
      return { created: false, ...projectSession(existing.rows[0]) };
    }
    const created = await client.query(
      `INSERT INTO learngraph.learning_session
         (owner_id, catalog_version, objective_slug, policy_version, history_epoch, step, create_key, create_digest)
       SELECT $1, os.catalog_version, os.objective_slug, $2, $3, os.step_no, $4, $5
       FROM learngraph.objective_step os
       WHERE os.catalog_version = $6 AND os.objective_slug = $7 AND os.step_no = 1
       RETURNING session_id`,
      [principal.subject, entry.policyVersion, profile.historyVersion.slice(1, -1), key, digest, entry.catalogVersion, slug],
    );
    if (!created.rows[0]) {
      throw new Problem(422, "UNSUPPORTED_OBJECTIVE", "Choose a supported learning objective.", {
        objectiveSlug: ["Choose a supported learning objective."],
      });
    }
    const stored = await client.query(sessionProjection + " AND s.session_id = $2",
      [principal.subject, created.rows[0].session_id]);
    return { created: true, ...projectSession(stored.rows[0]) };
  });
}

export async function sessionDetails(principal: Principal, id: string) {
  return scoped(principal, async (client) => {
    const { rows } = await client.query(sessionProjection + " AND s.session_id = $2", [principal.subject, id]);
    if (!rows[0]) throw new Problem(404, "SESSION_NOT_FOUND", "This learning session could not be found.");
    return projectSession(rows[0]);
  });
}
