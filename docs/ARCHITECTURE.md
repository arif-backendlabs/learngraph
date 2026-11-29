# LearnGraph architecture

DES-001 · Approved design · 2026-11-29. [Human approval](../codex-evidence/HUMAN_DECISIONS.md#des-001-final-human-approval--2026-11-29)

Build one Next.js application in strict TypeScript. Use App Router, Node.js Route Handlers, Tailwind CSS with a few shadcn/ui components, Supabase Auth and PostgreSQL, parameterized SQL through node-postgres, React Flow with a synchronized text view, Zod, the OpenAI Responses API, Vitest, Playwright and GitHub Actions. Prefer Vercel Hobby for the protected hosted slice if eligibility is confirmed. The disconnected release runs the same application and learning policies on a local Node server with synthetic data and a deterministic teaching adapter.

The thin slice is a protected hosted journey for one private learner. It opens consistent hashing, teaches one numerical example, saves an assessment result and reasoning, closes the session, starts distributed caching in a separate session, retrieves earlier evidence, offers or bypasses a wraparound check based on that evidence, and shows the relevant path and reason. The project retains the two objective boundaries, FR-01 through FR-07, all 13 deferred capability groups and the 36-run primary comparison. Confirmed availability is 10 h/week, with a provisional December 25, 2026 cutoff in Asia/Kolkata and USD 20 combined budget. The approved plan estimates 20–32 h through the hosted slice including Design, and 71–116 h for P0 submission plus 9–14 h reserve. Use observed effort at the checkpoints to re-estimate. [Approved plan](IMPLEMENTATION_PLAN.md) · [Timeline](DELIVERY_TIMELINE.md) · [Acceptance](SUCCESS_CRITERIA.md)

## System context

```mermaid
flowchart LR
    Learner[Adult technical learner] -->|HTTPS| Hosted[Hosted LearnGraph]
    Judge[Competition reviewer] -->|HTTPS synthetic mode| Hosted
    Judge -->|Loopback offline| Local[Runnable LearnGraph demo]
    Hosted -->|OAuth sessions| Auth[Supabase Auth]
    Auth -->|Live sign-in| GitHub[GitHub OAuth]
    Hosted -->|TLS pooled SQL| DB[(Supabase PostgreSQL)]
    Hosted -->|Bounded live calls| AI[OpenAI Responses API]
    Local --> File[(Local synthetic state)]
    CI[GitHub Actions] -->|Build and deterministic checks| Repo[Versioned source and content]
    Repo --> Hosted
    Repo --> Local
```

## Components and dependency rules

```mermaid
flowchart TD
    UI[App Router pages and client controls] --> Web[Same-origin Route Handlers]
    UI --> Reads[Server page queries]
    Web --> Auth[Verified identity and mode]
    Reads --> Auth
    Web --> Use[Learning use cases]
    Reads --> Use
    Use --> Curriculum[Reviewed curriculum and graph]
    Use --> Policy[Pure evidence and recommendation policies]
    Use --> Ports[Repository and teaching interfaces]
    Ports --> Data[PostgreSQL or local synthetic store]
    Ports --> Teach[OpenAI or deterministic demo adapter]
    Web --> Events[Sanitized operational events]
    Teach --> Events
```

- **Frontend.** Server Components render authenticated page queries using the same scoped services as the API. Client components handle form drafts, keyboard graph selection, progress and retry states. They receive projected DTOs and perform no provider or database operations.
- **Lifecycle services.** Profile and goal matching bind identity and supported objectives. Session services own question issuance, help, transitions and the interruption budget. Assessment services evaluate result and reasoning, validate evidence and commit it. Read models derive status and graph overlays from owned evidence. Recommendation services store typed activity, reason, path and evidence references.
- **Policy and curriculum.** Pure TypeScript functions accept explicit data, preference, evaluation time and version. They handle graph traversal, evidence status, evaluation normalization and recommendations. They import neither Next.js nor transport, SDK or storage code. The fixed graph and reviewed exercise bank are versioned inputs.
- **Adapters.** The composition root selects PostgreSQL or local storage and the OpenAI or deterministic provider from validated configuration and trusted identity. Hosted anonymous users use PostgreSQL with synthetic mode. Route Handlers validate and authorize every operation. The graph UI visualizes the same relationships and decision reason the policy used.
- **Operations.** Use structured logs and a small database usage ledger. Include request ID, operation, mode, outcome, duration, deployment revision and sanitized usage. Correlate short-lived operator diagnostics by opaque request ID. Restrict dashboard access, suppress raw learner content and avoid analytics SDKs or persistent user identifiers in logs.

## Technology decisions

### Integrated Node application

- **Next.js versus Spring Boot with a separate frontend.** TypeScript shares runtime schemas and policy types across browser, server and offline app. One service means one preview, one cookie origin and one app configuration. Spring Boot matches the operator's Java experience and has mature testing and database tooling, but a split deployment introduces a second runtime, two delivery pipelines and additional session, CORS and monitoring work. A Spring MVC monolith would avoid a split while requiring a separate UI approach and JVM hosting setup. Reconsider Java if measured TypeScript work or operational constraints make the integrated stack slower. Keep API and policy boundaries portable.
- **Tailwind and shadcn/ui versus bespoke components or a large toolkit.** Use native forms, buttons, dialog and navigation with a small set of local styled primitives. This limits styling time and the dependency surface. Reuse a token set and verify tab order, focus and contrast in Playwright. Use the same interface in all modes.
- **React Flow versus bespoke rendering.** Fixed placement for a small read-only map and a standard library reduce interaction work and support keyboard selection. Build the HTML text view first so both views share selection and evidence content. A bespoke visual graph has a smaller dependency footprint but requires more accessibility work. [React Flow accessibility](https://reactflow.dev/learn/advanced-use/accessibility)

### Data, identity and learning logic

- **Supabase PostgreSQL versus SQLite, Firestore or self-managed PostgreSQL.** Managed PostgreSQL provides durable cross-release storage, transactions, ownership policies, relational constraints and repeatable deletion tests. SQLite is useful on a stable local machine but function filesystems do not supply shared durable state. Document storage makes evidence links, multi-record atomicity and relational integrity more application work. Self-managed PostgreSQL adds backups, patching and operations. The offline adapter uses a single-writer local store sized for synthetic scenarios only.
- **SQL prerequisite relations versus a graph database or application-only adjacency.** Use relational edge and objective tables seeded from reviewed data, then load the bounded adjacency in memory. Foreign keys, simple queries and pure traversal tests meet the two-lesson scope. Static adjacency alone would also work but makes DB version references harder to enforce. A graph database adds another service and authorization/deletion boundary. Keep stable concept IDs so future curricula can extend the map without changing learner records.
- **Supabase Data API, Drizzle and direct SQL.** The Data API makes simple JWT/RLS reads convenient. Multi-row transactions would require RPC, and a browser-accessible role or RPC must never be able to submit a trusted grade. Drizzle improves schema ergonomics for larger models but brings another migration/driver layer and does not establish RLS identity. Use one server-only node-postgres repository and small SQL migrations with explicit transaction-local claims, typed DTO validation and real PostgreSQL isolation tests. Keep SQL parameters bound. [Supabase connectivity](https://supabase.com/docs/guides/database/connecting-to-postgres) · [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Data API exposure](https://supabase.com/docs/guides/api/securing-your-api)
- **Supabase Auth versus custom authentication.** Use GitHub OAuth for live adult technical learners, with an operator allowlist for the protected preview and initial paid-access cohort. A first successful sign-in creates the Auth identity and then onboarding creates the private learner profile. Returning learners use the same provider account. Use separate anonymous sessions for the hosted synthetic entry with CAPTCHA and limits. Custom login would add credential storage, account recovery, abuse controls and more security testing. OAuth requires an external account but avoids a custom SMTP dependency. [GitHub sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-github) · [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- **Deterministic policy versus model control.** Use AI for lesson content, question suggestions and reasoning evaluations with typed output, plus deterministic checks for known numeric results. Use the policy for state transitions, evidence, graph traversal and next activities. An LLM-controlled engine would reduce some initial rule coding but increase repeatability, safety, traceability and cost work. The pure policy can evolve independently and has a credible evidence-aware AI baseline for comparison. [Learning policy](LEARNING_DESIGN.md) · [AI and comparative evaluation](AI_EVALUATION_DESIGN.md)

### Delivery and validation

- **Vercel versus Render or a self-operated host.** Vercel's Next.js deployment and protected previews have the least setup. Render can run the same standalone Node build alongside Supabase if Vercel Hobby is ineligible. Render's free service is subject to idle spin-down and ephemeral local files, so plan for slow wake-up and an app-level allowlist there. Confirm eligibility and account limits before choosing that fallback. A VPS adds recurring cost, patching and TLS operations. Vercel Pro's published USD 20 monthly base already uses the provisional allowance before taxes or API costs. If no eligible hosting fits, present the operator with the local runnable fallback and keep the hosted milestone open. [Vercel pricing](https://vercel.com/pricing) · [Render free services](https://render.com/docs/free)
- **Vitest, Playwright and GitHub Actions.** Use Vitest for pure policies and adapters, and a PostgreSQL integration job for grants, RLS, transaction races and retries. Use Playwright for session continuity, role isolation, keyboard flows and disconnected demo tests. Jest can cover the pure logic, but Vitest keeps the TypeScript setup small. Manual checks alone miss state and accessibility regressions. Use standard hosted runners, a locked dependency install and no live keys in ordinary CI. Keep live smoke opt-in from a trusted revision and subject to budget. [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

## Runtime and provider verification

Public documentation accessed November 29, 2026 in Asia/Kolkata. Listings establish published features and prices. Account eligibility, available free project slots, project regions, deployment settings, actual database limits and API access still require operator/account verification.

- **Vercel.** Hobby terms limit use to personal or non-commercial use. Confirm the competition entry and account qualify, including personal repository ownership and any relevant prize or sponsorship treatment. Standard Protection is available on all plans and excludes production domains. Enable Vercel Authentication on the preview and verify an unauthenticated request is blocked. App authorization still gates learner data and paid calls on every domain. Pin Node 24.x. Fluid Compute documents a Hobby maximum of 300 s, 4 CPU-hours, 360 GB-hours of provisioned memory and 1M invocations included. General limits list 45 min builds and 100 Hobby deployments per day. Configure 30 s for AI routes and apply shorter app timeouts. [Terms](https://vercel.com/legal/terms#4-hobby-plan) · [Deployment protection](https://vercel.com/docs/deployment-protection) · [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) · [Duration](https://vercel.com/docs/functions/configuring-functions/duration) · [Compute quotas](https://vercel.com/docs/functions/usage-and-pricing) · [Build limits](https://vercel.com/docs/limits)
- **Supabase.** Free lists two active projects, 500 MB database storage, 5 GB egress and 50,000 MAUs, with pausing after one week of inactivity. Reserve separate preview and production projects subject to actual availability and restore the intended free project before a review if it has paused. Use the TLS IPv4-capable shared transaction pooler for function traffic, with small connection pools, bounded acquisition and no named prepared statements. Use a separate migration connection. Confirm project-specific connection allowances and same-region network access in the protected smoke. [Pricing](https://supabase.com/pricing) · [Database connectivity](https://supabase.com/docs/guides/database/connecting-to-postgres)
- **Authentication.** Default Supabase SMTP is restricted to team addresses and the published default is two messages per hour. GitHub OAuth relies on approved redirect URLs and its own OAuth registration. Use separate preview and production callback configuration with strict relative return routes. Supabase anonymous signup documents a default 30 requests/hour/IP and recommends CAPTCHA. Profile mode is immutable and session switching never links a demo identity to a live profile. [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) · [GitHub OAuth](https://supabase.com/docs/guides/auth/social-sign-in/auth-github) · [Anonymous auth](https://supabase.com/docs/guides/auth/auth-anonymous)
- **Disconnected release.** Package Next standalone, static assets, seed bundle and instructions for a matching Node 24.x environment. Start on a loopback address with local persistent storage and no provider configuration. Self-host fonts and assets, and use an external-network-denied Playwright smoke across process restart. Static export cannot serve the dynamic mutation routes used by this design. [Next standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) · [Static export limits](https://nextjs.org/docs/app/guides/static-exports)

## Repository layout

Create directories when their first implemented use lands. Configure any ignored local state and build output during Build.

```text
src/app/                        pages, auth callbacks, api/v1 route handlers
src/components/                 shared UI, classroom, graph and text inspection
src/domain/curriculum/           content contracts and graph operations
src/domain/learning/             status, assessment normalization, decisions
src/server/learning/             profile, session, assessment and query use cases
src/server/auth/                 SSR identity, live access and mode binding
src/server/providers/            OpenAI and deterministic teaching adapters
src/server/db/                   scoped PostgreSQL and offline store adapters
src/server/ai/                   versioned prompts, Zod schemas and usage gates
content/v1/                     reviewed graph, worked examples, question bank
db/migrations/                  schema, privileges, RLS, reference data migrations
tests/unit/                     pure policies, ring arithmetic and validation
tests/integration/              real SQL, identity, isolation and transaction races
tests/e2e/                      live-smoke entry, deterministic and offline journeys
benchmarks/                     synthetic development and held-out fixtures, runner, rubric
next.config.ts, .github/workflows/  standalone packaging and trusted CI
docs/, codex-evidence/           design, approved baseline and actual lifecycle evidence
```

## Requirements and planned validation

Use the approved acceptance suite as the source for pass/fail. The checks below identify where each requirement enters the design and the most direct verification.

| Requirement | Design and verification |
| --- | --- |
| FR-01 · Profile, objectives and path | Verify OAuth return and a private profile, isolated synthetic entry, confirmed bounded free-text match, unsupported-goal recovery and a new session with a changed path. [Contracts and screens](API_UX_DESIGN.md) |
| FR-02 · Teaching and choice | Exercise direct and guided teaching, numeric examples, alternate teaching, check on request, hints and immediate opt-out. Assert a skip writes zero evidence. [Learning policy](LEARNING_DESIGN.md#recommendation-policy) |
| FR-03 · Diagnosis and reassessment | Verify two verdicts, wrong reasoning with a correct result, ambiguous input, excerpt support, help marking and a genuinely different question. [Evidence rules](LEARNING_DESIGN.md#evidence-and-status) |
| FR-04 · Durable evidence | Test both session commits, repeated and concurrent submissions, history inspection, single-correct-answer handling and status recomputation. [Transactions](DATA_SECURITY_DESIGN.md#transactions-retries-and-deletion) |
| FR-05 · Cross-session recommendation | Compare uncertain, sufficient, unrelated, stale, missing and conflicting evidence. Verify current path, ownership, stored references and the one-offer budget. [Recommendation engine](LEARNING_DESIGN.md#recommendation-policy) |
| FR-06 · Graph and history control | Exercise pointer and keyboard graph selection and text equivalent. Verify challenge, reassessment and deletion, including a concurrent late response. [Threat checks](DATA_SECURITY_DESIGN.md#threat-model-and-required-checks) · [Wireframes](API_UX_DESIGN.md#responsive-wireframes) |
| FR-07 · Live and deterministic modes | Verify actual explanations, question generation and evaluation on the approved live project. Validate separate synthetic state and run the packaged two-session journey after disabling all external runtime services. [Adapters and limits](AI_EVALUATION_DESIGN.md#teaching-provider-contract) |

The approved plan enumerates all 13 deferred capability groups. The proposed schema, API, screens and first hosted slice cover the MVP only. [Future capabilities](IMPLEMENTATION_PLAN.md#future-capabilities) · [Formal acceptance](SUCCESS_CRITERIA.md)

## Build handoff and remaining checks

1. Begin with BLD-001 after separate authorization. Verify Vercel Hobby eligibility, runtime suitability, cost and OAuth redirect configuration for hosted work. Prize-bearing competition participation alone does not establish eligibility. Use reviewed content for the BLD-001/002 and early DEP-001 slice and measure persistence, isolation and restart continuity. [First Build task](IMPLEMENTATION_BACKLOG.md#bld-001--private-identity-and-first-lesson-entry)
2. Implement the evidence rules, graph paths and one-offer learning policy against the worked examples. [Learning design](LEARNING_DESIGN.md)
3. Verify least-privilege data access, RLS, hosted and offline demo isolation, idempotent assessment retries, and evidence correction and deletion. [Data and security](DATA_SECURITY_DESIGN.md)
4. Validate the model snapshot and account entitlements, enforce the initial USD 5 aggregate API allocation and estimate the 36-run benchmark cost before execution. Require explicit operator approval for service purchases or increased spending. [AI and evaluation](AI_EVALUATION_DESIGN.md)
5. Verify the API and responsive screens against the approved two-session journey in BLD-003 through BLD-008. Keep hosted and disconnected acceptance results separate. [API and experience](API_UX_DESIGN.md) · [Implementation backlog](IMPLEMENTATION_BACKLOG.md)

Build requires separate explicit authorization.
