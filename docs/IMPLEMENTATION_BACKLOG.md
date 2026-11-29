# LearnGraph implementation backlog

PLN-001 · Human-approved backlog for future work. Estimates are focused solo hours for the stated scope, including task-level checks and evidence. Larger items can be split at their listed checkpoints while retaining the stable parent ID. Reasoning effort is suggested for future Codex sessions. Capture the actual choice separately when work begins.

## P0 · Required delivery

### DES-001 — Approve architecture and learning policy

- **Objective and scope.** Evaluate the decision backlog, review both lesson exercises and the prerequisite map, define evidence and learning policy, and resolve the viable live, disconnected and deployment paths. Compare Vercel frontend/backend, Java and hosted identity/storage options with dated provider evidence. Isolate checks into provider feasibility and learning-policy review.
- **Dependencies and estimate.** PLN-001 approval and Design authorization. 6–10 h.
- **Out of scope.** Product feature implementation, provider commitments beyond authorized checks and broader curriculum.
- **Acceptance and tests.** Operator approves architecture and policy. Record quota, spend and eligibility checks, validate known exercise answers and review missing, conflicting and sufficient evidence examples.
- **Deliverables and commit.** Architecture decisions, learning-policy examples, provider feasibility and cost evidence. Commit the approved Design packet.
- **Codex reasoning.** High for deployment tradeoffs, learning-state rules and irreversible provider choices.

### BLD-001 — Private identity and first lesson entry

- **Objective and scope.** Open or return to a private profile, choose consistent hashing and start a distinct session with one reviewed activity.
- **Dependencies and estimate.** DES-001. 5–8 h.
- **Out of scope.** Rich onboarding, free-text matching, other lessons and synthetic mode.
- **Acceptance and tests.** Profile entry reaches the first activity. A second identity cannot read the first learner's session. Test new and returning identities, invalid identity and direct requests across profiles.
- **Deliverables and commit.** Identity boundary and first route with tests. Commit the runnable lesson entry.
- **Codex reasoning.** Medium for identity integration and route boundaries.
- **Status.** Completed and human-approved on 2026-11-29. A browser check with two separate real GitHub accounts remains mandatory before public release. [BLD-001 final approval and validation](../codex-evidence/stages/04-build/BLD-001.md#final-human-approval-and-completion)

### BLD-002 — Persist a response and resume in caching

- **Objective and scope.** Add one result-and-reasoning submission with reviewed fixture evaluation, durable evidence and a separate caching session. Show the saved evidence, prerequisite relationship and deterministic reason for checking wraparound or advancing. Check persistence first, then wire the return flow.
- **Dependencies and estimate.** BLD-001. 8–12 h.
- **Out of scope.** Full teaching controls, graph visualization, live AI and complete policy cases.
- **Acceptance and tests.** Close and restart the learning session. Read the same evidence under the same account, obtain the expected action for uncertain and sufficient fixtures, and verify one completed attempt after a retry. Test persistence, identity scope and the browser journey. Follow with the protected preview and smoke checkpoint budgeted in DEP-001.
- **Deliverables and commit.** Evidence write/read and returning recommendation. Commit the working two-session slice.
- **Codex reasoning.** High for durable writes, retries and agreement between the displayed reason and stored history.
- **Status.** Completed and human-approved on 2026-11-29 after local validation, managed verification and the correction for resuming an unanswered Wraparound verification. [BLD-002 approval and evidence](../codex-evidence/stages/04-build/BLD-002.md#final-human-approval-and-completion)

### BLD-003 — Complete concept status and recommendation policy

- **Objective and scope.** Implement the reviewed map and deterministic rules for all four concept states, evidence coverage, revision actions, optional verification and progress updates. Expose enough information for the path and graph views.
- **Dependencies and estimate.** BLD-002. 4–6 h.
- **Out of scope.** Learner-configurable graph, mastery percentages and automated curriculum.
- **Acceptance and tests.** Missing, stale and conflicting evidence produce a skippable relevant check. Sufficient evidence advances. Unrelated gaps stay out of the recommendation. A single correct response stays below demonstrated. Test traversal, status transitions, skip and evidence links using table-driven cases.
- **Deliverables and commit.** Policy, maps and tests. Commit the decision behavior and its fixtures.
- **Codex reasoning.** High for graph traversal and evidence-state edge cases.

### BLD-004 — Teach, diagnose and reassess

- **Objective and scope.** Provide direct and guided explanations, numerical walkthroughs, targeted optional diagnostics, hints, alternate teaching and knowledge checks on demand. Add separate result and reasoning judgments, cited possible gaps, targeted remediation or clarification, and a materially different reassessment. Build activity controls first, then the feedback and reassessment flow.
- **Dependencies and estimate.** BLD-002 and the Design evidence contract. 6–9 h.
- **Out of scope.** Open-ended chat, multimedia and a large exercise library.
- **Acceptance and tests.** Learner can skip after a suggested diagnostic. A correct result with wrong reasoning yields targeted feedback. Ambiguous evidence remains distinct. Answer stays hidden before submission or help, and independent and helped attempts are distinguishable. Test guarded transitions and both branches in browser.
- **Deliverables and commit.** Teaching and assessment flows with reviewed exercises and tests. Commit the complete practice and reassessment loop.
- **Codex reasoning.** High for uncertainty, assessment transitions and control of answer visibility.

### BLD-005 — Inspect graph and control learning history

- **Objective and scope.** Show selectable concepts, paths, status, evidence, uncertainty and recommendation reasons with a readable text view. Add history, confirmed deletion, inaccurate-inference flagging and reassessment. Verify accessible inspection first, then connect history actions.
- **Dependencies and estimate.** BLD-003 and BLD-004. 5–8 h.
- **Out of scope.** Graph authoring, complex layout and analytics dashboards.
- **Acceptance and tests.** Keyboard and pointer select concepts and expose equivalent text. New evidence updates status and the next activity. Flagging and reassessment can correct an inference. Confirmed deletion prevents later reuse. Test two identities, direct object access, deletion, flagging and graph updates.
- **Deliverables and commit.** Graph, history actions and tests. Commit inspection and learner data controls as one reviewable unit or split at the two checkpoints.
- **Codex reasoning.** High for deletion effects, authorization and recommendation consistency.

### BLD-006 — Integrate live OpenAI teaching and evaluation

- **Objective and scope.** Connect server-side live explanations, question generation and structured evaluation across both sessions. Validate model responses, bound retry and failure behavior, and expose retry or a demo entry. Keep learning decisions and persistence under application policy.
- **Dependencies and estimate.** BLD-004, approved credentials and sufficient API budget. 5–8 h.
- **Out of scope.** Fine-tuning, multiple AI providers, unrestricted topics and model-led state changes.
- **Acceptance and tests.** Observed live calls contribute to all three capabilities across the two sessions. Invalid evaluation cannot establish mastery or create a duplicate assessment. Test valid and invalid responses, timeouts, rate limits, retry and recovery. Record a budgeted live verification.
- **Deliverables and commit.** Live adapter, validation and recovery flow with tests. Commit the live integration.
- **Codex reasoning.** High for untrusted outputs, provider failure and cost controls.

### BLD-007 — Complete the labelled disconnected demo

- **Objective and scope.** Provide a runnable entry with bundled synthetic cases, isolated profiles, local persistence across sessions and a persistent mode label. Connect the live-failure recovery exit.
- **Dependencies and estimate.** BLD-005 and BLD-006 for integration. Fixture preparation can start earlier. 6–10 h.
- **Out of scope.** Offline live mode, automatic data synchronization and shared live/demo history.
- **Acceptance and tests.** Cold-start with external runtime services disconnected. Complete and resume both sessions. Repeat with a fresh profile and verify equivalent decisions. Test isolation, state transitions, blocked-network reload and the live-failure exit.
- **Deliverables and commit.** Runnable synthetic mode, deterministic fixtures, provisioning-free run instructions and tests. Commit the reproducible demo.
- **Codex reasoning.** High for runtime independence, profile separation and consistent state.

### BLD-008 — Complete objective selection and path personalization

- **Objective and scope.** Offer the two objectives in both modes, let learners confirm a supported match from bounded free text, handle unsupported goals, and render recommendations and passed-over concepts from evidence.
- **Dependencies and estimate.** BLD-001 and BLD-003. Schedule after BLD-007 for both-mode verification. 4–7 h.
- **Out of scope.** Generating curricula and supporting arbitrary goals.
- **Acceptance and tests.** A learner can confirm or reject a supported match. Unsupported text returns the two choices. Uncertain and sufficient histories produce different paths, and the learner can start the second objective in a separate session. Test supported, no-match and evidence variants across modes.
- **Deliverables and commit.** Objective entry and personalized path UI with tests. Commit the completed onboarding and resumption flow.
- **Codex reasoning.** Medium for bounded input and UI state.

### TST-001 — Run functional and recovery acceptance

- **Objective and scope.** Execute all approved acceptance checks, including keyboard use, private evidence, confirmed deletion, live provider calls and a disconnected cold run. Triage defects and rerun affected and core checks.
- **Dependencies and estimate.** Complete MVP from BLD-008 and Test authorization. 5–8 h.
- **Out of scope.** Comparative scoring, broad platform coverage and efficacy claims.
- **Acceptance and tests.** Record pass, fail or blocked for each check. P0 defects block functional acceptance. Run unit, integration, browser and privacy suites and both modes using the test strategy.
- **Deliverables and commit.** Test evidence and targeted fixes in separate reviewable commits where practical. Commit the acceptance report and any repeatable checks.
- **Codex reasoning.** High for cross-feature failures, privacy and state consistency.

### TST-002 — Prepare and freeze primary comparison

- **Objective and scope.** Create the six shared synthetic cases, reference actions and scorers. Prepare equal-input A/B runners and fixed settings, practice on separate cases and freeze the rubric, settings and retry rules.
- **Dependencies and estimate.** DES-001 and the approved protocol. Fixture preparation can start early. Freeze at the evaluation gate. 3–5 h.
- **Out of scope.** Tuning against scored fixtures and optional condition execution.
- **Acceptance and tests.** Dry-run practice inputs, check parity, validate fixture timestamps and evidence IDs and calculate the expected run counts. Freeze and version the comparison inputs before scoring.
- **Deliverables and commit.** Harness, fixtures, rubric and freeze record. Commit the frozen evaluation setup.
- **Codex reasoning.** High for fair controls and attribution.

### TST-003 — Execute and report primary A/B evaluation

- **Objective and scope.** Run the 36 primary executions, score output against the approved rubric, record latency and tokens, and report outcomes and limitations.
- **Dependencies and estimate.** TST-001, TST-002 and API capacity. 4–7 h.
- **Out of scope.** Adjusting the rubric after seeing results and claiming educational effectiveness.
- **Acceptance and tests.** Account for each scored run and failed attempt, verify score arithmetic and evidence reference integrity, and report each threshold's actual status. Retain the primary output regardless of result.
- **Deliverables and commit.** Synthetic run log and results with per-case metrics. Commit the reproducible evaluation report.
- **Codex reasoning.** High for scoring, exclusions, bias and interpretation.

### REV-001 — Review product, security and evidence

- **Objective and scope.** Inspect privacy, data lifecycle, secrets, AI input/output handling, deployment readiness and requirements coverage. Record the owner walkthrough if available. Apply or record findings and obtain the operator's release decision.
- **Dependencies and estimate.** TST-001 and TST-003, or explicit resolution of an evaluation blocker. 3–5 h.
- **Out of scope.** Formal penetration testing, classification of learner ability and third-party certification.
- **Acceptance and tests.** Reproduce and resolve release-blocking findings using defensive checks. Confirm evidence links, scope and open limitations. Record the operator's actual feedback and approval.
- **Deliverables and commit.** Findings and release readiness evidence. Commit review fixes by behavior and record the review outcome.
- **Codex reasoning.** High for privacy, release risks and independent verification.

### DEP-001 — Deploy and smoke-test both modes

- **Objective and scope.** Two checkpoints use the same hosting path where feasible. First deploy the protected thin slice during authorized Build work and verify the returning-learner journey. After review, release the full candidate and verify private persistence, the live path, cost controls, mode labelling and the disconnected runnable entry.
- **Dependencies and estimate.** 3–5 h total. Allow 1–2 h for the protected preview after BLD-002 with approved hosting, credentials and operator authorization. Allow 2–3 h for final release after REV-001 and Deploy authorization. Record actual time at both checkpoints.
- **Next checkpoint.** The early protected preview is the next backlog task after UX-001A finalization. BLD-001 and BLD-002 are complete. The updated schedule allocates 3 h including setup. Deployment and any provider actions require separate authorization. [Preview preparation](../codex-evidence/stages/03-design/UX-001A.md#protected-hosted-preview-preparation)
- **Out of scope.** Multi-region deployment and production-scale reliability.
- **Acceptance and tests.** Smoke the protected preview for identity, lesson and assessment, durable evidence in a separate session, prerequisite recommendation and traceable reason. Record actual effort and update the estimate. The final reachable URL serves the representative journey. Smoke both modes, including reload, isolated evidence and live provider health. Record the release reference, observed results and a recovery or rollback path.
- **Deliverables and commit.** Record preview access and smoke results with Build evidence. Record the final URL, run instructions and results with Deploy evidence. Commit each approved checkpoint as appropriate.
- **Codex reasoning.** Medium for documented deployment and environment troubleshooting.
- **Public release gate from BLD-001.** Use two separate real GitHub accounts in independent browser contexts. Create a private session under the first account and verify the second cannot open its classroom URL or read its session through the API. Record observed results and resolve any failure before public release. [Accepted BLD-001 limitation](../codex-evidence/stages/04-build/BLD-001.md#final-human-approval-and-completion)
- **Public release gate carried forward in BLD-002.** Observe live token refresh past access-token expiry with the managed Supabase GitHub sign-in. Verify that the learner retains authorized access to the protected learning routes across refresh and record the result before public release. [BLD-002 approval and limitations](../codex-evidence/stages/04-build/BLD-002.md#final-human-approval-and-completion)

### AUT-001 — Automate repeatable checks

- **Objective and scope.** Verify a small CI gate for formatting or type checks as applicable, deterministic tests and the core journey smoke. Automate a bounded post-deploy check when feasible. Keep live calls controlled.
- **Dependencies and estimate.** DEP-001 and Automate authorization. Workflow preparation can precede execution with approval. 2–4 h.
- **Out of scope.** Costly scheduled live calls and full release orchestration.
- **Acceptance and tests.** A real automation run passes on an actual revision. Verify an intentional deterministic failure is reported in a controlled run. Capture links, failing and passing outcomes, and how to rerun.
- **Deliverables and commit.** CI/workflow and observed run evidence. Commit the automation gate.
- **Codex reasoning.** Medium for workflow reproducibility and credential boundaries.

### SUB-001 — Assemble and verify the submission

- **Objective and scope.** Prepare the public repository, deployed URL, runnable instructions, demo narrative, meaningful commit references and Evidence Pack links for the operator.
- **Dependencies and estimate.** AUT-001 and the confirmed submission checklist. 2–4 h.
- **Out of scope.** Acting as the entrant or submitting on the operator's behalf.
- **Acceptance and tests.** Verify public access as a reviewer would, follow the quickstart, reconcile stage records and known limitations, and check material against official instructions when confirmed.
- **Deliverables and commit.** Submission checklist, reviewer instructions and final references. Commit the approved submission documentation.
- **Codex reasoning.** Low for factual checklist and link reconciliation.

## Conditional post-preview visual refresh

### UX-001A–F — Ocean of Knowledge visual experience

- **Status.** UX-001A documentation approved on 2026-11-29. UX-001B–F implementation requires separate authorization. Preserve all approved functional requirements and their dependencies. [Operator decision](../codex-evidence/HUMAN_DECISIONS.md#ux-001a-final-human-approval-and-capacity-revision--2026-11-29)
- **Placement and estimate.** Candidate immediately after the protected DEP-001 checkpoint, with an 8 h ceiling and a 4 h fallback. Use 4 h in the current forecast. Reassess after observing the preview, confirming original assets supplied by the operator and protecting P0 plus contingency. Full B–F remains 12–20 h for future enhancement.
- **Scope.** Original Neri, the illustrated ocean hero and lightweight CSS motion, shared tokens, existing objective selection and lesson surfaces, and clear resume and continuation. Include responsive, accessibility and reduced-motion checks and functional and security regression coverage. Feature-owned states follow their existing Build tasks. [Approved visual design](OCEAN_OF_KNOWLEDGE_UX_DESIGN.md) · [Capacity and checkpoints](DELIVERY_TIMELINE.md#active-execution-forecast--november-29-2026)

## P1 · Usability improvement

### TST-004 — Observe the two-session journey

- **Objective and scope.** With consent, observe approximately two or three adult technical learners resuming, inspecting a reason and completing or skipping an activity. Capture friction and make small supported improvements.
- **Dependencies and estimate.** TST-001 and consenting participants. 3–6 h of developer effort, with recruitment lead time separate.
- **Out of scope.** A learning effectiveness study or collecting unnecessary personal data.
- **Acceptance and tests.** Record actual walkthrough outcomes and retest any usability fixes. Use the owner walkthrough if participants are unavailable and report participant validation as pending.
- **Deliverables and commit.** Anonymized observations, limitations and targeted fixes. Commit the findings and any fixes separately.
- **Codex reasoning.** Medium for evidence interpretation and targeted changes.

## P2 · Optional secondary experiment

### TST-005 — Compare prerequisite sources under a fixed policy

- **Objective and scope.** Add the approved comparison condition with inferred candidates using the same schema and downstream policy as B. Run 18 additional executions.
- **Dependencies and estimate.** TST-003, feasibility and remaining schedule and API budget. 3–6 h.
- **Out of scope.** Changing the primary evaluation and claiming generalizable causal effects.
- **Acceptance and tests.** Verify equivalent candidate interfaces, fixed policy, run count and scoring. Report separately or record the experiment as deferred.
- **Deliverables and commit.** Optional condition and comparison report. Commit the secondary experiment independently.
- **Codex reasoning.** High for experimental control and attribution.

## Future

All deferred capability groups and adjacent roadmap items appear in the [implementation plan](IMPLEMENTATION_PLAN.md#future-capabilities). Assign their implementation IDs when the operator approves future scope.
