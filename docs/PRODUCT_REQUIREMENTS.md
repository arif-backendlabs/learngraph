# LearnGraph product requirements

Approved Understand requirements. The MVP serves adult technical learners, with an initial pilot for learners aged 18 or older. [Primary learner](USER_PERSONAS.md) · [Two-session journey](USER_JOURNEYS.md)

## MVP scope

Support two bounded objectives end to end. The first is consistent hashing. The second is key assignment and redistribution when a node is added to a distributed cache that uses consistent hashing. Use a small subject map covering basic hashing, modulo-based assignment, ring traversal, wraparound, key ownership and redistribution. The path and next activity should reflect the learner's evidence.

Learners can state a custom goal in their own words and confirm a fit with one of the two supported objectives. An unsupported goal gets a clear explanation and the supported choices. The two-lesson boundary is an MVP delivery choice. Open-ended custom topics and generated curricula remain future scope.

## Functional requirements

1. **FR-01 · Onboarding, objectives and personalized path.** Let a learner create or return to a private profile, or start from an isolated synthetic demo profile. Let them select a supported objective or enter a custom goal and confirm the supported match. Show concept status and adjust which concepts the learning path recommends or passes over using that profile's evidence. Allow the learner to start a separate session for the next objective.
2. **FR-02 · Interactive teaching and learner control.** Offer direct explanation and guided learning. Support numerical walkthroughs, optional targeted diagnostics, hints, a different teaching approach and a knowledge check on request. Suggest a diagnostic when the answer could resolve a specific uncertainty or affect the next step. Include a clear option to skip or continue directly, including after a diagnostic is suggested.
3. **FR-03 · Diagnostic, remediation and reassessment.** Ask for the result and supporting reasoning. Keep the solution hidden until the learner answers or requests help. Judge result and reasoning separately. Identify the specific prerequisite that might be missing and cite the part of the response that supports a possible misconception. Keep missing or ambiguous evidence distinct from evidence suggesting a misconception. Offer feedback and a hint, targeted remediation or clarification. Reassess with a materially different problem. Record whether the learner applied the concept independently or used help.
4. **FR-04 · Persistent evidence and progress.** Store the objective, concept, question, response and reasoning, assistance used, evaluation and time. Represent concepts as unassessed, insufficiently evidenced, possibly misunderstood or demonstrated. A revision recommendation is an action supported by evidence or uncertainty. A single correct response is insufficient for demonstrated understanding. Progress should be inspectable and reflect changes after reassessment.
5. **FR-05 · Cross-session recommendation.** Use the same learner's stored evidence in a separate session. For a relevant concept with incomplete, stale or conflicting evidence, offer a targeted verification and let the learner skip. Reuse sufficient relevant evidence to reduce redundant checks. Follow explicit prerequisite relationships and consistent decision rules to choose the next learning activity. Show why the action was selected, including the relevant evidence and concept path when applicable.
6. **FR-06 · Interactive knowledge graph.** Let learners select a concept and inspect its prerequisite relationships, current status, relevant assessment evidence, possible misconceptions and reason for the recommendation. Update the display after an assessment. Let learners view or delete their history, flag an inaccurate inference, and request reassessment.
7. **FR-07 · Live AI and deterministic demo.** Use the OpenAI API in live mode for explanations, questions and structured evaluation. Application policies use assessment evidence to decide what to recommend and what status to record. Provide a clearly labelled deterministic mode with synthetic content and profiles that completes both sessions from a runnable entry when external runtime services are unavailable. Keep the mode visible and the data isolated. On live failure, offer retry or entry into the labelled demo.

## User stories

- As a technical learner with a specific question, I want a direct explanation so I can keep learning at my own pace.
- As a learner whose reasoning is uncertain, I want a short question or hint that targets the gap so I can avoid redoing a whole topic.
- As a learner checking my understanding, I want a fresh problem and feedback on my reasoning so I can judge whether I can apply the concept.
- As a returning learner, I want to know which earlier answer prompted a recommendation and how the concepts relate so I can decide whether to take it.
- As a learner managing my progress, I want to inspect my evidence, challenge an inaccurate inference and delete my history.
- As a competition reviewer, I want a clearly labelled synthetic demo that preserves progress across sessions and works when external services are unavailable.

## Non-functional requirements

- **Privacy and isolation.** Collect the profile and learning data required for the journey. Explain what is stored, why, and what content is processed by the AI provider. Restrict access to the learner's profile. Scope recommendations and evidence to that profile. Provide a confirmed deletion action so the removed history no longer appears or informs future recommendations. Use synthetic data in the public demo and obtain consent before retaining or sharing pilot feedback.
- **Educational safety.** Frame an inferred misconception as provisional and link the inference to a specific response. Maintain uncertainty on ambiguous or invalid evaluations and offer another check. Validate the benchmark exercises against known answers and reasoning. Present mastery as an estimate from evidence and make corrections possible through reassessment.
- **Accessibility.** Make core teaching, assessment and graph inspection keyboard operable. Provide a readable text view of concept relationships, status and evidence. Pair visual status changes with text.
- **Reliability and traceability.** Preserve completed assessments through a new session and a retried submission. Recover from invalid AI evaluation or unavailability with a clear status and a usable next action. Keep recommendation explanations consistent with the evidence available at the decision.

## One-month scope

- **Keep.** The full two-session loop, real persisted evidence, targeted and optional checks, fresh reassessment, an inspectable prerequisite path, traceable recommendations, profile isolation and history controls, genuine live AI, and the labelled synthetic mode are central to the demo.
- **Bound the build.** Use one reviewed concept map, minimal onboarding, two supported objectives with bounded free-text goal entry, a focused set of worked examples and fresh questions, and discrete evidence states. Keep graph inspection focused on concept selection, evidence and relationship details. Run the comparative engineering evaluation separately from learner-facing functionality.
- **Defer.** Broader curricula, unrestricted custom topics, advanced analytics, scheduling, social features and other learner-facing integrations remain future scope.

## Future roadmap

- **School and curriculum.** Support school students and curriculum-based learning, including class and education board selection, a subject catalogue, subject and chapter selection, and concept navigation. Personalize teaching based on weak subjects and demonstrated proficiency.
- **Teaching and assessment.** Add open-ended text and image-based questions, multiple teaching examples on demand, more teaching formats, scheduled quizzes, marks, feedback and improvement suggestions. Expand to additional technical, university and academic subjects and open-ended custom learning paths.
- **Progress and engagement.** Add daily curiosity and discovery, revision scheduling and reminders, richer progress analytics, and mobile apps.
- **Families and peers.** Add parent monitoring, friend challenges and moderated collaborative study rooms. A future audience that includes minors will need its own privacy and educational safety review. [Long-term product context](PRODUCT_CONTEXT.md)

## Assumptions and open product decisions

- The operator's backend engineering experience grounds the primary persona. Broader demand and learning benefits remain hypotheses.
- The exact concept map, exercise content, and evidence sufficiency and freshness rules remain open. Exact storage, identity and delivery mechanisms are later lifecycle decisions.
- The functional checks define application acceptance. The approved comparative thresholds evaluate a research hypothesis about recommendations. Record and investigate missed comparative targets independently of the product's functional result. [Acceptance checks and comparison](SUCCESS_CRITERIA.md)

[Problem statement](PROBLEM_STATEMENT.md) · [User journeys](USER_JOURNEYS.md) · [Acceptance criteria and comparison protocol](SUCCESS_CRITERIA.md)
