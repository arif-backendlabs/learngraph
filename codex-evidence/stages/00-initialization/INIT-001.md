# INIT-001 — Competition Initialization

- Task ID: `INIT-001`
- Lifecycle stage: Competition Initialization (preparatory)
- Date: 2026-11-29
- Actual model used, as supplied by the human operator: GPT-6.2 Sol
- Actual reasoning effort, as supplied by the human operator: Medium
- Model metadata source: Human operator
- Independent runtime verification: `NOT_RECORDED`

The human operator selected Medium reasoning effort for structured documentation, repository initialization, persistent engineering instructions and evidence framework creation. The task does not require complex algorithms or deep architectural analysis. The operator reserved higher effort for tasks with more complexity and engineering risk. [Model usage record](../../MODEL_USAGE.md)

## Objective

Initialize the LearnGraph repository documentation and the competition evidence framework. Application implementation, dependencies, external service setup and the Understand stage are outside INIT-001.

## Acceptance criteria

- Initialize the requested repository documentation and competition evidence framework.
- Provide the persistent engineering instructions in `AGENTS.md`.
- Document the competition requirements from the supplied brief and capture the complete planned product scope.
- Provide reusable evidence templates and all lifecycle directories with Markdown placeholders.
- Record the work performed and its model metadata provenance in the initialization evidence, index and model usage log.
- Leave the repository at the documentation-only initialization stage with no credential dependency.

## Codex capabilities actually used

- PowerShell and Git inspected the repository, read the supplied brief and verified documentation.
- The create-rule skill informed the persistent repository instructions.
- Workspace patch editing created the documentation, expanded the evidence framework and relocated the earlier task record.
- Web search looked for organizer confirmation of the workshop requirements.

## Files inspected

- The user-supplied INIT-001 brief attached as `Pasted text.txt`, reproduced in the original prompt section.
- The earlier `codex-evidence/INIT-001.md` and the [model usage record](../../MODEL_USAGE.md).
- The local create-rule skill instructions.

## Files created or modified

- Created the repository [instructions](../../../AGENTS.md) and [README](../../../README.md).
- Created the [competition requirements](../../../docs/COMPETITION_RULES.md), [product context](../../../docs/PRODUCT_CONTEXT.md) and [lifecycle roadmap](../../../docs/LIFECYCLE_ROADMAP.md).
- Created the Evidence Pack [README](../../README.md), [index](../../EVIDENCE_INDEX.md), [human decisions log](../../HUMAN_DECISIONS.md) and [judging guide](../../JUDGING_CRITERIA.md). Updated [model usage](../../MODEL_USAGE.md).
- Created the [task evidence](../../templates/TASK_EVIDENCE.md), [model selection](../../templates/MODEL_SELECTION.md) and [human review](../../templates/HUMAN_REVIEW.md) templates.
- Created the nine stage README files linked from the [index](../../EVIDENCE_INDEX.md) and the [screenshots README](../../screenshots/README.md).
- Moved the earlier model evidence from `codex-evidence/INIT-001.md` into this stage record and updated its references.

## Commands actually executed

- `git status --short --branch --untracked-files=all` inspected the branch and workspace.
- `rg --files --hidden -g '!**/.git/**'` listed the working files outside Git metadata.
- `Get-Content -Raw -LiteralPath` read the attached brief. `Get-Content -Raw -Encoding UTF8 -LiteralPath` read the create-rule skill. `Get-Content -Encoding UTF8 -LiteralPath` read the two existing evidence files.
- PowerShell `ReadAllText` and `AppendAllText` copied the attached brief verbatim into this record, reading it explicitly as UTF-8.
- `git -c core.quotePath=false ls-files --cached --others --exclude-standard` enumerated the file inventory for validation.
- `git diff --cached --name-only` confirmed the staging area was empty.
- PowerShell `Compare-Object`, `Resolve-Path`, `Test-Path` and text comparisons checked the requested paths, link targets, whitespace, prompt text and model provenance.

## Actual validation results

- The Git inventory matched all 24 expected Markdown files, including nine stage directories and the screenshots placeholder. Git status showed all documentation awaiting review before staging.
- All 82 relative Markdown links resolved. The authored Markdown passed the trailing whitespace check.
- The archived prompt matched the supplied brief after excluding its final line break. Both model records contained GPT-6.2 Sol, Medium effort, the human operator attribution and the unavailable runtime verification marker.
- Application tests, builds and deployments were outside the scope of this documentation-only task.

## Engineering decisions and alternatives

- Considered retaining the earlier root-level task note. Moved and expanded it in the requested stage directory to keep one task record, then updated the links from the model log and evidence index.
- Chose stage README placeholders over empty marker files so each directory can be tracked after approval and readers can find the evidence template.
- Used the supplied competition brief to document requirements. Web search did not produce primary workshop material confirming the exact stage terminology or dates.
- Kept the model metadata attributed to the human operator and the stack and MVP details open for evaluation during later stages.

## Failures and corrections

- The initial PowerShell read displayed the em dash and multiplication sign with incorrect encoding. The archived prompt was read explicitly as UTF-8.

## Human review status

- Review status: Approved on 2026-11-29 by the human operator in the chat follow-up to the UND-001 preflight.
- Approved scope includes the repository documentation structure, `AGENTS.md`, the Codex Evidence Pack structure, evidence recording templates and the initial product context as a hypothesis.
- At the time of approval, the proposed stack, final MVP scope, target audience and official lifecycle stage names were still subject to further review.
- The operator authorized a local initialization commit if the approved initialization changes were still uncommitted and authorized the start of UND-001. [Initialization decision](../../HUMAN_DECISIONS.md#init-001--2026-11-29)

## Remaining limitations

- Official workshop terminology, the workshop date and the exact deadline are pending confirmation.
- The problem hypotheses, first audience, MVP scope and stack remain open for their respective lifecycle stages.

## Git reference

- Initialization commit: `419a31ffb4010e7f4860c54811c40756dded2556` (`Repo Structuring`). It was already present when the approval was recorded.

## Original prompt

The full INIT-001 brief below was supplied as a chat attachment.

````text
# Task INIT-001 — LearnGraph Competition Initialization

## Your role

Act as my senior software engineering partner for developing LearnGraph for the GeeksforGeeks × OpenAI Build with Codex 1-Month Build Challenge.

I am the sole human developer and project owner. I retain responsibility for product decisions, architecture approvals, code reviews and submission.

## Competition requirements

Build a solo project that solves a real problem across all eight software development lifecycle stages from Understand to Automate.

Timeline: One month from the workshop date.

Required submission:
- Public GitHub repository with meaningful commit history.
- AGENTS.md.
- Codex Evidence Pack documenting lifecycle stages and models used.
- Live URL or runnable release.

Judging criteria:
- Lifecycle Coverage and Depth: 30 points.
- Codex Capability Use and Fit: 25 points.
- Model and Reasoning-Effort Discipline: 20 points.
- Working Result and Engineering Craft: 15 points.
- Problem Worth Solving and Originality: 10 points.

Use these provisional lifecycle stages until the exact workshop terminology is confirmed:

1. Understand
2. Plan
3. Design
4. Build
5. Test
6. Review
7. Deploy
8. Automate

Initialization is a preparatory task, not an additional official lifecycle stage.

## Model selection metadata

Task ID: INIT-001
Selected model: GPT-6.2 Sol
Reasoning effort: Medium
Metadata source: Human operator

Selection rationale:

Medium reasoning effort is appropriate for structured documentation, repository initialization and evidence framework creation. This task does not require complex algorithm design or deep architectural reasoning. Higher reasoning effort will be reserved for tasks with greater complexity and engineering risk.

Record this as human-provided metadata, not independently verified runtime metadata.

## Product identity

Product name: LearnGraph

Tagline: Don't just get answers. Build understanding.

LearnGraph is a universal AI-powered adaptive learning platform that combines a traditional tutor application with a personalized knowledge graph and an adaptive learning engine.

## Problem statement

Learners often receive explanations from AI tutors without understanding the underlying concepts.

When learners struggle, existing conversational experiences may repeatedly explain the same topic without identifying missing prerequisite knowledge or incorrect mental models.

Learners also lack reliable evidence of whether they can independently apply what they have learned.

These are initial problem hypotheses to investigate during the Understand stage, not validated research findings.

## Product vision

LearnGraph should identify what a learner does not understand, discover prerequisite knowledge gaps, adapt teaching strategies, reassess understanding and maintain an evolving personalized knowledge graph.

## Target audience

- School students.
- University students.
- Software engineers.
- Working professionals.
- Independent learners.

## Complete product requirements

### Learner onboarding

- Authentication and registration.
- Learner type.
- Learning objectives.
- Preferred learning language.
- Existing proficiency.
- Preferred teaching approach.
- Daily learning goals.
- Class and education board when applicable.
- Weak subjects.

### Curriculum and learning paths

- Subject catalogue.
- Chapter selection.
- Concept selection.
- Custom learning topics.
- AI-generated personalized learning paths.
- Prerequisite knowledge graphs.
- Graph-based learning recommendations.

### Interactive classroom

- Structured educational cards.
- Concept explanations.
- Real-world analogies.
- Visual explanations.
- Step-by-step explanations.
- Practical examples.
- Up to five examples on demand.
- Teach me differently functionality.
- Simplify explanation.
- Explain in depth.
- Guided hints.
- Text-based AI questions.
- Image-based AI questions.

### Assessments

- Diagnostic assessments.
- Multiple-choice questions.
- Descriptive questions.
- Application questions.
- Explain-it-back exercises.
- Scheduled quizzes.
- Assessment marks.
- Feedback and recommendations.

### Adaptive learning engine

- Misconception detection.
- Missing prerequisite identification.
- Prerequisite graph traversal.
- Adaptive teaching strategy selection.
- Targeted remediation.
- Reassessment using different questions.
- Evidence-based mastery calculation.
- Mastery confidence and evidence coverage.
- Learning session state management.
- Personalized next-action recommendations.

### Progress and engagement

- Interactive personalized knowledge graph.
- Learning history.
- Weak concepts.
- Mastered concepts.
- Assessment performance.
- Revision recommendations.
- Scheduled revision.
- Daily curiosity content.

### Future features

- Parent monitoring with appropriate consent.
- Friend quiz challenges.
- Moderated collaborative study rooms.
- Mobile applications.

## Core product differentiator

AI generates educational content and structured evaluation suggestions.

A deterministic backend learning engine controls prerequisite traversal, mastery calculations, learning decisions, state transitions and persistence.

The AI suggests. The learning engine decides.

The competition MVP must prioritize a complete adaptive learning journey rather than superficial implementation of every feature.

## Proposed technology stack

- Next.js App Router.
- Strict TypeScript.
- Tailwind CSS.
- shadcn/ui.
- Next.js Route Handlers for backend REST APIs.
- Supabase PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Drizzle ORM.
- Zod.
- React Flow.
- Recharts.
- OpenAI Responses API.
- Vitest.
- Playwright.
- GitHub Actions.
- Vercel for frontend and backend deployment.

Prefer a modular monolith and free-tier infrastructure.

Avoid unnecessary microservices, Kafka, Redis, Kubernetes and dedicated graph databases.

Support live AI execution, validated public educational content caching and explicitly labelled offline demo mode.

All technology choices are proposals requiring evaluation during the Design stage.

## Current task scope

Initialize the repository documentation and competition evidence framework.

Do not implement application features.
Do not initialize the Next.js application yet.
Do not install unnecessary dependencies.
Do not configure external services.
Do not advance to the Understand stage.

First inspect the existing repository and preserve valid existing files.

Create the following structure:

AGENTS.md
README.md

docs/
- COMPETITION_RULES.md
- PRODUCT_CONTEXT.md
- LIFECYCLE_ROADMAP.md

codex-evidence/
- README.md
- EVIDENCE_INDEX.md
- MODEL_USAGE.md
- HUMAN_DECISIONS.md
- JUDGING_CRITERIA.md

codex-evidence/templates/
- TASK_EVIDENCE.md
- MODEL_SELECTION.md
- HUMAN_REVIEW.md

codex-evidence/stages/
- 00-initialization/
- 01-understand/
- 02-plan/
- 03-design/
- 04-build/
- 05-test/
- 06-review/
- 07-deploy/
- 08-automate/

codex-evidence/screenshots/

Ensure empty directories contain a tracked README or placeholder.

## Persistent AGENTS.md instructions

For every substantial task:

1. Read AGENTS.md and relevant project documentation.
2. Identify the lifecycle stage and task ID.
3. Inspect the existing repository.
4. Define scope and acceptance criteria.
5. Identify risks and unresolved decisions.
6. Execute only the approved scope.
7. Run appropriate validation.
8. Inspect the resulting changes.
9. Update the Codex Evidence Pack.
10. Present changes for human review.
11. Prepare a meaningful Git commit after approval.

Additional rules:

- Never fabricate evidence.
- Never invent model names or reasoning effort.
- Never claim tests passed unless they were executed successfully.
- Never fabricate deployment results.
- Never invent human feedback or approvals.
- Never manufacture Git history.
- Never expose credentials or private reasoning traces.
- Never commit API keys or secrets.
- Never proceed automatically to another lifecycle stage.
- Preserve authentic incremental development history.
- Distinguish proposed functionality from implemented functionality.
- Document assumptions and limitations.
- Ask the human operator when important decisions require approval.

## Evidence recording requirements

Every substantial task must have an evidence record containing:

- Task ID.
- Lifecycle stage.
- Date.
- Original prompt.
- Objective.
- Acceptance criteria.
- Actual model used.
- Actual reasoning effort.
- Model metadata source.
- Model selection rationale.
- Codex capabilities actually used.
- Files inspected.
- Files created or modified.
- Commands actually executed.
- Actual validation results.
- Important engineering decisions.
- Alternatives considered.
- Genuine failures and corrections, if any.
- Human review status.
- Remaining limitations.
- Git commit or pull request reference.

Use PENDING_HUMAN_INPUT or NOT_RECORDED for unavailable information.

Do not generate fictional evidence for future stages.

Record the initialization task evidence under codex-evidence/stages/00-initialization/.

Update EVIDENCE_INDEX.md and MODEL_USAGE.md.

## Acceptance criteria

- Repository documentation is initialized.
- AGENTS.md contains persistent engineering instructions.
- Competition rules are accurately documented.
- Product context includes all planned features.
- Evidence templates are reusable.
- All lifecycle directories are present.
- Initialization evidence reflects actual work performed.
- No application code has been implemented.
- No external service credentials are required.

## Completion report

Provide:

1. Summary of work completed.
2. Files created or modified.
3. Commands executed.
4. Validation results.
5. Assumptions and unresolved decisions.
6. Evidence Pack status.
7. Suggested Git commit message.
8. Recommended next task.

Stop after initialization and wait for my review.
````
