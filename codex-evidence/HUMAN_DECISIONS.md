# Human decisions

## INIT-001 — 2026-11-29

- The human operator directed a documentation-only initialization and retained responsibility for product decisions, architecture approvals, code reviews and submission.
- The human operator supplied GPT-6.2 Sol with Medium reasoning effort as the selection for INIT-001. [Model usage](MODEL_USAGE.md)
- The human operator instructed the use of provisional stage terminology until workshop confirmation and called for architecture evaluation during Design. [Competition requirements](../docs/COMPETITION_RULES.md) · [Product context](../docs/PRODUCT_CONTEXT.md)
- On 2026-11-29, the human operator explicitly approved INIT-001 in the chat follow-up to the UND-001 preflight. Approval covered the repository documentation structure, `AGENTS.md`, the Codex Evidence Pack structure, the evidence recording templates and the initial product context as a hypothesis. At that checkpoint, the proposed stack, final MVP scope, target audience and official lifecycle stage names were still open. The operator authorized a local initialization commit if needed and directed that nothing be pushed automatically. [Initialization task record](stages/00-initialization/INIT-001.md)

## UND-001 — 2026-11-29

- The human operator authorized the start of Understand and directed Codex to begin the discovery interview. Product requirements were deferred until discovery answers arrived. The Plan stage requires separate direction.
- In the second interview reply, the operator agreed to compare LearnGraph with a conversational tutor that asks targeted follow-up questions. They asked for evidence that prerequisite relationships and saved learning evidence add functional value. [Second-batch response](stages/01-understand/UND-001.md#second-batch--human-responses)
- In the third interview reply, the operator proposed software engineers, computer science students and other technical learners as the first audience, with consistent hashing as the leading example. They proposed testing a later distributed caching session and comparing guided conversation, saved concept-level evidence and saved evidence with prerequisite relationships. They asked to test whether the graph adds functional value beyond saved evidence. Audience, demo scope and requirements were still under review. [Third-batch response](stages/01-understand/UND-001.md#third-batch--human-responses)
- In the fourth interview reply, the operator specified two separately started sessions using persisted learner state, an inspectable graph, a live OpenAI mode and a labelled deterministic synthetic mode. They selected the two-condition comparison with an evidence-aware baseline, prioritized recommendation relevance and required the rubric to be defined before comparison. They offered to review a lightweight walkthrough. Additional pilot participants are unconfirmed. The operator requested six Understand deliverables for review, with approval still pending. [Fourth-batch response](stages/01-understand/UND-001.md#fourth-batch--human-responses)

### Final audit request — 2026-11-29

The operator explicitly approved these directions in the UND-001 final requirements audit request.

- Technical learners as the initial competition audience.
- An adult-only initial pilot, aged 18 or older.
- Consistent hashing and distributed caching as the representative two-session demonstration.
- Persistent concept-level learning evidence.
- Inspectable prerequisite relationships.
- Transparent and evidence-based learning recommendations.
- Learner control over diagnostic interruptions.
- Three comparative runs per scenario for the initial engineering evaluation, with no claim of statistical significance.
- A fair comparison with an evidence-aware tutor without explicit prerequisite relationships.
- A clearly labelled deterministic demo mode alongside live AI functionality.

At the audit checkpoint, scoring thresholds and final UND-001 approval were still pending. [Final requirements audit](stages/01-understand/UND-001.md#final-requirements-audit)

### Final human approval — 2026-11-29

In the UND-001 final approval message, the operator approved the Understand deliverables, revised requirements, MVP scope and evaluation protocol. The approved MVP serves adult technical learners with minimal onboarding, free-text goals bounded to consistent hashing and distributed caching, one reviewed concept map, a focused exercise set, interactive AI teaching, optional diagnostics, separate evaluation of answers and reasoning, possible misconception and prerequisite gap identification, targeted remediation and reassessment, persistent evidence, cross-session recommendations, inspectable prerequisite relationships, transparent explanations, live AI and a clearly labelled deterministic demo. The two-lesson boundary applies to the MVP. All 13 future capabilities stay on the roadmap.

- The primary engineering comparison uses six synthetic scenarios and three runs per scenario per approach, for 18 per approach and 36 primary A/B runs. The baseline is an evidence-aware tutor without explicit prerequisite relationships.
- The graph-enabled approach meets the comparative target if it gains at least 3 of 36 points in relevance or accuracy and traceability while matching or exceeding the baseline on the other dimension. It must also earn full relevance on all six critical runs, produce no more unnecessary checks than the baseline and zero in the sufficient-evidence and unrelated-gap cases, offer at most one unsolicited verification before continuation, and make zero references to nonexistent evidence.
- Functional acceptance is independent of comparative performance. The application must meet its functional requirements in either comparison outcome. Record and investigate missed targets using the actual results and the frozen evaluation protocol. Educational-effectiveness claims require separate evidence.
- The policy-matched comparison remains secondary and depends on feasibility and available time. The operator approved the local UND-001 completion commit. PLN-001 requires a separate instruction. [UND-001 approval and completion](stages/01-understand/UND-001.md#final-human-approval-and-completion)

## PLN-001 — 2026-11-29

- The operator supplied the PLN-001 brief in chat and directed planning based on the approved Understand scope. The brief selected GPT-6.2 Sol with Medium reasoning effort and requested evaluation of Vercel for frontend and backend during Design.
- In reply to the planning questions, the operator supplied a December 25 submission date in Asia/Kolkata, 10 focused hours per week and a $20 cap. In the revision request, they confirmed December 25, 2026 as provisional, kept 10 h/week as confirmed capacity and specified USD 20 combined for infrastructure and AI API. They requested eligible free tiers where appropriate. The workshop date, official cutoff, blackout dates and spending allocation remain open.
- The operator directed adaptive timeboxing, an early hosted nine-behavior slice and six checkpoints using actual effort. They preserved all seven requirements, 13 deferred capabilities and the primary 36-run comparison, and permitted deferring the optional external pilot and secondary comparison if capacity is insufficient. They requested 10 h/week, conditional 20 h/week and minimum buffered full-submission scenarios.
- The dates express targets. Any availability increase, P0 scope change or Design authorization still requires operator direction. [Plan record](stages/02-plan/PLN-001.md) · [Timeline](../docs/DELIVERY_TIMELINE.md)

### PLN-001 final human approval — 2026-11-29

- In the final Plan approval message, the operator explicitly approved the revised implementation plan, backlog, dependency structure, timeline, testing strategy, risk register, requirements traceability and definition of done.
- Confirmed availability remains 10 hours per week. Additional availability is conditional. December 25, 2026 in Asia/Kolkata and USD 20 combined for infrastructure and AI API remain provisional. The operator accepted that the complete MVP and submission exceed confirmed capacity and retained the full scope.
- The operator approved prioritizing the protected, hosted two-session slice and re-estimating at the checkpoints from actual effort. All seven functional requirements, 13 deferred capabilities and the 36-run primary comparison remain in scope as previously defined. The external usability pilot and secondary comparison may be deferred for capacity. Any departure from approved acceptance requires explicit review. Partial results must disclose unmet criteria.
- The operator authorized a local Plan completion commit with the message `docs: complete LearnGraph implementation planning`. They directed that DES-001 and application implementation await a later instruction and that nothing be pushed automatically. [Plan completion record](stages/02-plan/PLN-001.md#final-human-approval-and-completion)

## DES-001 — 2026-11-29

- The operator supplied the DES-001 brief and authorized a Design proposal from the approved Understand and Plan baseline. They supplied GPT-6.2 Sol with High reasoning effort as task metadata and confirmed the existing product, delivery and evaluation constraints. [Design task record](stages/03-design/DES-001.md)

### DES-001 final human approval — 2026-11-29

- In the DES-001 final approval message, the operator approved a single TypeScript Next.js modular monolith with integrated frontend and backend, Supabase Auth and PostgreSQL, explicit relational prerequisites, deterministic recommendations, live OpenAI teaching and structured assessment, a clearly labelled deterministic offline demo and minimal managed infrastructure.
- The operator approved separate answer and reasoning judgments, durable validated evidence, evidence-derived concept status, multiple qualifying observations for mastery, and distinct treatment of ambiguity and possible misconceptions. Recommendations target relevant gaps, offer at most one unsolicited verification before continuation, allow skips, cite actual stored evidence and remain under deterministic application control. Evidence correction and deletion remain required. AI output cannot directly modify learning state.
- The provisional budget is USD 20. The initial OpenAI API allocation is USD 5, hosting and database/Auth target USD 0 subject to eligibility and quotas, and USD 15 remains contingency. The operator requires explicit approval before purchasing services or increasing spending. Build must implement application usage limits, bounded retries, token limits and concurrency-safe budget checks. Estimate the approved 36-run benchmark cost before execution and label synthetic responses accurately.
- Vercel remains preferred conditional on eligibility, runtime suitability and cost. Prize-bearing competition participation alone does not establish Hobby eligibility. Actual account eligibility, site configuration and rates remain to be verified before provider-dependent work.
- The operator required verified identity, data-access isolation, database authorization and RLS tests where applicable, server-only privileged credentials, hidden answer keys until assessment submission, duplicate-proof evidence persistence, invalidation after evidence correction or deletion and runtime validation of structured AI output. Failed or malformed inference supplies no signal of misunderstanding.
- The operator retained all seven functional requirements, the 13 deferred groups and the primary comparative evaluation. The hosted consistent hashing and distributed caching journey remains the first delivery priority. The accepted development-capacity risk stands and scope changes require direction.
- The operator authorized the local commit `docs: complete LearnGraph architecture and system design`. Build authorization remains `PENDING_HUMAN_INPUT`. [Design completion record](stages/03-design/DES-001.md#final-human-approval-and-completion)

## BLD-001 — 2026-11-29

- The operator confirmed the approved Understand, Plan and Design commits and authorized BLD-001 application implementation, local initialization and project dependency installation. They retained the USD 20 provisional budget including the USD 5 OpenAI allocation and withheld authorization for provisioning, spending, paid inference and Vercel deployment.
- The operator requested the implementation and evidence for human review. Completion, approval, commit, push and BLD-002 remain pending further direction. [Build authorization and task record](stages/04-build/BLD-001.md#original-prompt)
- The operator reported provisioning the Sydney Supabase Free project and authorized secure connectivity checks and the two approved BLD-001 migrations for that target. They retained the human review checkpoint. [Managed verification](stages/04-build/BLD-001.md#managed-supabase-verification--2026-11-29)
- The operator authorized enabling the restricted login with the newly supplied local credential and retained the administrator password. [Restricted runtime verification](stages/04-build/BLD-001.md#restricted-runtime-login-follow-up)
- The operator reported reaching **Access pending** after GitHub sign-in and authorized adding their authenticated Supabase subject to the ignored local allowlist. [Identity and managed session isolation](stages/04-build/BLD-001.md#managed-github-identity-and-session-isolation)

### BLD-001 final human approval — 2026-11-29

- The operator approved BLD-001 after personally verifying GitHub authentication, approved learner access, the first Consistent hashing lesson and the reviewed hint.
- The operator accepted managed database isolation across separate learner contexts and requires a browser isolation test with two separate real GitHub accounts before public release. That browser test remains outstanding.
- The operator authorized one local commit with the message `feat: add private learner entry and first consistent hashing lesson`. A push and BLD-002 require separate authorization. [Final task record](stages/04-build/BLD-001.md#final-human-approval-and-completion)

## BLD-002 — 2026-11-29

- The operator authorized BLD-002 implementation and local validation within the approved Build scope. Managed migration application, the BLD-002 commit, a push and the next task require separate authorization. [Operator brief](stages/04-build/BLD-002.md#original-prompt)
- The operator later authorized applying only migrations `003` and `004` to the dedicated LearnGraph Supabase project after safety checks. They authorized restricted runtime verification and requested a walkthrough using their existing GitHub sign-in. Review of BLD-002, a commit, push and the next task remain separate decisions. [Managed verification](stages/04-build/BLD-002.md#managed-supabase-integration-and-verification)

### BLD-002 final human approval — 2026-11-29

- The operator approved BLD-002 based on the implementation, local validation, managed Supabase verification and completed learning walkthrough. They personally reported submitting `10` without reasoning or a hint, seeing a correct result and uncertain reasoning, and ending the session. They also reported that they could not return to the already-issued Wraparound verification through the available browser navigation.
- The operator asked to preserve the resume-link report, investigation, fix and regression as human feedback evidence. They also confirmed the usage-limit interruption and asked that finalization keep managed verification separate from observed browser behavior. Real two-account GitHub browser isolation and live token refresh remain mandatory before public release. [Final task record](stages/04-build/BLD-002.md#final-human-approval-and-completion)
- The operator authorized one local commit with the subject `feat: persist learning evidence and enable cross-session prerequisite recommendations`. A push requires separate authorization. The operator proposed UX-001, **Ocean of Knowledge Experience**, and reserved separate design and implementation approvals for that task.

## UX-001A design authorization — 2026-11-29

- The operator confirmed BLD-001 and BLD-002 were approved and committed, and explicitly authorized the design phase of UX-001. The brief set the Ocean of Knowledge direction, the approved functional boundaries and the competition capacity review. The operator selected GPT-6.2 Sol with High reasoning effort. [Original brief](stages/03-design/UX-001A.md#original-prompt)
- This was the authorization to draft the design. [Design record](stages/03-design/UX-001A.md)

### UX-001A final human approval and capacity revision — 2026-11-29

- The operator approved Ocean of Knowledge, including Neri, the sailing boat, knowledge islands, glowing crystals, bright colours and a quieter classroom. They confirmed **20 focused h/week**, up from 10, and retained December 25 as provisional. [Approved design](../docs/OCEAN_OF_KNOWLEDGE_UX_DESIGN.md)
- The operator prioritized the protected hosted preview, then a visual refresh subject to dependency and capacity review. They set an initial **8 h maximum** with a **4 h fallback** and will provide original AI-generated illustrations separately. The full UX-001B–F design stays available for future enhancement. All approved functional requirements, the full primary comparison and both mandatory release gates remain in scope. [Revised timeline](../docs/DELIVERY_TIMELINE.md#active-execution-forecast--november-29-2026)
- The operator authorized only the local documentation commit `docs: approve Ocean of Knowledge design and revise execution capacity`. Starting implementation or deployment, purchasing services, paid AI calls and pushing require separate authorization. [Final task record](stages/03-design/UX-001A.md#human-review-status)

## UX-001B final human approval — 2026-11-30

- The operator's UX-001B finalization instruction approved all six screen directions, shared design system and accessibility, artwork and optimization, and the distinct explorers. Text-first graph access is the foundation for the interactive visual graph, which stays in the approved design.
- The operator approved **4 h** for the first visual refresh after a passing protected preview: 45 min for the dashboard hero, 2 h 15 min for shared theme, navigation, dashboard and continuation, and 1 h for responsive and regression checks. Neri remains preferred, with an accepted temporary static gradient fallback. An expansion requires a reforecast and explicit approval. The timeline, contingency and mandatory P0 obligations stay in effect.
- The operator directed integration with the relevant Build tasks where practical and retained full-screen login as capacity allows. Google OAuth is an approved product requirement with separate authentication design and implementation approval deferred. Preserve the existing learner restrictions and identity-linking behavior, and surface only working sign-in and demo options.
- The operator confirmed DEP-001 preparation is complete and its live hosted preview is pending. Eligibility, deployment authorization, hosted smoke, real-account isolation and token refresh remain open. They authorized the UX-001B local documentation commit and reserved the next task for further direction. [Final task record](stages/03-design/UX-001B.md#final-human-approval-and-finalization)

For later decisions, record the date, task ID, decision or feedback, source, supporting context and any follow-up. Use the [human review template](templates/HUMAN_REVIEW.md) for task reviews.
