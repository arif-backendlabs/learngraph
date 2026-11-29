# LearnGraph architecture decision backlog

PLN-001 · Open decisions for DES-001. Candidate technologies in the [product context](PRODUCT_CONTEXT.md#proposed-technology) are inputs. The operator approves the stack during Design. Compare a co-hosted frontend/backend on Vercel with a practical Java or other backend arrangement under the same requirements.

## Low-complexity candidates

- Evaluate a modular monolith deployed as a single frontend and backend application alongside practical alternatives. Compare time to a protected preview, provider limits and how easily the final release can reuse that path.
- Evaluate managed PostgreSQL and authentication with relational prerequisite edges. Compare authorization, durability and deletion verification, graph queries and the ongoing work needed to operate them.
- Compare existing UI and graph libraries using the required concept inspection and text equivalent. Prefer reviewed seed content and a small exercise set if the required teaching and fresh reassessment still work.
- Evaluate deterministic learning policies, a single OpenAI provider integration and an independently runnable, clearly labelled deterministic demo. Check whether the proposed layout can isolate state, bound spend and support both release paths with minimal infrastructure and operational overhead.

## Decision topics

1. **Frontend framework.** Evaluate delivery speed for forms, two-session navigation, keyboard graph inspection and deployment. Compare existing operator familiarity, integration effort and the size of the client/runtime needed for the runnable disconnected demo.
2. **Backend runtime.** Compare a co-located web runtime with a Java option that uses the operator's experience. Check deployment eligibility, startup and request budgets, API/AI SDK fit, integration tests, configuration complexity and operational handoffs. Measure a representative persistence-plus-AI request in the preferred environment if authorized during Design.
3. **Database.** Evaluate a conventional hosted store for scoped profile data, evidence queries, idempotency, transactions and confirmed deletion. Check connection limits, migrations, test setup, persistence across releases, cost and verified quota. Choose an independent storage path for synthetic mode.
4. **Authentication.** Compare minimal onboarding and dependable returning identity, ownership enforcement in server actions, session recovery, private test profiles and operating cost. Decide how reviewers enter the isolated demo without live account setup.
5. **Graph representation.** Evaluate a bounded directed concept map in static validated data or conventional relational storage. Review node and edge meaning, path determinism, cycle checks, versioning and accessibility needs. Keep learner evidence and concept relationships independently inspectable.
6. **AI integration.** Use the approved OpenAI API in live mode. Compare server-side integration approaches for structured validation, timeouts, bounded retries, answer leakage protection, safe treatment of untrusted input and sanitized metrics. Resolve model selection, exercise verification, prompt data minimization and the demo adapter's runtime independence.
7. **Learning decision engine.** Review explicit prerequisites, assessment evidence and activity/state contracts. Decide sufficiency, conflicting evidence, freshness and tie-breaking, assistance effects, skip, duplicate handling, deletion influence and reassessment. Validate the rules on realistic examples with the operator. Keep the benchmark's fixture cutoff separate from the product decision.
8. **Hosting.** Evaluate Vercel for both frontend and backend as requested. Verify account and project eligibility, permitted use, runtime options, request and build limits, deployments, network access, persistence assumptions and viable alternatives. Prove the offline entry has no dependencies on runtime hosting. Compare full cost and maintenance before the operator selects.
9. **Testing frameworks.** Compare tooling suitable for the chosen languages and runtime. Require fast policy unit tests, real storage integration, keyboard and browser journeys, disconnect controls, live smoke support and reproducible benchmark execution.
10. **Observability.** Select minimal logs and metrics for persistence failures, retries, operation latency, API usage and mode. Review identifiers and redaction to avoid recording raw learner text or credentials. Check cost and whether CI/deployment records can be linked to a revision.
11. **CI/CD.** Compare deterministic checks, secret handling, deploy previews, promotion or rollback and auditability. Decide which checks run for changes and which live smoke needs explicit configuration or credentials.

## Feasibility and cost evidence

- Record dated official provider sources and actual account constraints for terms, price, quotas, function behavior, database/identity and permitted uses. Service availability and eligibility are unverified in PLN-001.
- Estimate spend using measured or bounded input/output tokens, current rates, number of calls, retries and a contingency allowance. Cover primary comparison setup and execution, development and live release checks, and anticipated demo traffic. Check eligible free tiers first. Add storage, auth and hosting amounts separately against the combined provisional USD 20 cap and review the allocation with the operator.
- Confirm applicable budget control behavior. Enforce app-side access, limits and request bounds where suitable. Treat ChatGPT Plus and application OpenAI API billing as separate.
- Compare candidates by time to the vertical slice, P0 acceptance coverage, ongoing spend, portability, reliability and evidence/correction overhead. Record approved choice, rejected alternatives, constraints, verification and a fallback per material decision. Bring uncertain price, quota or schedule tradeoffs to the operator before committing.

[Delivery timeline](DELIVERY_TIMELINE.md) · [Implementation backlog](IMPLEMENTATION_BACKLOG.md)
