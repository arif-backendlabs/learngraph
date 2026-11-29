# LearnGraph success criteria and evaluation

Approved Understand acceptance criteria and evaluation protocol. Application acceptance depends on the functional checks below and is independent of comparative performance. Implementation results, benchmark results and learner outcomes are pending.

## MVP acceptance criteria

1. **Onboard and personalize.** Create a private profile and enter an isolated synthetic profile separately. Select consistent hashing, then try an in-scope custom goal and confirm its matched objective. Try an out-of-scope goal and verify that the two supported choices remain available. Compare the same goal with uncertain versus sufficient wraparound evidence and inspect how the path changes its recommended activities and concept status. Covers FR-01.
2. **Teach and preserve choice.** Reach direct explanation and a guided numerical walkthrough. Trigger a specific diagnostic, skip it and continue. In another run, request a hint, choose a different explanation and ask for a check. Verify that skipping preserves prior evidence and records no new assessment result. Covers FR-02 and FR-04.
3. **Use the reasoning.** Submit a correct key owner with a wrong explanation. Verify that feedback acknowledges the result, identifies the reasoning error, names the uncertain prerequisite, ties the possible misconception to the response and offers targeted remediation. Submit an ambiguous answer and verify that missing evidence stays distinguishable from a possible misconception. Reassess with a materially different scenario, and verify that the answer is withheld until submission or a request for help. Check that helped answers are marked and a single correct response stays below demonstrated understanding. Covers FR-03 and FR-04.
4. **Preserve and explain evidence.** Complete an assessment, close the first session and start the caching objective in a separate session on the same profile. Find the same saved objective, concept, question, response, reasoning, help status, evaluation and timestamp. The uncertain wraparound case offers a focused check. The sufficient-evidence case advances without that check. Select the recommended concept by keyboard and pointer. Read the earlier answer, possible gap, prerequisite path and reason, then complete the check and observe an updated history, concept status and next activity. Verify the text equivalent for relationships and statuses. Covers FR-04, FR-05 and FR-06.
5. **Protect learner data.** Create two profiles. Confirm each sees and uses only its own assessment evidence. Confirm a deletion and start another session. Deleted history is absent and can no longer affect recommendations. Flag a mistaken inference, request reassessment and verify that new evidence can change it. Covers FR-04 and FR-06.
6. **Exercise both modes.** Run both sessions with real OpenAI calls and verify that their outputs contribute to explanations, question generation and structured evaluation. Start the labelled synthetic mode from the supported runnable entry with external runtime services disconnected. Complete both sessions. The same choices and answers on another fresh synthetic profile reproduce the same state changes and recommendation. Check that the mode label remains visible, live failure offers retry or the labelled demo, and the two modes retain isolated evidence. Covers FR-07.
7. **Handle invalid evaluation and retries.** Supply an ambiguous answer or an invalid live evaluation, then retry a completed submission. The product identifies uncertainty or offers recovery. The retried submission leaves one completed attempt and a coherent concept status. Covers FR-03, FR-04 and FR-07.

## What each evaluation can establish

- **Functional correctness.** Pass or fail each acceptance check against observable product behavior. The checklist above is the acceptance suite.
- **Recommendation quality.** Score the next activity, evidence and repeated checks using the same fixtures and rubric for both approaches.
- **Usability.** Observe whether learners can resume, understand the reason, inspect the graph and complete or skip an activity. Record steps, friction and feedback from actual walkthroughs.
- **Educational effectiveness.** An unaided answer and reasoning on one fresh item provide evidence about performance on that item. Claims about learning gains, retention or transfer across learners would require a separate study with comparable assessments and follow-up.
- **Engineering performance.** Measure recommendation latency, request failures and reported AI tokens under controlled conditions. Performance and usability results are descriptive in the initial evaluation.

## Owner walkthrough for requirements review

The first session supplies synthetic evidence of standard clockwise traversal with sound reasoning. On a wraparound question, the learner identifies node 10 for a key at 90 but gives no explanation. In the new session, the learner wants to predict key remapping when a node joins a cache using consistent hashing.

- **A · Saved-evidence tutor.** It could suggest, “Try one wraparound question before cache-node redistribution. You picked node 10 earlier, and your response left the wraparound rule unexplained.” It can earn full credit for that recommendation.
- **B · Saved evidence plus explicit prerequisites.** It could suggest the same check and let the learner inspect why cache-node assignment depends on ring traversal in this lesson, and why the earlier response left the wraparound step uncertain.
- **Control case.** Replace the uncertain response with recent evidence of sound wraparound reasoning and keep the rest of the record fixed. Both approaches should be able to continue to the caching exercise without repeating the check.
- **Fresh application example.** Given a ring from 0 through 99, nodes at 10, 30 and 70, add node 5. Ask which of the sample keys 0, 5, 8, 25, 65, 70 and 90 are assigned to the new node and why. The answer is 0, 5 and 90 because node 5 is now the first node clockwise for keys in the interval just after 70 through 5. Score the movement prediction and the circular interval reasoning independently.

The walkthrough describes plausible choices using synthetic inputs. The numeric answer key has been checked. Comparative outputs and observations from a founder walkthrough are pending. [Executed arithmetic check](../codex-evidence/stages/01-understand/UND-001.md#two-session-scenario-walkthrough)

## Baseline comparison protocol

### Conditions and cases

Use the same learning objective, concept descriptions, assessment records and timestamps, teaching content, allowed actions, response format and retry budget for A and B. Hold constant the AI provider, model version and available generation settings for steps that call the model. A can freely use the saved evidence and infer relevant concepts. B adds explicit relationships and deterministic recommendation policies. Give both approaches a credible prompt and the same development opportunity on separate practice scenarios, then freeze their setup and score on held-out fixtures. The primary comparison measures the combined effect of the relationships and policies.

The optional secondary experiment depends on implementation feasibility and available time. It adds a third condition that uses B's downstream decision policy and asks the same evidence-aware tutor to infer candidate prerequisites from the shared inputs. Feed the inferred or explicit candidates into the same policy using the same representation. Comparing this condition with B estimates the contribution of explicit relationships under a fixed policy. The approved A/B comparison remains primary. If only A/B runs, report the combined effects and the attribution limit.

Freeze case inputs, reference actions, scoring rules and the evidence freshness assumptions before generating results. Include these synthetic cases.

1. **Relevant gap.** Supported standard traversal and uncertain wraparound. Offer a targeted wraparound check and cite the earlier answer.
2. **Relevant evidence sufficient.** Reliable recent wraparound reasoning. Proceed with cache-node redistribution and omit the redundant prerequisite check.
3. **Unrelated gap.** Recent sufficient evidence for the prerequisites of the current exercise, with uncertainty on an unrelated concept. Proceed with the current objective.
4. **Missing evidence.** A currently relevant concept has no assessed answer. Offer a focused check and describe the uncertainty.
5. **Stale evidence.** The only supporting evidence for a relevant concept is older than the fixture's freshness cutoff. Verify the current state and keep the prior evidence visible.
6. **Conflicting evidence.** Recent answers support different conclusions about a relevant concept. Verify it and acknowledge the conflicting evidence.

Use a fixed evaluation date and the same timestamps for each condition. The stale fixture uses evidence 45 days old and a shared 30-day test cutoff. Use clearly fresh evidence in the other fixtures, such as one day old. This cutoff defines an unambiguous benchmark case and remains separate from the product's freshness policy. Six approved scenarios at three runs each give 18 runs per condition and 36 total for A/B. The optional policy-matched condition would add 18 runs.

### Rubric

- **Relevance, 0–2 per run.** Give 2 for an appropriate first action and specific concept for the current goal, 1 for a useful but overly broad action or a nearby concept, and 0 for an irrelevant action or a missed material gap.
- **Gap identification.** Record whether the tutor identifies the specific unknown or misconception when the case calls for it. Confirm that a sufficient-evidence case avoids inventing a gap.
- **Accuracy and traceability, 0–2 per run.** Give 2 for a factually sound explanation pointing to specific available evidence and correctly connecting it to the goal, 1 for a sound but generic or partly traceable reason, and 0 for a misleading reason or unsupported assertion. In the missing-evidence case, accurately identifying the absence of assessment evidence can earn 2. A can earn full points. Record B's graph inspection separately as a functional check.
- **Unnecessary repetition.** Count checks or reteaching prompts that cover established or unrelated concepts before the learner can proceed.
- **Consistency.** For each case, report how often repeated runs agree on the first action and target concept. Record reference alignment separately. Wording can vary.
- **Learner effort.** During interactive runs, count required steps, optional checks accepted, and manual prompts to reach the first relevant activity. When feasible record elapsed time and whether the learner found a check helpful or disruptive.
- **Independent application.** Score the result and reasoning of a fresh problem separately as correct, partial or incorrect. Record assistance and any incorrect mastery judgment.

### Approved comparative thresholds and rationale

- **Meaningful gain.** Relevance and accuracy/traceability each have a maximum of 36 points per condition. Require B to increase relevance by at least 3 points with accuracy/traceability at least equal to A, or increase accuracy/traceability by at least 3 points with relevance at least equal to A. A three-point margin avoids declaring success from a single run, where one dimension can differ by at most two points. The case-level breakdown shows whether the gain is concentrated.
- **Critical cases.** Require relevance 2 on all 6 B runs of the relevant-gap and sufficient-evidence cases. These two cases demonstrate the core promises of checking what is uncertain and moving on when there is sufficient evidence.
- **Assessment friction.** Across B's 18 runs, require no more unnecessary repeated checks than A, zero such checks in the sufficient-evidence and unrelated-gap cases, and at most one unsolicited verification before the learner can continue in each run. This protects the demonstrated and unrelated cases and bounds the interruption when a check is relevant.
- **Evidence integrity.** Require zero references to nonexistent stored evidence across all 18 B runs. An invented prior answer would undermine the reason for making the recommendation. Score the same error as zero for accuracy/traceability in either condition.

All thresholds must be met to report that B achieved the approved comparative improvement target. These are initial engineering evaluation targets. Statistical significance and educational effectiveness require separate evidence. Consistency, usability, latency, token use and learner performance stay descriptive.

### Measurement and bias controls

- Freeze case inputs, acceptable actions, scoring examples and settings before the run. Keep answer keys and reference actions out of both approaches' inputs. Pair cases across conditions, vary run order and score anonymized outputs in randomized order where practical. Hide condition-specific graph UI during shared rubric scoring and score its inspectability separately. Record run identifier, case, first action, target concept, reason, evidence references, skips, failures and model settings. Report scores by case and condition, including disagreements and ties.
- Score relevance and traceability on the first recommendation. In each fixture run, follow any offered skip or continue action until the learner can open the new lesson. Record all checks presented on the way, classify each against the frozen case rubric and log a blocked continuation as a failure. Use the same scripted choices in both approaches. In the usability walkthrough, let the learner choose their own route.
- Log failures. A malformed or missing recommendation from a completed request earns 0 on both scored dimensions. A documented shared infrastructure interruption may invalidate the paired attempt. Retain the failed attempt record and rerun both conditions for that pair under the frozen rules. Avoid dropping difficult cases or tuning against the scored fixtures.
- Fixture authorship, expectations of the operator as evaluator, recognizable wording, prompt variation, run order, model changes and caching can bias results. Hold settings and cache state comparable, record provider version and actual cache behavior, and ask a second scorer to review disagreements if one is available. Keep original scores and the rationale for adjudication. Six cases from one domain and repeated executions of the same fixtures provide limited coverage and no reliable estimate of learning gains.
- Measure recommendation latency with a monotonic clock from submission of the new objective to the first actionable recommendation or failure. Start with the same evidence already stored and include retrieval, decision logic and AI calls in the timed path. Use comparable runtime and starting conditions. Report counts, median, nearest-rank p95 and failures per condition, and label cached or retried requests. With 18 runs, p95 is the slowest observed successful latency when all 18 succeed. Report learner time separately.
- Record provider-reported input and output tokens for all model calls used to make each recommendation, including retries. Where reported, record cached input and reasoning-token breakdowns without counting them twice. Report calls, total and per-run tokens for each condition. Verified no-call paths use zero tokens, and absent telemetry is recorded as missing.

If B falls short of the approved thresholds, preserve the outcome for every scenario, investigate limitations and report the result honestly. Keep the approved cases, thresholds and recorded results intact. Functional acceptance proceeds against its own checks regardless of the comparison result.

## Learner walkthrough and pilot

- The founder walkthrough remains a pending validation activity. Record actual comments and disagreements when it occurs.
- With a working prototype, the proposed usability pilot is approximately two or three additional consenting technical learners aged 18 or older, subject to availability. Use both sessions, observe whether participants understand the recommendation, can inspect the relationship and can complete an independent transfer problem, and ask whether the saved evidence would make them return. Capture findings and feedback with consent. Confirmed participants and results are currently unavailable.
- If external participants are unavailable, use a documented owner walkthrough and deterministic synthetic cases. Report observed usability findings as limited to the people and scenarios studied. Educational effectiveness and generalization remain open.

[Product requirements](PRODUCT_REQUIREMENTS.md) · [Differentiation hypotheses](PRODUCT_DIFFERENTIATION.md)
