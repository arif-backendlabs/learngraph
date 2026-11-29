# Model usage evidence

## INIT-001 — Competition Initialization

- Task ID: `INIT-001`
- Lifecycle stage: Competition Initialization
- Date: 2026-11-29
- Selected model: GPT-6.2 Sol
- Reasoning effort: Medium
- Selection and metadata source: Human operator
- Independent runtime verification: `NOT_RECORDED`

The human operator supplied this selection rationale in the initial model evidence request.

Medium reasoning effort is appropriate for repository initialization, structured documentation, persistent engineering instructions and evidence framework creation. This task does not require complex algorithm design or deep architectural analysis. Higher reasoning effort will be reserved for tasks where complexity and engineering risk justify it.

The full initialization brief restates the rationale and is preserved in the [initialization task evidence](stages/00-initialization/INIT-001.md). This log records selections for work performed. Recommendations for future tasks belong in planning material.

## UND-001 — Understand the LearnGraph Problem

- Task ID: `UND-001`
- Lifecycle stage: Understand
- Date: 2026-11-29
- Selected model: GPT-6.2 Sol
- Reasoning effort: High
- Selection and metadata source: Human operator
- Independent runtime verification: `NOT_RECORDED`

The operator selected High reasoning effort to analyze ambiguous requirements, challenge product assumptions, evaluate alternatives, identify meaningful differentiation and establish measurable success criteria. [Discovery brief and task evidence](stages/01-understand/UND-001.md)

## PLN-001 — Plan the LearnGraph implementation

- Task ID: `PLN-001`
- Lifecycle stage: Plan
- Date: 2026-11-29
- Selected model: GPT-6.2 Sol
- Reasoning effort: Medium
- Selection and metadata source: Human operator
- Independent runtime verification: `NOT_RECORDED`

The operator selected Medium for structured project decomposition, prioritization, dependency management and delivery planning from approved requirements. [Planning brief and task evidence](stages/02-plan/PLN-001.md)

## DES-001 — Design the LearnGraph architecture

- Task ID: `DES-001`
- Lifecycle stage: Design
- Date: 2026-11-29
- Selected model: GPT-6.2 Sol
- Reasoning effort: High
- Selection and metadata source: Human operator, DES-001 brief
- Independent runtime verification: `NOT_RECORDED`

The operator specified High reasoning effort for the downstream consequences of architectural decisions, data modelling, security boundaries, learning algorithms and deployment constraints. [Design brief and task evidence](stages/03-design/DES-001.md)

## BLD-001 — Private identity and first lesson entry

- Task ID: `BLD-001`
- Lifecycle stage: Build
- Date: 2026-11-29
- Actual model and reasoning effort, per operator report: GPT-6.2 Sol, Medium
- Selection and metadata source: Human operator, BLD-001 brief
- Independent runtime verification: `NOT_RECORDED`

The operator selected Medium for a bounded implementation with approved architecture, requirements and acceptance criteria. [Build brief and task evidence](stages/04-build/BLD-001.md)

## BLD-002 — Persist a response and resume in caching

- Task ID: `BLD-002`
- Lifecycle stage: Build
- Date: 2026-11-29
- Actual model and reasoning effort, per operator report: GPT-6.2 Sol, High
- Selection and metadata source: Human operator, BLD-002 brief
- Independent runtime verification: `NOT_RECORDED`

The operator selected High for persistence, deterministic recommendations, cross-session state, transactions, idempotency and learner isolation. [Build brief and task evidence](stages/04-build/BLD-002.md)

The task also covered managed verification, resumption after a reported usage-limit interruption, the resume-link correction, and approved finalization. Separate model or reasoning selections and independent runtime metadata for those follow-ups are `NOT_RECORDED`. [Final task evidence](stages/04-build/BLD-002.md#final-human-approval-and-completion)

## UX-001A — Ocean of Knowledge Visual Experience Design

- Task ID: `UX-001A`
- Lifecycle stage: Design, bounded visual proposal during Build
- Date: 2026-11-29
- Actual model and reasoning effort, per operator report: GPT-6.2 Sol, High
- Selection and metadata source: Human operator, UX-001A brief
- Independent runtime verification: `NOT_RECORDED`

The work reconciled visual design, accessibility, the existing learning and session behavior, and the approved delivery plan. The operator's rationale for the model and effort selection is `NOT_RECORDED`. [Design brief and task evidence](stages/03-design/UX-001A.md)

Finalization recorded the operator's design approval and revised capacity. A separate model or effort selection for this follow-up and independent runtime metadata are `NOT_RECORDED`. [Approval and capacity decision](HUMAN_DECISIONS.md#ux-001a-final-human-approval-and-capacity-revision--2026-11-29)

## DEP-001 — Protected hosted preview preparation

- Date: 2026-11-29
- Model metadata: GPT-6 family per session developer context. The exact model variant and reasoning effort are `NOT_RECORDED`.
- Selection rationale: `NOT_RECORDED`.
- Work recorded: provider documentation review, local build validation and read-only managed database checks. [Task evidence](stages/04-build/DEP-001.md)
- Authorized follow-up: implemented hosted TLS, added focused tests, ran local validation and verified managed TLS. Separate exact model and effort metadata remain `NOT_RECORDED`. [Implementation evidence](stages/04-build/DEP-001.md#hosted-runtime-implementation)
- Dedicated reviews: the Codex CLI runtime reported `gpt-6.2-sol` with medium reasoning in a read-only sandbox for the original uncommitted review and the repeat after remediation. [Original review](stages/04-build/DEP-001.md#hosted-tls-security-and-code-review) · [Remediation and repeat review](stages/04-build/DEP-001.md#review-finding-remediation)
- Final integration harness review: Codex CLI `0.171.0-alpha.13.2` reported `gpt-6.2-sol` with medium reasoning for both the interrupted read-only run and the completed retry. Exact model variant and effort for implementation and supplemental review are `NOT_RECORDED`. [Interruption and review results](stages/04-build/DEP-001.md#final-integration-harness-remediation)
- Browser harness remediation: the dedicated initial and final read-only reviews reported `gpt-6.2-sol`, medium reasoning and Codex CLI `0.171.0-alpha.13.2`. Exact model variant and effort for implementation are `NOT_RECORDED`. [Browser review evidence](stages/04-build/DEP-001.md#browser-harness-remediation)
- Preview runbook remediation: the focused Codex CLI review headers reported `gpt-6.2-sol`, medium reasoning and read-only sandbox. Exact editing and supplemental review model variant and effort are `NOT_RECORDED`. [Runbook review evidence](stages/04-build/DEP-001.md#preview-runbook-remediation)

## UX-001B — Ocean of Knowledge detailed UI design

- Task ID: `UX-001B`
- Lifecycle stage: Design, bounded documentation during Build
- Date: 2026-11-30
- Model metadata: GPT-6 family per session developer context. The exact model variant and reasoning effort are `NOT_RECORDED`.
- Operator selection and rationale: `NOT_RECORDED`.
- Work recorded: repository and artwork inspection, specification drafting, official references, solid-color contrast calculation and documentation consistency checks. [Task evidence](stages/03-design/UX-001B.md)
- Finalization recorded the operator's approval, checked the documentation and Git scope, and prepared the authorized local commit. Model metadata for finalization is GPT-6 family per session developer context. The exact model variant, reasoning effort and operator selection are `NOT_RECORDED`. [Finalization evidence](stages/03-design/UX-001B.md#final-human-approval-and-finalization)
