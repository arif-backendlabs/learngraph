# Requirements traceability

PLN-001 · Human-approved delivery mapping. Journey steps refer to the [approved user journeys](USER_JOURNEYS.md). Check numbers refer to the [approved MVP acceptance suite](SUCCESS_CRITERIA.md#mvp-acceptance-criteria). All requirements are P0. Evidence examples below are planned.

## FR-01 · Onboarding, objectives and personalized path

- **Journey and work.** Session 1 steps 1–2 and Session 2 step 1. BLD-001 delivers private identity, BLD-007 synthetic entry and BLD-008 goal entry and evidence-aware path. Depends on Design identity and the BLD-003 policy/reference interface.
- **Acceptance.** New and returning private profiles and isolated synthetic profiles can start. Both objectives work. Learners can confirm a supported free-text match or use the choices after an unsupported goal. Path recommendations and status change with evidence. A returning learner can open a distinct session.
- **Tests and evidence.** Checks 1 and 4. Run goal matching units and two-profile browser journeys across the supported, unsupported, uncertain and sufficient cases. Capture path outputs, session IDs using synthetic profiles and the functional report.

## FR-02 · Interactive teaching and learner control

- **Journey and work.** Session 1 steps 2–4, Session 2 steps 2–4 and Choice and recovery. BLD-004 supplies teaching and learner controls. Depends on BLD-002 and the activity contract, with BLD-006 and BLD-007 supplying the runtime modes.
- **Acceptance.** Direct or guided teaching with numerical examples, hints, an alternate approach and a requested knowledge check are available. A suggested diagnostic targets a concrete uncertainty or decision. Learners can skip and continue, with prior evidence preserved and no new assessed result.
- **Tests and evidence.** Check 2. Test activity transitions, targeted triggers, skipping and help across browser paths. Capture the teaching and skip flows with their state and evidence assertions.

## FR-03 · Diagnostic, remediation and reassessment

- **Journey and work.** Session 1 steps 3–5 and Session 2 steps 4–5. BLD-004 implements assessment and remediation, BLD-006 validates live evaluation and BLD-007 provides stable demo cases. Depends on the BLD-002 evidence contract and reviewed exercises.
- **Acceptance.** Prompt for result and reasoning, and withhold solutions until an answer or help. Separate judgments, identify a possible prerequisite gap with a cited answer excerpt and distinguish ambiguity from misconception. Offer feedback, help, clarification or targeted remediation. Ask a materially different reassessment and record assistance separately.
- **Tests and evidence.** Checks 3 and 7. Use rubric, state transition and end-to-end cases for correct result with wrong reasoning, ambiguous input, help, fresh exercise and invalid evaluation. Capture reviewed answer keys, synthetic transitions and structured results.

## FR-04 · Persistent evidence and progress

- **Journey and work.** Session 1 steps 5–6 and Session 2 steps 2–5. BLD-002 writes and retrieves evidence. BLD-003 derives concept status and revision actions. BLD-005 exposes progress and history controls. Depends on scoped identity, durable storage and the approved evidence rules.
- **Acceptance.** Persist objective, concept, question, response, reasoning, assistance, evaluation and timestamp. Show unassessed, insufficiently evidenced, possibly misunderstood and demonstrated states. A single correct response stays below demonstrated. Revision actions cite evidence or uncertainty. Reassessment changes inspectable progress. Retry records one completed result and deletion prevents subsequent use.
- **Tests and evidence.** Checks 2–5 and 7. Run data-contract, restart, retry/concurrency, isolation, deletion and status tests. Capture synthetic before/after evidence, status and retry results.

## FR-05 · Cross-session recommendation

- **Journey and work.** Session 2 steps 1–5 and Choice and recovery. BLD-002 implements the thin return path, BLD-003 completes deterministic cases and BLD-005 makes the reason inspectable. Depends on BLD-001 identity, persisted evidence and reviewed prerequisite and freshness rules.
- **Acceptance.** Resume the same learner under a separate session. For incomplete, stale or conflicting relevant evidence, offer a targeted verification with a skip. Reuse sufficient relevant evidence and avoid unrelated checks. Use explicit prerequisites and consistent policy and explain the selected action with the evidence and concept path as applicable.
- **Tests and evidence.** Check 4. Use policy units for all six evidence shapes and end-to-end resume, skip and advance cases. Capture evidence identifiers, displayed reason, prerequisite path and sufficient-evidence control. TST-003 explores relative recommendation quality separately.

## FR-06 · Interactive knowledge graph

- **Journey and work.** Session 1 steps 2 and 6, Session 2 steps 3 and 5, and Choice and recovery. BLD-005 builds inspection, accessible text and data controls. Depends on BLD-003 and BLD-004 for status, links, feedback and reassessment.
- **Acceptance.** Select a concept with pointer or keyboard and inspect its relationships, status, evidence, possible misconception and recommendation reason. Provide equivalent textual relationships and state. Show updates after assessment. Learners can view history, confirm deletion, flag inaccurate inference and request reassessment under their own identity.
- **Tests and evidence.** Checks 4 and 5. Verify keyboard and text paths, update, flag and reassess, deletion across new sessions and two-profile isolation. Capture a synthetic graph walkthrough, text-view example and privacy test results.

## FR-07 · Live AI and deterministic demo

- **Journey and work.** Both sessions and Choice and recovery. BLD-006 supplies real live explanations, questions and structured evaluation with recovery. BLD-007 provides the disconnectable synthetic entry. Depends on reviewed activity/evidence contracts, separate state, runtime API eligibility and budget.
- **Acceptance.** Real OpenAI outputs contribute to teaching, questions and evaluations across the two sessions. Application policy controls state and decisions. A cold synthetic run completes both sessions with external runtime services disconnected, visible labelling, repeatable behavior and isolated state. Live failure allows retry or entry into the labelled demo.
- **Tests and evidence.** Checks 6 and 7. Run provider integration, invalid structured output, retry and recovery tests, plus disconnected repeatability and mode isolation. Capture sanitized operation metadata for successful live requests and the reproducible disconnected procedure and result.

[Implementation backlog](IMPLEMENTATION_BACKLOG.md) · [Test strategy](TEST_STRATEGY.md)
