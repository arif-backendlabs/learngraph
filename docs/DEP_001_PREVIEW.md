# DEP-001 protected Vercel Preview

This procedure is prepared for the early protected checkpoint. Wait for Hobby eligibility confirmation and separate authorization for project creation, Git changes and deployment. The public release has its own approval and test gates.

## Verify the Supabase target before deployment

1. In the existing, operator-approved Supabase project, compare the dashboard project reference with the Auth URL and the tenant suffix in the planned `learngraph_app.<project-ref>` Transaction pooler username. Confirm the hostname and port `6543` against that project's **Connect → Transaction pooler** entry. A pooler hostname can be shared by several tenants. Stop if the project reference, target, or connection details disagree. Record only the result and reviewed Git revision in public evidence.
2. From the approved source checkout, run the following PowerShell command using Node 24. It derives the expected ledger with the same UTF-8, CRLF-to-LF and SHA-256 rules as the migration runner.

   ```powershell
   @'
   import { createHash } from 'node:crypto';
   import { readFileSync, readdirSync } from 'node:fs';
   const dir = 'db/migrations';
   for (const name of readdirSync(dir).filter(name => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()) {
     const sql = readFileSync(`${dir}/${name}`, 'utf8').replaceAll('\r\n', '\n');
     console.log(name, createHash('sha256').update(sql).digest('hex'));
   }
   '@ | node --input-type=module -
   ```

   The reviewed checkpoint produces these four rows.

   ```text
   001_entry.sql 10dd87872ac46bfcf6ef04668f852cfd50cdd1c8bd034e295ebaa72035fd795f
   002_catalog_v1.sql d3b62ba9013680807b053df2becd2d81c777b539ff38524d2419baf9b8951a51
   003_learning_evidence.sql 9d3814d62f2879aea5d843c1446c72b35920f930c7ab9d34d222eeb0366c55b8
   004_caching_preview.sql f2c0f86f3c3ab4c377102144c4b3d611d6593a07556cf8d9a2894fdcb23e30f1
   ```

3. Run the following `SELECT` statements in the selected project's **SQL Editor**, or as a group inside `BEGIN READ ONLY` and `ROLLBACK` using an existing authorized, verified TLS connection. For the TLS alternative, independently match the audit connection's pooler tenant suffix or project-specific direct endpoint to the selected dashboard project reference. Stop if the audit target cannot be established. Use a connection that can read the ledger and keep its credentials out of Vercel. Compare the outputs before uploading any runtime credentials. A mismatch requires review before any migration or correction is authorized.

   ```sql
   SELECT name, digest FROM learngraph_migration.applied ORDER BY name;

   SELECT version, source_digest
   FROM learngraph.catalog WHERE version = 'catalog-v2';

   SELECT objective_slug, title, summary
   FROM learngraph.objective WHERE catalog_version = 'catalog-v2' ORDER BY objective_slug;

   SELECT concept_slug, label, description
   FROM learngraph.concept WHERE catalog_version = 'catalog-v2' ORDER BY concept_slug;

   SELECT objective_slug, step_no, concept_slug, lesson
   FROM learngraph.objective_step WHERE catalog_version = 'catalog-v2' ORDER BY objective_slug, step_no;

   SELECT dependent_slug, prerequisite_slug, kind, rationale
   FROM learngraph.concept_edge WHERE catalog_version = 'catalog-v2'
   ORDER BY dependent_slug, prerequisite_slug, kind;
   ```

   - The ledger has exactly the four reviewed filenames and digests above. A missing ledger, query error, extra row, or checksum mismatch stops configuration.
   - `catalog-v2` has source digest `88afb4a7564b33dc2c27788611c4be256ba3a85a4c1dabd8d43356f97d4a1770`. The two objectives each have step `1`. `consistent-hashing` is **Consistent hashing**, concept `hash`, lesson **Place a key on the ring**. `distributed-caching` is **Distributed caching**, concept `cache-change`, lesson **Route keys after a cache node joins**.
   - Compare the two objective rows, six concept rows, two step rows and five prerequisite edge rows against the `catalog-v2` inserts in the reviewed migration. Match summaries, labels, descriptions, rationales and the complete lesson JSON as values. JSON object key ordering is immaterial. This row comparison detects drift even when the stored digest matches. [Reviewed catalog inserts](../db/migrations/004_caching_preview.sql)
   - The five `required` edges point from dependent to prerequisite. They are `cache-change → cache-assignment`, `cache-assignment → ownership`, `ownership → traversal`, `traversal → wraparound`, and `wraparound → hash`. The caching recommendation path ends at `wraparound`. Stop on any missing, extra or changed catalog row, lesson step, or edge. Preserve the historical `catalog-v1` and all existing learner data.

4. Privately select a designated, operator-approved adult GitHub smoke learner whose Supabase Auth subject is approved for `LIVE_ALLOWED_SUBJECTS`. Confirm the subject in the selected project's **Authentication → Users**. Use a fresh learner with no profile, sessions, prior evidence or issued caching verification. For the baseline and both later persistence counts, use the selected project's **SQL Editor** or independently verify the audit connection against that same project reference as in step 3. Each count query reports the effective role's forced-RLS visibility in the same statement. Require `can_audit_forced_rls = true` and stop if the target or visibility cannot be established. Keep RLS and grants intact. Replace the placeholder privately. Stop on nonzero baseline counts, an unavailable approved fixture, or an unexpected Auth identity. Preserve real learner history and retain the smoke records for review.

   ```sql
   WITH fixture AS (SELECT '<fixture-subject>'::uuid AS owner_id)
   SELECT
     (SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname = current_user) AS can_audit_forced_rls,
     (SELECT count(*) FROM learngraph.learner_profile JOIN fixture USING (owner_id)) AS profiles,
     (SELECT count(*) FROM learngraph.learning_session JOIN fixture USING (owner_id)) AS sessions,
     (SELECT count(*) FROM learngraph.evidence JOIN fixture USING (owner_id)) AS evidence,
     (SELECT count(*) FROM learngraph.issued_question JOIN fixture USING (owner_id)) AS issued_questions;
   ```

## Configure protection before the first build

1. Create an empty Vercel project with `vercel.cmd project create learngraph --scope learn-graph` after project creation is authorized. Open **LearnGraph → learngraph → Security → Deployment Protection**. Enable **Vercel Authentication → All Deployments** and verify the saved project setting and the inherited team default. Review access grants, exceptions, shareable links and automation bypass secrets. Use approved accounts and leave bypasses disabled. [Vercel protection scopes and settings](https://vercel.com/docs/deployment-protection#all-deployments)
2. In **Settings → Build and Deployment**, set the Next.js preset, root `./`, Node.js `24.x`, install `npm ci`, build `npm run build`, and the default output directory. Keep Fluid Compute enabled in one region near Supabase. In **Environments → Production → Branch Tracking**, retain `main` and disable automatic production domain assignment. Keep Production runtime variables empty.
3. Enable **Automatically Expose System Environment Variables**. Set **Ignored Build Step → Custom** to the command below. After Git and deployment authorization, connect the repository and build the approved `dep-001-preview` branch with the runtime variables still empty. [Vercel Ignored Build Step](https://vercel.com/kb/guide/how-do-i-use-the-ignored-build-step-field-on-vercel)

   ```sh
   if [ "$VERCEL_ENV" = "preview" ] && [ "$VERCEL_GIT_COMMIT_REF" = "dep-001-preview" ]; then
     exit 1
   fi
   exit 0
   ```

4. Confirm the deployment is labelled **Preview**. In a signed-out browser, check `/`, `/learn`, and `/api/v1/bootstrap` on the stable branch URL and generated deployment URL. Check any production alias as well. Any alias that serves the deployment must require Vercel authentication. Verify an approved Vercel account can open the Preview landing page. Stop before adding credentials if a route is public, the protection scope differs, or the deployment is labelled Production.

## Configure the verified Preview

Proceed after the database preflight and credential-free Preview protection checks pass. Set all six variables in **Settings → Environment Variables** for **Preview → `dep-001-preview`**.

- `APP_ORIGIN` uses the exact protected HTTPS branch origin without a path or trailing slash.
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` come from the existing Supabase project’s **Connect** dialog.
- `LIVE_ALLOWED_SUBJECTS` contains the existing operator-approved Supabase Auth user UUIDs. Store it as sensitive.
- `DATABASE_URL` uses the existing restricted `learngraph_app.<project-ref>` credential, the exact shared Transaction pooler hostname, port `6543`, and `sslmode=verify-full` as the sole URI parameter. Store it as sensitive. Keep administrator credentials separate.
- `DATABASE_CA_PEM` contains the raw multiline CA from **Supabase → Database Settings → SSL Configuration**. The hosted URI has no certificate file path. [Supabase TLS](https://supabase.com/docs/guides/platform/ssl-enforcement)

In the existing Supabase project, add the exact `<APP_ORIGIN>/auth/callback` under **Authentication → URL Configuration → Redirect URLs**. The GitHub OAuth app continues to point to Supabase’s `/auth/v1/callback`. Redeploy only the authorized branch. [Supabase redirect configuration](https://supabase.com/docs/guides/auth/redirect-urls)

## Run the live protected learner smoke

The project and catalog checks can run before deployment. The outer Vercel gate can be tested on the credential-free deployment. The learner, persistence and recommendation checks below require the protected deployment with its authorized runtime configuration.

1. Repeat the signed-out protection checks on the stable Preview, generated deployment URL and any assigned production alias. Sign in only to Vercel. Assert `/api/v1/bootstrap` returns `401` with `Cache-Control: private, no-store`. Sign in to LearnGraph with the approved GitHub fixture and assert bootstrap returns `200` with the same private cache policy and `profile: null`. Before creating a profile or session, privately match the signed-in subject to the preflight subject. In the browser's local DevTools cookie view, inspect the current Preview session cookie `learngraph-auth`, or join its numbered chunks in order. Using an offline decoder, strip the `base64-` prefix and base64url-decode the session JSON, then decode the middle segment of its `access_token` locally. Compare `sub` to the preflight subject and `iss` to the selected `<SUPABASE_URL>/auth/v1`. The authenticated bootstrap exercises the app's signed-token verification. Never put the cookie, token, decoded claims or subject into a web decoder, chat, or evidence. Stop before writing if the private comparison cannot be made or any value differs. Then complete adult acknowledgement on the private profile setup screen.
2. Start **Consistent hashing**, record its session ID privately, and confirm **Place a key on the ring**. Choose **Try the assessment**. Submit `10` with empty reasoning and without taking an assessment hint. Expect a correct result, ambiguous reasoning and one wraparound evidence ID. Keep the issued question ID, original revision, original `If-Match`, idempotency key and returned attempt/evidence IDs private.
3. Replay the same `POST /api/v1/sessions/<id>/assessments` on the exact Preview origin in the authenticated browser. Keep the original body (`revision`, `questionId`, `result`, `reasoning`), `If-Match`, `Idempotency-Key`, and `Content-Type: application/json` unchanged. The first response must be `201` and the replay `200`, with the same `attemptId` and one identical `evidenceIds` entry. Use browser developer tools to capture and replay the single fixture request locally. Keep request headers, body, cookies and any browser exports out of the evidence record.
4. Verify persistence with the count-only query below in the selected project's SQL Editor or using an audit connection independently verified against that project reference. Confirm `can_audit_forced_rls = true`, `attempts = 1`, `evidence_rows = 1`, and `matching_wraparound = 1`. Then choose **End session**, verify `session.lifecycle` is `closed` in the source session API, and sign out of LearnGraph. With Vercel authentication still present, bootstrap and the source session API must return `401`. Sign back in with the same learner, reopen the source session, and verify the closed session and the same attempt and evidence IDs. Repeat the count query on the independently verified target with the same expected results. Stop if the target, visibility, count, or identity differs.

   ```sql
   SELECT (SELECT rolsuper OR rolbypassrls FROM pg_roles WHERE rolname = current_user) AS can_audit_forced_rls,
          count(DISTINCT a.attempt_id) AS attempts,
          count(e.evidence_id) AS evidence_rows,
          count(e.evidence_id) FILTER (
            WHERE e.evidence_id = '<saved-evidence-id>'::uuid
              AND e.concept_slug = 'wraparound'
          ) AS matching_wraparound
   FROM learngraph.attempt AS a
   LEFT JOIN learngraph.evidence AS e USING (owner_id, attempt_id, catalog_version)
   WHERE a.owner_id = '<fixture-subject>'::uuid
     AND a.session_id = '<source-session-id>'::uuid
     AND a.question_id = '<source-question-id>'::uuid;
   ```

5. Start **Distributed caching** and verify its session ID differs from the closed source session. Expect **Check wraparound before caching**, `reasonCode = relevant-insufficient`, and the original evidence ID in the recommendation. Verify `conceptPath` is `cache-change → cache-assignment → ownership → traversal → wraparound`. Open **View saved assessment** and verify the saved result, empty explanation, verdict and timestamp. **Open source session** must target the original session. The recommendation citation must resolve to the saved evidence ID, source session and question for this learner.
6. Choose **Continue to caching** on the optional offer. Assert **Route keys after a cache node joins** appears. Reload and verify the skip remains in effect and no wraparound verification was issued for the skipped session. End that caching session. Start a fresh caching session with the same still-eligible fixture, choose **Try the wraparound check**, and record the issued question ID privately. Leave with **All objectives** while the question is unanswered. Open **Resume wraparound verification**, assert it returns to the same session and the same unanswered question, and verify the resume link disappears after completion or closure. If the fixture is already ineligible or cannot show the expected offer, record the resume branch as unverified and stop that branch for review.

Record sanitized pass, fail or blocked results per assertion in DEP-001. Stop on unexpected access, `503`, TLS, ownership, replay, persistence, or citation failures. Keep raw response bodies, learner identifiers and credentials private.

## Monitor connections during the smoke test

Each loaded pool allows three clients with a four-second acquisition timeout and a ten-second idle timeout. Vercel can suspend idle instances before the timer runs, so client sockets may linger across instances even with Transaction pooling. The smoke test uses one learner and ordinary sequential requests. [Vercel pool lifecycle](https://vercel.com/kb/guide/connection-pooling-with-functions)

1. Before sign-in, record the time and baseline **Database Connections** in Supabase **Observability → Reports → Database**. Include the `learngraph_app` count if visible. Record the **Shared Pooler (Supavisor) Client Connections** count if the account exposes that chart. Mark it unavailable otherwise.
2. During the learner flow and after about five minutes with no further requests, check the same reports. Note any API `503` responses and check the Vercel Preview runtime logs for connection timeout errors, `outcome: unavailable` entries, or `idle_database_connection` events. Record the chart’s sample time. Coarse dashboard data can lag the run and cannot establish that client sockets have closed.
3. Record only aggregate counts, elapsed time, and sanitized outcomes in DEP-001. Pause additional smoke attempts if repeated timeouts or 503s occur, or if sampled usage keeps rising without new requests or approaches the configured limit. Review pool headroom and log timing before retrying. [Supabase connection reports](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits#monitor-connection-usage)

## Open P3 findings and release gates

- **Assessment-input timeout.** The intermittent Chrome timeout remains open and its cause is unconfirmed. If the assessment input stalls during a smoke, record the stage, elapsed time and sanitized request status or trace. Check whether the assessment action was sent and whether the service answered. Stop repeated submissions and escalate if the timeout recurs or blocks any acceptance assertion. A rerun must be recorded alongside the earlier failure.
- **Hosted database pool capacity.** Capacity remains unmeasured on Vercel. Apply the baseline, in-run and post-idle checks above. Escalate repeated acquisition failures, sustained unexpected connection growth, or near-limit counts before increasing traffic or changing pool settings.
- **Deployment and public release.** Hobby eligibility and explicit project, Git and deployment authorization remain required. Public release follows release review and requires the approved hosted smoke, both-mode checks, observed isolation across two separate real GitHub accounts, and observed token refresh beyond expiry. Record the final release decision separately. [Approved release gates](IMPLEMENTATION_BACKLOG.md#dep-001--deploy-and-smoke-test-both-modes)
