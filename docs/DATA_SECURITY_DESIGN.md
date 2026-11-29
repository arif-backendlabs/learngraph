# Data design and security boundaries

DES-001 · PostgreSQL and offline persistence design for implementation.

## Entity relationships

```mermaid
erDiagram
    AUTH_USER ||--o| LEARNER_PROFILE : owns
    CATALOG ||--o{ CONCEPT : defines
    CATALOG ||--o{ OBJECTIVE : defines
    CONCEPT ||--o{ CONCEPT_EDGE : dependent
    CONCEPT ||--o{ CONCEPT_EDGE : prerequisite
    OBJECTIVE ||--o{ OBJECTIVE_STEP : sequences
    CONCEPT ||--o{ OBJECTIVE_STEP : targets
    LEARNER_PROFILE ||--o{ LEARNING_SESSION : owns
    OBJECTIVE ||--o{ LEARNING_SESSION : selects
    LEARNING_SESSION ||--o{ ISSUED_QUESTION : issues
    ISSUED_QUESTION ||--o| ATTEMPT : receives
    ATTEMPT ||--o{ EVIDENCE : supports
    CONCEPT ||--o{ EVIDENCE : evaluated
    LEARNING_SESSION ||--o{ SESSION_OPERATION : applies
    LEARNING_SESSION ||--o| RECOMMENDATION : holds
    RECOMMENDATION ||--o{ RECOMMENDATION_EVIDENCE : cites
    EVIDENCE ||--o{ RECOMMENDATION_EVIDENCE : supports
    LEARNER_PROFILE |o--o{ AI_USAGE : incurs
```

## Table definitions

Use lower-case slugs for content references and UUIDs for learner state. Timestamps are server-generated `timestamptz` in UTC and API timestamps use ISO 8601. Local time is for display. Bound text and JSON fields and constrain enums, counters and valid state transitions. Published catalog rows are immutable. The runtime has no catalog write grants.

| Relation | Key fields and constraints |
| --- | --- |
| `catalog` | `version text PK`, `source_digest text UNIQUE`, `published_at`. The digest corresponds to the reviewed source bundle. |
| `concept` | PK `(catalog_version, concept_slug)`, FK catalog. Stable slug, label and short description. |
| `concept_edge` | PK `(catalog_version, dependent_slug, prerequisite_slug)`, composite FKs to concepts, kind required/related, rationale, no self edges. |
| `objective` | PK `(catalog_version, objective_slug)`, FK catalog. Title, summary and reviewed matcher aliases. |
| `objective_step` | PK `(catalog_version, objective_slug, step_no)`, FKs to objective and target concept. Versioned branch and candidate rules in bounded validated JSON, including path priority. Step number is positive. |
| `learner_profile` | `owner_id uuid PK` referencing `auth.users.id ON DELETE CASCADE`. Immutable mode live/demo, `adult_ack_at` required in live, preference direct/guided, `history_epoch` and `evidence_revision` initialized to 0, create/update times. Identity metadata stays with Auth. |
| `learning_session` | PK `(owner_id, session_id)`, FK profile cascade, FK catalog/objective restrict. Pinned policy version, history epoch, step, state, revision, owner-unique create key and canonical create digest, unsolicited offers constrained to 0 or 1, offer state, started/closed times. |
| `issued_question` | PK `(owner_id, session_id, question_id)`, FK session cascade. Step, target concept FK and matching catalog version, item family and rubric version, immutable safe prompt and parameters, private server rubric reference, source and version, issued/assisted times. The locked session transition enforces one active question. |
| `attempt` | PK `(owner_id, attempt_id)`, composite FK to issued question cascade. Unique `(owner_id, session_id, question_id)`. Canonical payload hash, result and reasoning, assistance snapshot, per-dimension verdicts, feedback, provider/prompt versions as applicable, submitted and graded times. Pending state, lease token and expiration prevent stale finalization. |
| `evidence` | PK `(owner_id, evidence_id)`, same-owner FK attempt cascade and composite FK concept restrict. Unique `(owner_id, attempt_id, catalog_version, concept_slug)`. Assessed time, rubric version, result and reasoning verdicts, signal, possible misconception code and verified excerpt offsets, optional challenge time/reason. Validate catalog and dimension from the issued question. |
| `session_operation` | PK `(owner_id, session_id, operation_key)`, FK session cascade. Kind, request digest, state, lease, timestamps, resulting IDs or bounded receipt. Save content receipts only where needed for retries, without duplicating learner response text. |
| `recommendation` | PK `(owner_id, session_id)`, FK session cascade. Current decision UUID, activity/reason/target, bounded prerequisite path, session/evidence revision, versions, decision time and `recheck_at`. Replace after applicable revisions or freshness changes. |
| `recommendation_evidence` | PK `(owner_id, session_id, evidence_id)` with same-owner FKs to recommendation and evidence, both cascade. Write with the recommendation. Render reasons from currently valid cited records. |
| `ai_usage` | `reservation_id uuid PK`, `owner_id uuid NULL` FK profile on delete set null, server operation/call slot unique key, project class, opaque request correlation, state, reserved/settled integer micro-USD, tokens, latency and times. No learner text or prompt or response body. |

Add covering indexes for `learning_session(owner_id, started_at DESC, session_id)`, `evidence(owner_id, concept_slug, assessed_at DESC, evidence_id)`, `evidence(owner_id, assessed_at DESC, evidence_id)`, `attempt(owner_id, session_id, submitted_at DESC)`, `recommendation_evidence(owner_id, evidence_id)` and `ai_usage(owner_id, reserved_at)` plus `ai_usage(reserved_at)`. Include indexes covering child foreign keys used for deletion if not supplied by these or the primary/unique keys. Derive status from evidence. Store misconception definitions and answer rubrics in reviewed content. Issued questions retain the source parameters and version needed to reconstruct the private key.

## Identity and SQL access

- Use the Supabase SSR client for cookie updates. Verify identity with `getClaims()` at every protected operation. Validate issuer/project, audience, subject, expiry and anonymous claim. Live learning and AI require an allowed verified subject and an adult acknowledgement. If the subject is unavailable before enrolment, allow OAuth sign-in to reach an access-pending page and approve the verified subject administratively. Responses with private data or refreshed sessions use `Cache-Control: private, no-store`. [Supabase SSR identity](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)
- Keep all app tables in an unexposed `learngraph` schema. Revoke privileges from PUBLIC, `anon` and `authenticated`. Runtime SQL uses a dedicated role with no table ownership, no admin/owner membership and `NOBYPASSRLS`. Enable and force RLS on learner relations. With one checked-out client, begin a transaction and bind parameterized transaction-local `request.jwt.claims` and `request.jwt.claim.sub` values from the verified server principal. RLS `USING` and `WITH CHECK` require that subject and, for the profile, the derived mode. Null or empty context denies access. Cross-table FKs include ownership. Test context removal on commit/rollback through the shared pooler. PostgreSQL trusts the app's identity settings. Authorization checks in the app remain necessary. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Data API privileges](https://supabase.com/docs/guides/api/securing-your-api)
- Grant required operations only and forbid changes to ownership, mode and content keys with column grants or constraints. The runtime credential is privileged relative to browser users because its holder can choose the transaction identity. Protect it in server environment secrets and keep it out of ordinary CI. Reserve owner credentials for migrations. Never use a Supabase secret/service-role key in a request. Narrow private usage functions run with a dedicated no-login definer role that can access the ledger. Use fully qualified names, fixed empty search path and explicit revocation of PUBLIC execute. The functions use a common transaction-scoped quota lock and bind learner reservations to the eligible live principal. [Function privileges and search path](https://supabase.com/docs/guides/database/functions)
- Supabase anonymous sign-in supplies a separate hosted demo identity. Anonymous claims and profile mode must agree. Demo-profile subjects remain ineligible for live access even after an Auth identity link. Sign out and select a different identity to change mode. Use synthetic response examples, CAPTCHA, profile and per-identity storage limits. Demo continuity requires the same saved Auth session. Explicit reset deletes the demo history. Operator cleanup may delete demo Auth identities after 30 days of inactivity with cascades, subject to review. [Anonymous identity and cleanup](https://supabase.com/docs/guides/auth/auth-anonymous)
- Disconnected mode uses a server-generated high-entropy local session cookie, private loopback storage and the same scoped transaction interface. Use one writable file outside static assets with serialized write transactions, a single-process lock and atomic same-directory replacement. Keep the last committed file on failure and return a retryable error. Validate version, file access and the local bind at startup. Use fixed fixture times and a controlled clock in scripted tests. Tabs sharing a cookie intentionally share a profile. A fresh browser context receives a fresh synthetic profile. Reject live routes and configuration in the disconnected process.

## Transactions, retries and deletion

1. **Start and save.** Start a session using the unique create key and digest. For other writes lock profile then session, compare history epoch and expected session revision, claim the operation key and reserve the pending transition. Recheck scope and epoch before returning an identical replay, including when the original expected revision is now old. A reused key with a changed request conflicts. Roll back on failed validation or database errors.
2. **Assess.** In the claim transaction validate the active issued question, snapshot assistance and create the unique pending attempt. Identical concurrent submissions see pending or the final attempt. Changed bodies for that question conflict even with a different key. Block incompatible help or navigation changes while grading. Call AI outside SQL. Finalize only if the lease token still owns the attempt and the epoch matches. Write verdicts, evidence, status inputs and recommendation references in one scoped transaction. An expired lease can be resumed with a rotated token and applicable call reservations. Late work cannot finalize using an old token. A terminal invalid/refused evaluation records an uncertain result without a mastery signal.
3. **Invalidate.** Bump `evidence_revision` under the profile lock on assessment finalization or challenge. Stored decisions carry that revision and a freshness boundary. Recompute stale recommendations before display, respecting the saved offer budget. Dispute excludes the challenged evidence from assertions and preserves its underlying response for inspection. The UI reloads the current state after a replay rather than displaying outdated decision data.
4. **Delete learning history.** The confirmed request binds the current `history_epoch` using `If-Match`. Lock the profile, check the token, increment epoch and revision and cascade-delete all owned learning state in one transaction. Clear local drafts and require a new session. An old identifier, retry or in-flight result cannot reintroduce history. Same-token retry returns success if the epoch is exactly the next value and never deletes newer activity. Keep identity, consent, preferences and time-limited cost counters without content. Administrative identity deletion cascades the profile and anonymizes referenced usage. Disclose provider abuse-monitoring and infrastructure backup retention. Verify any restore procedure reapplies erasure before opening restored data to learners. [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)
5. **Migrate and seed.** Use ordered SQL migrations for schema, grants, RLS and seed data. Validate a reviewed manifest of graph, objectives and exercises before generating relational seed rows. Test digest and IDs against the shared offline bundle. Insert new catalog versions alongside old versions. Verify ownership, constraints, query indexes and grants in a test deployment. Apply forward-compatible database changes before their app revisions and verify app rollback against that schema.

## Threat model and required checks

| Risk | Mandatory control and verification to run |
| --- | --- |
| Authentication bypass | Verify cookie signature/claims on each endpoint and page query, plus live allowlist and mode. Test missing, forged and expired cookies, wrong issuer, unacknowledged profile and direct API requests. |
| Broken object authorization and client learner IDs | Reject unknown keys including owner ID. Derive identity server-side and use scoped queries, RLS and composite foreign keys. Give the same 404 for absent and other-owner objects. Test two profiles across reads, writes, history, graph, retries and evidence links. |
| Privileged credentials and pool context bleed | Use server-only minimum grants. Test unbound, mixed-user and reused pooled clients after commit or rollback, same-owner inserts, cross-owner writes and denied public Data API access. |
| CSRF and cookie/cache leaks | Use secure SameSite hosted cookies, check same-origin on mutations and require JSON, apply strict OAuth redirects and disable private caching. Test cross-origin writes, unsafe return paths and two-learner cache isolation. |
| API key or answer key exposure | Load credentials and rubrics server-side. Project public question fields only. Inspect bundles, payloads, prefetch, errors, pre-submission explanations and hints. Mark help and return the issued solution only to the owner in feedback after submission. Design examples are public synthetic fixtures. |
| Prompt injection, adversarial text and unsafe rendering | Treat learner input as bounded data, restrict tools and validate numerics, rubrics and refs in application code. Render escaped text or restricted blocks. Test instruction-like text, markup, oversized input, refusal and schema-valid contradictions. |
| Usage abuse and duplicates | Eligibility, rate limits, atomic usage reservations, deadlines, operation keys and reviewed recovery. Test simultaneous tab actions, duplicate submissions, exhausted quota, timeouts and lease rollover without duplicate grades or unbudgeted calls. |
| Personal information in logs and artifacts | Omit request bodies, query strings, cookies, user IDs and AI text. Public seeds, benchmark fixtures and screenshots use synthetic learners. Onboarding explains what is processed and warns against personal information. Inspect failure logs and proposed public artifacts. |
| Demo identity mixing | Public demo and local contexts cannot access live rows or paid routes. Test mode switching, independent synthetic visitors, attempted account link and the full disconnected loop. |
| History deletion and stale inference | Test confirmation, owner scope, token replay, absent history/decisions, cancellation fencing, a new recommendation and a disputed inference followed by fresh reassessment. |
