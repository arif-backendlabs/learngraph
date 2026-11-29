# LearnGraph task dependencies

PLN-001 · Human-approved delivery dependencies. Task estimates and individual commit boundaries are in the [implementation backlog](IMPLEMENTATION_BACKLOG.md).

```mermaid
flowchart TD
    UND[UND-001 approved] --> PLN[PLN-001 plan and approval]
    PLN --> D[DES-001 design approval]
    D --> B1[BLD-001 identity and lesson entry]
    B1 --> B2[BLD-002 two-session slice]
    B2 --> PV[Protected preview and slice smoke]
    PV --> B3[BLD-003 progress and recommendations]
    PV --> B4[BLD-004 teaching and assessment]
    B3 --> B5[BLD-005 graph and history controls]
    B4 --> B5
    B4 --> B6[BLD-006 live AI]
    B5 --> B7[BLD-007 disconnected demo]
    B6 --> B7
    B7 --> B8[BLD-008 goal match and path UI]
    B8 --> T1[TST-001 functional verification]
    D --> T2[TST-002 freeze evaluation]
    T1 --> T3[TST-003 primary A/B]
    T2 --> T3
    T1 --> T4[TST-004 pilot if available]
    T3 --> R[REV-001 review approval]
    R --> DP[DEP-001 deploy and smoke]
    DP --> A[AUT-001 verified automation]
    A --> S[SUB-001 submission package]
    T3 --> T5[TST-005 optional secondary comparison]
```

The graph shows the scheduled integration and release gates. The protected preview uses an early checkpoint in the DEP-001 estimate during authorized Build work. A blocked preview triggers a checkpoint with a decision on continuing other Build work and a revised date. Final DEP-001 follows release review. BLD-008 needs the identity boundary and the recommendation/path interface from BLD-003. Its position after BLD-007 lets the operator verify onboarding in both modes. BLD-007 fixture preparation can start while live integration is blocked. The Test stage requires operator direction before TST-001 and evaluation execution. TST-002 fixture and rubric preparation can start after Design approval within an authorized stage, using synthetic data and practice cases. SUB-001 stays under the operator's submission control.

## Recommended order and critical path

- Secure Plan and Design approvals. Establish a viable route for hosting, persistence, identity, live API and disconnected demo. Prove identity and the cross-session slice on a protected preview before expanding it. Re-estimate using the actual Build and preview effort.
- Work through BLD-003 and BLD-004 in dependency order as time allows. They can be developed independently against agreed evidence and activity contracts. Graph/history and the live AI adapter can proceed independently after their respective inputs are ready. Benchmark fixture authoring, draft test cases and submission asset preparation can use otherwise idle capacity. A solo developer schedules these as alternate work.
- The proposed **release path** runs from DES-001 through the vertical slice, both feature branches, mode convergence, functional verification, primary comparison, review, deployment, automation and submission. The integration graph has two equally long branches on the critical path after the slice, BLD-004 → BLD-005 and BLD-004 → BLD-006. Each takes 11–17 h when considered in isolation. BLD-003 also feeds BLD-005 and can become critical if it slips. In practice one developer must do both branches. TST-002 joins at TST-003. Review requires the primary results or an operator decision on any unresolved evaluation blocker. The [timeline](DELIVERY_TIMELINE.md) budgets the total solo effort.
- Optional usability and the secondary comparison can follow core verification without blocking release. If they are incomplete, record the actual scope and status in the submission.

## External dependencies and fallback points

- **Vercel and release hosting.** Design checks terms, runtime support, function limits and feasibility of a deployed smoke. If the preferred setup fails, evaluate a compatible deployment or a split using an eligible backend. Human approval is required for the hosting tradeoff.
- **Hosted identity and storage.** A test environment needs two identities and a durable store. If account or quota access blocks integration, build against an agreed contract with fixtures and revisit the provider choice. P0 acceptance still needs real private persistence.
- **OpenAI API.** A server-side project and budget must support teaching, questions, evaluation and benchmark calls. Plan constrained retries, a measured run budget and isolated synthetic fixtures. A live failure can be demonstrated alongside recovery. Passing live acceptance needs observed successful calls.
- **Human checkpoints and participants.** Delay awaiting approvals consumes calendar slack. Use consenting adult participants when available and an owner walkthrough fallback for usability. Official submission dates and required artifacts are release dependencies.

[Delivery timeline](DELIVERY_TIMELINE.md) · [Risks and escalation triggers](RISK_REGISTER.md)
