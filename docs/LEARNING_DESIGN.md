# Concept graph, evidence and learning policy

DES-001 · Learning policy and synthetic examples for implementation under `catalog-v1` and `learning-v1`.

## Reviewed concept map

An arrow goes from a dependent concept to a prerequisite. An edge is mandatory for the specified exercise family. Related concepts are visible for exploration. They do not take part in prerequisite traversal or create checks.

```mermaid
flowchart TD
    redistribute[Key redistribution] --> ownership[Key ownership]
    cacheChange[Cache-node addition or removal] --> redistribute
    cacheChange --> cacheAssign[Cache-node assignment with consistent hashing]
    cacheAssign --> ownership
    ownership --> traverse[Clockwise ring traversal]
    traverse --> ordinary[In-range successor search]
    traverse --> wrap[Wraparound]
    ordinary --> hash[Hash functions and positions]
    wrap --> hash
    modulo[Modulo-based assignment] --> hash
    virtual[Virtual nodes] --> ownership
    modulo -. related comparison .-> redistribute
    virtual -. related extension .-> cacheChange
```

- **Hash functions and positions.** Map keys and node tokens to positions in the same bounded domain. Exercises supply positions, with distinct node tokens, to isolate circular reasoning. Hashing for placement and collision handling can be explained when relevant.
- **Modulo-based assignment.** Use a stable hash and an ordered node list. With a fixed count N, `hash % N` picks an index. Changing N can move keys across the cluster. Teach this as a comparison, with its own evidence, so a modulo gap does not block consistent-hashing application.
- **Clockwise ring traversal.** Find the first node position greater than or equal to the key. Its child skills are in-range successor search and the wraparound case. When no node position is greater than or equal to the key, select the smallest position. A question in the ordinary branch cannot establish wraparound.
- **Ownership and redistribution.** A node at `n` owns `(predecessor(n), n]` in circular order. A node added at an unused position `p` receives `(pred(p), p]` from its former owner, the old clockwise successor. A removed node's old interval transfers to its next clockwise survivor. Other ownership intervals retain their owner when existing tokens stay fixed. Scope assumes at least one survivor and one token per node. A single token owns the whole ring.
- **Cache-node assignment and change.** Apply those rules to a client routing keys across a cache whose configured placement uses consistent hashing. Changes in ownership explain routing changes and possible misses in this lesson. Physical movement, replication, failure recovery and behavior of other cache designs are outside the exercise. Virtual nodes can place multiple tokens per physical node and affect distribution. The approved change scenario treats them as optional enrichment. Sources accessed November 29, 2026. [AWS Memcached client load balancing](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/BestPractices.LoadBalancing.html) · [Karger et al., 1997](https://people.csail.mit.edu/karger/Papers/web.pdf)

### Objective mappings and traversal

- `consistent-hashing` maps to lesson steps for hashing, modulo comparison, ring search and ownership, then redistribution. The steps nominate a target and relevant branches. Ordinary successor exercises select the ordinary branch only. Integrated ring exercises select both branches.
- `distributed-caching` maps to cache assignment and then cache-node addition/removal. The entry application uses the latter as target, with the former as its more specific path when reconverging at ownership. Track two modes of use for each required reachable concept: diagnostic candidate or explanatory support. For the preview's add-across-zero exercise, the candidates include `in-range` and `wraparound`, while new or composed material is taught in the current lesson. Map mandatory arcs through composed nodes so wraparound remains reachable: `cache-change → cache-assignment → ownership → traversal → wraparound`.
- Build a sorted adjacency map per catalog version. Validate node, exercise and objective references, allowed edge kinds, unique edges, no self edges, and mandatory DAG integrity with depth-first visitation and an active stack. Traverse mandatory edges from the current step under its branch rules. Deduplicate concepts and store the shortest path, preferring declared branch priority and then ascending stable slug for equal lengths. The displayed path belongs to the chosen current step even when an earlier assessment came from the other objective.
- Published catalog versions are immutable. Sessions pin a catalog and policy version. Preserve stable concept IDs and declare equivalence when pedagogical meaning and scoring match. Incompatible evidence stays visible and may trigger verification with old record IDs if its concept remains relevant. A changed concept meaning gets a new concept ID with an explicit migration or fresh start. Never transfer evidence from one concept to another because they share a path.
- Overlay each concept with the same owner's derived status, freshness cue, qualifying and challenged evidence, and possible misconception details. Only the active decision's cited path is highlighted. The text view labels direction and related edges. It shows “No assessment yet” for unassessed concepts and gives equivalent access to evidence.

## Evidence and status

Issue reviewed diagnostic, application or reassessment questions as immutable instances with a target skill, item family, normalized parameters and rubric version. A multi-skill question has separate rubric dimensions and up to one evidence row per mapped concept. Evidence retains session and objective, question, result, reasoning, help, time, grading source, provider and prompt/rubric versions when applicable, and a validated excerpt when a misconception is suggested. Confidence is categorical. A checked result with clear, rubric-supported reasoning can qualify. Ambiguous, malformed or unconfirmed AI judgments confer no positive or negative signal. Results from deterministic demo and live profiles remain separate.

- **Result verdicts** are `correct | partial | incorrect | ambiguous`. Independently grade reasoning under the same labels. For numeric or set results, a reviewed deterministic evaluator normalizes and checks the result. For reasoning, accept a schema-valid rubric judgment only for the issued dimension and with a valid response span for concrete errors. A clear incorrect outcome without reasoning may support a gap if the deterministic key can judge it. Missing reasoning with a correct result remains insufficient. An ambiguous answer with no clear rubric error remains uncertain.
- **Assistance** is server-recorded per issued item. A hint or item-specific guidance marks it assisted. Keep the answer key server-side until the learner submits the assessment. A correct repeat of the same item or materially equivalent family does not count as a second independent success. General instruction before a fresh problem is allowed. Requesting help without submitting creates no evidence row.
- **Qualifying positive** means a fresh, compatible, unchallenged, unaided response with both verdicts correct, and with no unresolved evaluation uncertainty. Count distinct reviewed item families. Numeric edits alone cannot establish independence. Generated question parameters may vary within a reviewed family and inherit its identity. Proof never propagates automatically to prerequisites or dependents.
- **Qualifying adverse** means a clear, compatible, unchallenged rubric error or independently checkable wrong application. A possible misconception requires a specific incorrect rule matched to a reviewed tag (e.g. `nearest-node`) and a verified excerpt. Omit the tag for missing, vague or unsubstantiated reasoning. A clearly wrong application without a specific supported rule can be a possible gap.

### Learner-facing labels

Order evidence by `(assessed_at, evidence_id)` ascending, and use a proposed 60-day freshness window (older than 60 days is stale). Session reading time is not evidence. Keep the product window separate from the benchmark fixture cutoff.

1. **Not assessed.** No evidence exists for this concept. Skips and browsing leave it here.
2. **Insufficient evidence.** Submitted evidence exists but supports no clear current judgment. Examples include a correct result with missing reasoning, an ambiguous submission, uncertain grading or a removed signal after an inference was challenged.
3. **Possible knowledge gap.** Fresh qualifying adverse evidence points to an incorrect application with no validated specific misconception. Show its evidence and which step it affects.
4. **Possible misconception.** Fresh qualifying adverse evidence names a reviewed erroneous rule and cites the learner's actual response. Frame the inference as provisional. This takes precedence over a gap when the most recent qualifying adverse evidence supports it.
5. **Partial understanding.** There is some supported understanding, such as one qualifying independent success, clear partial reasoning, or sound reasoning with help. Partial evidence cannot establish mastery. If a latest adverse signal remains, show it and a verification cue when appropriate.
6. **Demonstrated understanding.** At least two fresh qualifying positives from different families after the most recent qualifying adverse signal, if present. The current version and concepts must match. Display supporting item IDs and use a bounded “demonstrated on these exercises” explanation.
7. **Verification recommended.** An action cue over the underlying status where recent positive and adverse signals conflict, challenged/incompatible evidence leaves uncertainty, previously sufficient support is now stale, or the learner requests reassessment. Two qualifying fresh independent successes after the most recent adverse resolve that contradiction. Once stale evidence no longer suffices, recalculate the current base status and show the prior records. Use a neutral status when a specific earlier inference is challenged. A fresh response that is merely ambiguous never invalidates otherwise sufficient compatible evidence.

Compute the base label in order. With no rows, return Not assessed. Otherwise, exclude disputed, stale and incompatible signals. If two fresh independent families succeed after the newest fresh adverse signal, return Demonstrated understanding. If an adverse signal remains, use the newest one's supported misconception or gap label. If there is some supported current understanding, return Partial understanding. Otherwise return Insufficient evidence. Add the verification cue for unresolved fresh opposing signals, stale previously sufficient support, or disputed or incompatible evidence that leaves a material uncertainty. A fresh sufficient pair clears those cues. To detect previously sufficient support without a status snapshot, apply the same rule at historical assessment times under the pinned policy.

Derive status at read/decision time from current evidence. After a confirmed submission, recompute with the committed evidence in the same decision transaction. A learner challenge retains the original answer and marks that evidence disputed. Exclude it from future assertions and invalidate the current recommendation version. Offer a different item. Administrative corrections withdraw the affected evidence by owner-scoped maintenance and create no replacement judgment without evaluation. History deletion removes all supporting rows and dependent decisions. Assessment retries with the same question and payload replay the same receipt, while a changed payload conflicts. Reassessment uses a new question instance and a different reviewed problem family, with no silently changed grade on old evidence.

### Worked synthetic examples

- **Wrong rule, correct result.** On positions 10, 30 and 70, key 24 goes to 30. “30, because it’s the closest node” is a correct result with incorrect reasoning. The possible `nearest-node` misconception cites that sentence. Remediate by contrasting key 12, whose successor is 30 even though 10 is closer.
- **Fresh ordinary application.** With positions 4, 41 and 80, key 43 goes to 80 because it is the first successor. The explanation directly contradicts “pick the closest” since 41 is closer. On an independent different-family contrast, the learner correctly assigns 9→35 and 37→58 on a 100-position ring with nodes 8, 35 and 58 and justifies both clockwise intervals. The two fresh families after the earlier error establish demonstrated ordinary traversal.
- **Uncertain wraparound.** With 10, 30 and 70, key 90 goes to 10. “10” alone yields insufficient evidence, while “there is no node at or above 90, so the walk restarts at 0 and reaches 10” can qualify as an independent success. One such success is partial.
- **Transfer.** Given 10, 30 and 70, add 5 and test sample keys 0, 5, 8, 25, 65, 70, 90. Keys 0, 5 and 90 move to 5 from 10. Key 70 remains at 70 and key 8 remains at 10. A rubric for change and wraparound scores the sample set and the circular interval `(70, 5]` independently. If unaided and sound, it strengthens both mapped skills only where each documented dimension is satisfied. Removing token 5 from the resulting ring transfers the same interval to 10. [Approved walkthrough answer](SUCCESS_CRITERIA.md#owner-walkthrough-for-requirements-review)

## Recommendation policy

Use current objective and step, reviewed mandatory paths, same-owner usable evidence, preferences `direct | guided`, interruption budget, assessment outcome and distinct item availability. Build the next activity once per relevant state transition. Keep a persisted reason code, target, path, cited evidence and applicable catalog/policy versions. Emit factual reason templates. A missing-evidence reason has an empty evidence list and a real concept/path. A sufficient-evidence bypass cites the qualifying pair. A reason with no available owned evidence never asserts what the learner previously did.

| Priority | Condition | Activity and return path |
| --- | --- | --- |
| 1 | Learner chooses continue or skip on an offer | Continue to the current objective. Mark the offer resolved with zero new evidence. |
| 2 | Explicit learner choice | Direct explanation, alternate explanation, a requested diagnostic, or a chosen fresh reassessment. If no eligible item remains, explain and allow continued learning. |
| 3 | A submitted active assessment has a clear adverse result | Offer targeted remediation with the actual evidence and show Continue. A fresh independent reassessment is offered after the learner chooses to remediate. |
| 4 | Assessment is ambiguous or provider evaluation uncertain | Show uncertainty and offer clarification, retry where meaningful, targeted teaching or Continue. Preserve the raw attempt only when a valid submission reached a known outcome. |
| 5 | New session with an eligible relevant prior gap, misconception, conflict, stale/partial/insufficient or missing evidence | Offer one focused diagnostic or verification, with skip and direct continuation already enabled. |
| 6 | No actionable prerequisite uncertainty or the offer budget is spent | Continue to the objective. Guide or explain directly based on preference, and show which relevant skills are already supported. |

```text
decide(event, state, ownedEvidence, catalog, now):
    if event explicitly resolves an offer: advance without prompting again
    if event is an allowed user request: fulfill or return an available teaching path
    if event completes a question: choose feedback and optional remediation from outcome
    if state is entering a lesson and state.unsolicitedOffers == 0:
        candidates = requiredDiagnosticConcepts(goal, step, catalog)
        statuses = deriveStatuses(candidates, ownedEvidence, now, state.policyVersion)
        eligible = candidates with a material uncertainty and a fresh eligible item
        rank eligible by concrete gap/conflict first, then evidenced insufficiency or
            staleness, then missing evidence, then declared lesson priority,
            shortest mandatory path, and finally stable slug
        if eligible has a first element:
            persist and consume the budget once in the same state change
            return focused offer with real evidence IDs or explicit absence
    return continue with preference, relevant supporting references and no new offer
```

Use the same one-offer budget for all unsolicited diagnostics and verifications in a session, including reloads. Persist the offer at decision time so retries and concurrent reads cannot create more. Start a session in teaching or with an optional offer. An accepted offer issues a question and a skipped offer opens teaching. Submitting moves the question to grading, then feedback. Feedback can lead to teaching, remediation or a new question on learner choice. Closing ends activity mutations while keeping history readable. An unsolicited check can surface with Direct preference but Continue remains the primary action. Explicit checks and optional feedback recovery do not insert another gate. Items are selected by declared priority and slug among unused eligible families. When no fresh format is available, show the uncertainty and continue. Budget, completed exercise, dismissed offer or explicit continuation ends automatic triage. A fresh lesson session is a distinct objective entry persisted by the learner's explicit action.

### Two-session walkthrough

1. Start consistent hashing under one profile. The closest-node explanation triggers remediation. Two fresh in-range problems afterwards support ordinary traversal. A correct but unexplained wraparound answer persists as insufficient evidence. The learner closes Session 1 and can inspect all three kinds of evidence.
2. Start distributed caching in a new session. Reviewed material teaches assignment and node changes. The engine follows the required cache-change path to wraparound and prioritizes its actual uncertain record over unrelated or absent support. It passes over the demonstrated ordinary skill. The action cites the stored wraparound record, with a visible Continue option.
3. Take the new node-at-5 problem and explain the circular interval. The service writes an independent evidence row for each adequately evaluated skill and updates statuses. A first qualifying wraparound success remains partial. The single-offer budget is already spent, so the learner continues to caching. If recent independent wraparound evidence already suffices, enter the current lesson without that check. If the offer is skipped, the prior evidence and base status stay intact. [Approved journeys](USER_JOURNEYS.md)
