import "server-only";

import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import { verdict, type ActivityInput, type AssessmentInput, type Feedback, type Question } from "@/domain/learning/assessment";
import type { Activity, Session } from "@/domain/learning/entry";
import { Problem } from "@/server/problem";
import { recommendWraparound, reasons, type PolicyEvidence, type ReasonCode } from "./policy";
import { cachingFamily, gradeResponse, hashingFamily, reviewedItem, rubricVersion, wraparound, type Family } from "./reviewed";

export const hashingObjective = "consistent-hashing";
export const cachingObjective = "distributed-caching";

export type ProgressScope = {
  owner: string;
  sessionId: string;
  catalogVersion: string;
  policyVersion: string;
  evidenceRevision: string;
  objective: string;
  step: number;
  revision: number;
  lifecycle: Session["lifecycle"];
};

type StoredQuestion = {
  question_id: string;
  concept_slug: string;
  family_id: Family;
  rubric_version: string;
  purpose: Question["purpose"];
  prompt: string;
  assisted_at: Date | null;
};

type Attempt = {
  attempt_id: string;
  payload_digest: string;
  assisted: boolean;
  feedback_text: string;
  reviewed_solution: string;
};

type Recommendation = {
  decision_id: string;
  target_concept: string;
  concept_path: string[];
  reason_code: ReasonCode;
  offer_state: "offered" | "taken" | "skipped" | "advanced";
  evidence_revision: string;
  recheck_at: Date | null;
};

const evidenceRow = z.object({
  id: z.uuid(), concept: z.string(), objective: z.string(), sessionId: z.uuid(), questionId: z.uuid(),
  prompt: z.string(), result: z.string(), reasoning: z.string(),
  resultVerdict: verdict, reasoningVerdict: verdict, assistance: z.boolean(), assessedAt: z.iso.datetime(),
  misconception_code: z.string().nullable(), excerpt: z.string().nullable(), family: z.string(),
});

const evidenceProjection = `
  SELECT e.evidence_id AS id, e.concept_slug AS concept, q.objective_slug AS objective,
         q.session_id AS "sessionId", q.question_id AS "questionId", q.prompt, a.result, a.reasoning,
         e.result_verdict AS "resultVerdict", e.reasoning_verdict AS "reasoningVerdict", a.assisted AS assistance,
         to_char(e.assessed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS "assessedAt",
         e.misconception_code, e.excerpt, q.family_id AS family
    FROM learngraph.evidence e
    JOIN learngraph.attempt a ON (a.owner_id, a.attempt_id) = (e.owner_id, e.attempt_id)
    JOIN learngraph.issued_question q ON (q.owner_id, q.session_id, q.question_id) = (a.owner_id, a.session_id, a.question_id)
    JOIN learngraph.learning_session s ON (s.owner_id, s.session_id) = (q.owner_id, q.session_id)
   WHERE e.owner_id = $1`;

function projectEvidence(rows: unknown[]): PolicyEvidence[] {
  return rows.map((row) => {
    const { misconception_code, excerpt, ...fields } = evidenceRow.parse(row);
    return {
      ...fields,
      source: "reviewed",
      uncertainty: fields.resultVerdict === "ambiguous" || fields.reasoningVerdict === "ambiguous" || fields.reasoningVerdict === "partial",
      misconception: misconception_code && excerpt ? { code: misconception_code, excerpt } : undefined,
      disputed: false,
    };
  });
}

async function priorEvidence(client: PoolClient, scope: ProgressScope) {
  const { rows } = await client.query(evidenceProjection + `
    AND e.concept_slug = $2 AND e.catalog_version = $3 AND s.policy_version = $4 AND q.session_id <> $5
    ORDER BY e.assessed_at DESC, e.evidence_id DESC`,
  [scope.owner, wraparound, scope.catalogVersion, scope.policyVersion, scope.sessionId]);
  return projectEvidence(rows);
}

async function verificationUsed(client: PoolClient, scope: ProgressScope) {
  const { rows: [{ used }] } = await client.query<{ used: boolean }>(`SELECT EXISTS (
    SELECT FROM learngraph.issued_question WHERE owner_id = $1 AND catalog_version = $2 AND family_id = $3 AND session_id <> $4
  ) AS used`, [scope.owner, scope.catalogVersion, cachingFamily, scope.sessionId]);
  return used;
}

export async function initializeRecommendation(client: PoolClient, scope: ProgressScope, concept: string) {
  const { rows } = await client.query<{ path: string[] }>(`
    WITH RECURSIVE routes(path) AS (
      SELECT ARRAY[$2::text]
      UNION ALL
      SELECT r.path || e.prerequisite_slug FROM routes r
        JOIN learngraph.concept_edge e ON e.catalog_version = $1 AND e.dependent_slug = r.path[cardinality(r.path)]
        WHERE e.kind = 'required' AND NOT (e.prerequisite_slug = ANY(r.path)) AND cardinality(r.path) < 12
    )
    SELECT path FROM routes WHERE path[cardinality(path)] = $3 ORDER BY cardinality(path), path LIMIT 1`,
  [scope.catalogVersion, concept, wraparound]);
  if (!rows[0]) throw new Error("Reviewed caching prerequisite unavailable");
  const decision = recommendWraparound(await priorEvidence(client, scope), Date.now());
  const offer = decision.code !== "prerequisite-supported" && !await verificationUsed(client, scope);
  await client.query(`INSERT INTO learngraph.recommendation
      (owner_id, session_id, target_concept, concept_path, reason_code, offer_state, evidence_revision, recheck_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
  [scope.owner, scope.sessionId, wraparound, rows[0].path, decision.code,
    offer ? "offered" : "advanced", scope.evidenceRevision, decision.recheckAt]);
  await writeCitations(client, scope, decision.records);
}

async function writeCitations(client: PoolClient, scope: ProgressScope, records: readonly PolicyEvidence[]) {
  await client.query(`INSERT INTO learngraph.recommendation_evidence (owner_id, session_id, evidence_id)
    SELECT $1, $2, unnest($3::uuid[])`, [scope.owner, scope.sessionId, records.map(({ id }) => id)]);
}

async function readRecommendation(client: PoolClient, scope: ProgressScope, refresh = false) {
  if (scope.objective !== cachingObjective) return null;
  const { rows: [stored] } = await client.query<Recommendation>(`SELECT * FROM learngraph.recommendation
    WHERE owner_id = $1 AND session_id = $2`, [scope.owner, scope.sessionId]);
  if (!stored) throw new Error("Caching session has no recommendation");
  const now = Date.now();
  const used = scope.lifecycle === "active" && stored.offer_state === "offered" && await verificationUsed(client, scope);
  if ((stored.offer_state === "offered" || stored.offer_state === "advanced") && scope.lifecycle === "active" &&
    (used || stored.evidence_revision !== scope.evidenceRevision || (stored.recheck_at && stored.recheck_at.getTime() <= now))) {
    const decision = recommendWraparound(await priorEvidence(client, scope), now);
    const offerState = used || decision.code === "prerequisite-supported" ? "advanced" : stored.offer_state;
    if (refresh) {
      await client.query(`UPDATE learngraph.recommendation SET reason_code = $3, offer_state = $4,
        evidence_revision = $5, recheck_at = $6, decided_at = now() WHERE owner_id = $1 AND session_id = $2`,
      [scope.owner, scope.sessionId, decision.code, offerState, scope.evidenceRevision, decision.recheckAt]);
      await client.query("DELETE FROM learngraph.recommendation_evidence WHERE owner_id = $1 AND session_id = $2",
        [scope.owner, scope.sessionId]);
      await writeCitations(client, scope, decision.records);
    }
    return { stored: { ...stored, reason_code: decision.code, offer_state: offerState }, records: decision.records };
  }
  const { rows } = await client.query(evidenceProjection + ` AND e.evidence_id IN (
    SELECT evidence_id FROM learngraph.recommendation_evidence WHERE owner_id = $1 AND session_id = $2
  ) ORDER BY e.assessed_at DESC, e.evidence_id DESC`, [scope.owner, scope.sessionId]);
  return { stored, records: projectEvidence(rows) };
}

function recommendationActivity(recommendation: NonNullable<Awaited<ReturnType<typeof readRecommendation>>>): Activity {
  const { stored, records } = recommendation;
  const optional = stored.offer_state === "offered";
  const reasonCode = records.length || stored.reason_code === "relevant-unassessed" ? stored.reason_code : "relevant-unassessed";
  const exhausted = stored.offer_state === "advanced" && reasonCode !== "prerequisite-supported";
  return {
    id: stored.decision_id, kind: optional ? "verification" : "continue", targetConcept: stored.target_concept,
    reasonCode: exhausted ? "verification-unavailable" : reasonCode,
    reason: exhausted ? `${reasons[reasonCode]} Continue to the lesson. There is no unused reviewed wraparound check.` : reasons[reasonCode],
    conceptPath: stored.concept_path, evidenceIds: records.map(({ id }) => id), optional,
    controls: [...(optional ? ["continue", "take-offer", "skip"] as const : ["continue"] as const),
      ...(records.length ? ["inspect-evidence"] as const : [])],
  };
}

async function readQuestion(client: PoolClient, scope: ProgressScope) {
  const { rows } = await client.query<StoredQuestion>(`SELECT question_id, concept_slug, family_id, rubric_version, purpose, prompt, assisted_at
    FROM learngraph.issued_question WHERE owner_id = $1 AND session_id = $2`, [scope.owner, scope.sessionId]);
  return rows[0];
}

function publicQuestion(question: StoredQuestion): Question {
  return { id: question.question_id, concept: question.concept_slug, prompt: question.prompt, purpose: question.purpose,
    requiresReasoning: true, helpUsed: !!question.assisted_at, source: "reviewed" };
}

async function readAttempt(client: PoolClient, scope: ProgressScope, question: StoredQuestion) {
  const { rows } = await client.query<Attempt>(`SELECT attempt_id, payload_digest, assisted, feedback_text, reviewed_solution
    FROM learngraph.attempt WHERE owner_id = $1 AND session_id = $2 AND question_id = $3`,
  [scope.owner, scope.sessionId, question.question_id]);
  return rows[0];
}

async function readFeedback(client: PoolClient, scope: ProgressScope, attempt: Attempt, question: StoredQuestion, path: string[]) {
  const { rows } = await client.query(evidenceProjection + " AND e.attempt_id = $2 ORDER BY e.concept_slug", [scope.owner, attempt.attempt_id]);
  const records = projectEvidence(rows);
  const primary = records.find(({ concept }) => concept === question.concept_slug);
  if (!primary) throw new Error("Completed assessment has no evidence for its target");
  const ids = records.map(({ id }) => id);
  const verification = question.purpose === "verification";
  const feedback: Feedback = {
    attemptId: attempt.attempt_id, status: "completed", resultVerdict: primary.resultVerdict,
    reasoningVerdict: primary.reasoningVerdict, assisted: attempt.assisted, feedbackText: attempt.feedback_text,
    reviewedSolution: attempt.reviewed_solution, evidenceIds: ids,
    nextActivity: {
      id: attempt.attempt_id, kind: "continue", targetConcept: verification ? path[0] : question.concept_slug,
      reasonCode: verification ? "verification-completed" : "assessment-completed",
      reason: verification ? "Your verification is saved. Continue to the caching lesson." : "Your assessment is saved. Continue to your learning objectives.",
      conceptPath: path, evidenceIds: ids, optional: false, controls: ["continue", "inspect-evidence"],
    },
  };
  return { feedback, records };
}

export async function projectProgress(client: PoolClient, scope: ProgressScope, entry: Activity) {
  const recommendation = await readRecommendation(client, scope);
  const decision = recommendation && recommendationActivity(recommendation);
  const question = await readQuestion(client, scope);
  const attempt = question && await readAttempt(client, scope, question);
  const path = decision?.conceptPath ?? [wraparound];
  const completed = attempt && await readFeedback(client, scope, attempt, question, path);
  let nextActivity = decision && !decision.optional ? { ...decision, targetConcept: decision.conceptPath[0] } : decision ?? entry;
  if (completed) nextActivity = completed.feedback.nextActivity;
  else if (question) nextActivity = {
    id: question.question_id, kind: "assessment", targetConcept: question.concept_slug,
    reasonCode: "reviewed-assessment", reason: "Submit a result and explain how you found it.",
    conceptPath: path, evidenceIds: [], optional: false, controls: ["reviewed-hint"],
  };
  if (scope.lifecycle === "closed") nextActivity = { ...nextActivity, optional: false, controls: [] };
  const cited = new Map([...(recommendation?.records ?? []), ...(completed?.records ?? [])].map((record) => {
    const evidence: Omit<PolicyEvidence, "family"> & { family?: string } = { ...record };
    delete evidence.family;
    return [evidence.id, evidence] as const;
  }));
  return {
    nextActivity, recommendation: decision ?? undefined,
    question: question && !attempt ? publicQuestion(question) : undefined,
    feedback: completed?.feedback, evidence: [...cited.values()],
  };
}

const digest = (input: object) => createHash("sha256").update(JSON.stringify(input)).digest("hex");

async function operation(client: PoolClient, scope: ProgressScope, key: string, kind: string, hash: string) {
  const { rows: [receipt] } = await client.query<{ kind: string; request_digest: string }>(`
    SELECT kind, request_digest FROM learngraph.session_operation WHERE owner_id = $1 AND session_id = $2 AND operation_key = $3`,
  [scope.owner, scope.sessionId, key]);
  if (receipt && (receipt.kind !== kind || receipt.request_digest !== hash)) {
    throw new Problem(409, "IDEMPOTENCY_CONFLICT", "This request key was already used for a different operation.");
  }
  return !!receipt;
}

async function saveOperation(client: PoolClient, scope: ProgressScope, key: string, kind: string, hash: string, questionId?: string) {
  await client.query(`INSERT INTO learngraph.session_operation (owner_id, session_id, operation_key, kind, request_digest, question_id)
    VALUES ($1, $2, $3, $4, $5, $6)`, [scope.owner, scope.sessionId, key, kind, hash, questionId]);
}

function requireRevision(scope: ProgressScope, revision: number) {
  if (scope.revision !== revision) throw new Problem(409, "STALE_SESSION", "Reload this session before trying again.");
  if (scope.lifecycle === "closed") throw new Problem(422, "SESSION_CLOSED", "This learning session has ended.");
}

function invalidActivity(): never {
  throw new Problem(422, "ACTIVITY_UNAVAILABLE", "This activity is no longer available. Reload your session to continue.");
}

function questionNotFound(): never {
  throw new Problem(404, "QUESTION_NOT_FOUND", "This question could not be found in the learning session.");
}

export async function applyActivity(client: PoolClient, scope: ProgressScope, input: ActivityInput, key: string) {
  const hash = digest(input);
  const replay = await operation(client, scope, key, "activity", hash);
  const question = await readQuestion(client, scope);
  if (replay) {
    return input.action === "hint" && question && scope.lifecycle === "active" && !await readAttempt(client, scope, question)
      ? { hint: reviewedItem(question.family_id, question.rubric_version).hint } : undefined;
  }
  requireRevision(scope, input.revision);
  let questionId: string | undefined;
  let help: { hint: string } | undefined;
  if (input.action === "close") {
    await closeSession(client, scope);
  } else if (input.action === "hint") {
    if (question?.question_id !== input.questionId) questionNotFound();
    if (await readAttempt(client, scope, question)) invalidActivity();
    help = { hint: reviewedItem(question.family_id, question.rubric_version).hint };
    questionId = question.question_id;
    await client.query(`UPDATE learngraph.issued_question SET assisted_at = COALESCE(assisted_at, clock_timestamp())
      WHERE owner_id = $1 AND session_id = $2 AND question_id = $3`, [scope.owner, scope.sessionId, questionId]);
  } else if (input.action === "request-check") {
    if (scope.objective !== hashingObjective || input.activityId !== `${hashingObjective}-entry` || question) invalidActivity();
    questionId = await issueQuestion(client, scope, hashingFamily);
  } else if (input.action === "continue" && question) {
    const attempt = await readAttempt(client, scope, question);
    if (attempt?.attempt_id !== input.activityId) invalidActivity();
    if (scope.objective === hashingObjective) await closeSession(client, scope);
  } else {
    const recommendation = await readRecommendation(client, scope, true);
    if (!recommendation || recommendation.stored.decision_id !== input.activityId || question ||
      (recommendation.stored.offer_state !== "offered" && input.action !== "continue")) invalidActivity();
    if (recommendation.stored.offer_state === "offered") {
      if (input.action === "take-offer") questionId = await issueQuestion(client, scope, cachingFamily);
      await client.query("UPDATE learngraph.recommendation SET offer_state = $3 WHERE owner_id = $1 AND session_id = $2",
        [scope.owner, scope.sessionId, input.action === "take-offer" ? "taken" : "skipped"]);
    }
  }
  await saveOperation(client, scope, key, "activity", hash, questionId);
  await incrementRevision(client, scope);
  return help;
}

async function closeSession(client: PoolClient, scope: ProgressScope) {
  await client.query(`UPDATE learngraph.learning_session SET state = 'closed', closed_at = now()
    WHERE owner_id = $1 AND session_id = $2`, [scope.owner, scope.sessionId]);
}

async function issueQuestion(client: PoolClient, scope: ProgressScope, family: Family) {
  const item = reviewedItem(family);
  const { rows: [row] } = await client.query<{ question_id: string }>(`INSERT INTO learngraph.issued_question
    (owner_id, session_id, catalog_version, objective_slug, step, concept_slug, family_id, rubric_version, purpose, prompt)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING question_id`,
  [scope.owner, scope.sessionId, scope.catalogVersion, scope.objective, scope.step, item.concept, family, rubricVersion, item.purpose, item.prompt]);
  return row.question_id;
}

async function incrementRevision(client: PoolClient, scope: ProgressScope) {
  await client.query("UPDATE learngraph.learning_session SET revision = revision + 1 WHERE owner_id = $1 AND session_id = $2",
    [scope.owner, scope.sessionId]);
}

export async function submitAssessment(client: PoolClient, scope: ProgressScope, input: AssessmentInput, key: string) {
  const { questionId, result, reasoning, revision } = input;
  const requestDigest = digest(input);
  const payloadDigest = digest({ questionId, result, reasoning });
  const replay = await operation(client, scope, key, "assessment", requestDigest);
  const question = await readQuestion(client, scope);
  if (question?.question_id !== questionId) questionNotFound();
  let attempt = await readAttempt(client, scope, question);
  const created = !attempt;
  if (attempt && attempt.payload_digest !== payloadDigest) {
    throw new Problem(409, "ASSESSMENT_ALREADY_SUBMITTED", "A different answer was already submitted for this question.");
  }
  if (!attempt) {
    requireRevision(scope, revision);
    reviewedItem(question.family_id, question.rubric_version);
    const graded = gradeResponse(question.family_id, result, reasoning);
    const { rows: [inserted] } = await client.query<Attempt>(`INSERT INTO learngraph.attempt
      (owner_id, session_id, question_id, catalog_version, payload_digest, result, reasoning, assisted, feedback_text, reviewed_solution)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING attempt_id, payload_digest, assisted, feedback_text, reviewed_solution`,
    [scope.owner, scope.sessionId, questionId, scope.catalogVersion, payloadDigest, result, reasoning, !!question.assisted_at,
      graded.feedbackText, graded.solution]);
    attempt = inserted;
    for (const dimension of graded.dimensions) {
      await client.query(`INSERT INTO learngraph.evidence
        (owner_id, attempt_id, catalog_version, concept_slug, result_verdict, reasoning_verdict, misconception_code, excerpt)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`, [scope.owner, attempt.attempt_id, scope.catalogVersion, dimension.concept,
        dimension.result, dimension.reasoning, dimension.misconception?.code, dimension.misconception?.excerpt]);
    }
    await client.query("UPDATE learngraph.learner_profile SET evidence_revision = evidence_revision + 1 WHERE owner_id = $1", [scope.owner]);
    await incrementRevision(client, scope);
  }
  if (!replay) await saveOperation(client, scope, key, "assessment", requestDigest, questionId);
  const recommendation = await readRecommendation(client, scope);
  const { feedback } = await readFeedback(client, scope, attempt, question, recommendation?.stored.concept_path ?? [wraparound]);
  return { created, feedback };
}
