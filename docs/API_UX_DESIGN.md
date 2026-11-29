# API contracts and learner experience

DES-001 · Interface and wireframes for implementation.

## Transport and shared types

Use same-origin JSON under `/api/v1`. Validate route IDs, body and query with strict Zod schemas. Reject unknown keys, including learner IDs and mode overrides, invalid UUIDs or slugs, unsupported content types and bodies over 16 KiB. Use 250 characters for goal text, 500 for an answer, 1,200 for reasoning and 250 for a challenge note. Trim and validate before deriving canonical idempotency digests. Reasoning may be empty for evaluation as uncertain. Use visible field errors. Identity and mode come from the verified session. Require same-origin browser mutations, set private responses to `no-store` and escape rendered text. Keep persistence internals and secrets server-side. Include the reviewed solution only in feedback after the assessment is submitted.

Success responses contain `{data, requestId}`. Errors contain `{error:{code,message,fieldErrors?,retryable},requestId}`. Use 400 for bad IDs/body/query, 401 for missing/invalid identity, 403 for CSRF, mode or live access restrictions, 404 for absent or unowned resources, 409 for mismatched idempotency or stale session, 412 for stale history epoch, 413 for oversized bodies, 415 for non-JSON bodies, 422 for well-formed invalid transitions, 428 for missing required preconditions, 429 with bounded retry advice for rate limits, and 503 for temporarily unavailable required services. Use 202 and `Retry-After` for an in-progress operation. Return a non-retryable `AI_BUDGET_EXHAUSTED` code and reviewed recovery rather than asking the learner to keep retrying. Terminal assessment uncertainty is valid feedback on a completed submission.

```text
Mode = live | demo
Profile = {mode, adultAcknowledged, preference, historyVersion}
Objective = {slug, title, summary}
Session = {id, objective, mode, step, revision, lifecycle, path, nextActivity}
Activity = {id, kind, targetConcept, reasonCode, reason, conceptPath,
            evidenceIds, optional, controls}
Question = {id, concept, prompt, purpose, requiresReasoning, helpUsed, source}
Evidence = {id, concept, objective, sessionId, questionId, prompt, result, reasoning,
            resultVerdict, reasoningVerdict, assistance, assessedAt, source,
            uncertainty, misconception?, disputed}
ConceptState = {slug, label, status, verificationRecommended, evidenceIds}
Graph = {catalogVersion, nodes:ConceptState[], edges, selectedDecision?}
Feedback = {attemptId, status, resultVerdict, reasoningVerdict, assisted,
            feedbackText, reviewedSolution?, evidenceIds, nextActivity}
```

- `source` is `reviewed | openai | deterministic-demo` and is distinct from session mode. In-progress feedback exposes status and attempt ID only.
- A private learning mutation carries `If-Match` with the profile history version supplied by bootstrap. Commands and assessment submissions also carry the last observed session revision. Use a UUID `Idempotency-Key` on session creation, commands and submissions. Replay a completed key only for the same principal, scope and body. Resolve uniqueness by issued question for assessments. The view refreshes on stale revision and renders after a deletion only in a new epoch.
- Cursors are bounded opaque encodings of the stable `(timestamp, UUID)` seek key. Reads remain scoped to the principal. Default page size is 20, max 50.

## Endpoints

The auth routes manage Supabase OAuth and synthetic entry outside the resource API. GET requests never consume a verification offer or advance state.

| Method and path | Auth, input and ownership | Output, errors and replay |
| --- | --- | --- |
| `POST /auth/live` · `GET /auth/callback` | Same-origin start with allowlisted preview/production redirect. OAuth callback uses PKCE, validates code and exchanges with Supabase. Reject unexpected callback targets, linked demo identities and unapproved paid access. | Redirect to onboarding, returning classroom entry or access-pending. OAuth failure returns to a safe, labelled retry screen. State-changing initiation uses the CSRF check. |
| `POST /auth/demo` · `POST /auth/sign-out` | Same-origin. Demo start accepts hosted CAPTCHA token where enabled or initializes a local synthetic context. Refuse a switch with another active mode until sign-out. Sign-out invalidates local application cookie context. | Redirect to the requested mode entry. Repeat demo start with a valid demo cookie reuses that profile. Invalid CAPTCHA, service or session state yields safe recovery. |
| `GET /api/v1/bootstrap` | Verified identity, learning profile may be absent. No body/query. | `{mode,profile:Profile|null,objectives:Objective[],liveAccess}`. Used for onboarding and selection. 401/403 where applicable. |
| `PUT /api/v1/profile` | Verified identity. Body `{adultAcknowledged?,preference}`. Require explicit adult acknowledgement on first live setup and accepted enum. Managed mode is immutable. Ignore no fields. | `Profile`, with stable history version until deletion. Identical values are a no-op. 403 ineligible, 422 invalid acknowledgement. |
| `POST /api/v1/goals/match` | Owned onboarded profile. Body `{goal}`. Compare normalized aliases with reviewed candidates, no persistence or AI. | `{match:Objective|null,choices:Objective[]}`. Ambiguous and out-of-scope text get choices with no selected match. Learner confirms before session creation. |
| `POST /api/v1/sessions` | Owned onboarded profile, history version and idempotency key. Body `{objectiveSlug}` from approved catalog. Do not store the raw goal. | 201 with `Session`, 200 for an existing receipt, 409 for changed payload, 412 for old epoch, 422 for unsupported objective. Persist and consume the optional initial offer only once in the creation transaction. |
| `GET /api/v1/sessions/{id}` | Owner-scoped UUID. No body/query. | `{session:Session,lesson?,question?:Question,feedback?:Feedback}`. This is also the next activity and feedback refresh API. Derive the current scoped projection if a stored reason is stale. Any new offer or durable decision change is made by a mutation. Pending assessment shows known state without revealing a solution. |
| `POST /api/v1/sessions/{id}/activities` | Owned session and current epoch/revision, idempotency key. Body `{revision,action,activityId?,questionId?,evidenceId?}`, discriminated by action. Commands include direct, guided, alternate, take-offer, skip, continue, request-check, request-reassessment, hint and close. Validate referenced offer, question or evidence is eligible and owned. | `{session,lesson?,question?,help?}`, 202 when pending, 404 foreign object, 409/422 for stale or illegal state. Record assistance before returning a reviewed hint without the answer key. Replay the same content/issuance receipt when still valid. |
| `POST /api/v1/sessions/{id}/assessments` | Owned active question within session. Epoch, revision and key required. Body `{revision,questionId,result,reasoning}`. Accept typed text/checked normalized fields as strings. Check payload hash per issued question and snapshot help server-side. | 201 `Feedback`, 200 identical finished replay or 202 pending. 409 on changed body or state, 404 unowned refs. A terminal uncertain judgment completes once, with a fresh reassessment option. A retry or follow-up GET makes the same committed assessment available. |
| `GET /api/v1/sessions/{id}/graph` | Owned session. Optional validated `concept` from its catalog, plus evidence cursor if used. | `{graph:Graph,selectedConcept?,evidencePage?}`. Text and diagram use identical nodes and relationships. 404 on unowned session/unknown concept. |
| `GET /api/v1/history` | Owned onboarded profile. Optional `view=sessions\|evidence`, `cursor`, `limit` and `concept` for evidence only. | `{items,nextCursor,historyVersion}`. Sessions are summaries, evidence includes cited response and verdicts. Empty history returns 200 with an empty list. |
| `POST /api/v1/evidence/{id}/challenge` | Owned evidence UUID and current history version. Body `{note?}`. | `{id,disputed:true,evidenceRevision}`. Repeat the already-recorded challenge as a no-op. Trigger new projections and offer fresh reassessment from the current lesson. 404 if inaccessible. |
| `DELETE /api/v1/history` | Owned onboarded profile. Current `If-Match` with body `{confirm:true}`. | `{cleared:true,historyVersion}` after commit. A same-token replay cannot delete later activity. Expect 412 for obsolete tokens and 428 without a precondition. |
| `GET /api/health` | Public, no body/query. | 200 `{status:"ok"}` for process liveness. No configuration, version or dependency detail. Check database and OpenAI readiness through authorized protected smokes. |

Example request against a synthetic distributed caching session:

```http
POST /api/v1/sessions/25be85ec-8394-4602-b2e4-4921e507f7ef/assessments
Content-Type: application/json
If-Match: "history-0"
Idempotency-Key: 92d32685-75d7-472c-b651-9d632076e13c

{"revision":3,"questionId":"56d44ce8-b386-4a58-8f59-e7c5ff86325d","result":"0, 5, 90","reasoning":"Node 5 now owns the interval after 70 through 5, crossing zero."}
```

```json
{
  "data": {
    "attemptId": "11056799-2253-4b38-a528-822ee409a5a1",
    "status": "completed",
    "resultVerdict": "correct",
    "reasoningVerdict": "correct",
    "assisted": false,
    "feedbackText": "Your key set and clockwise interval are both correct.",
    "evidenceIds": ["d17a00de-80be-40c9-b047-224829d0f11e"],
    "nextActivity": {
      "id": "6640cd19-3b20-4d3e-a0ad-3aa26449e3d0",
      "kind": "continue",
      "targetConcept": "cache-change",
      "reasonCode": "verification-completed",
      "reason": "You applied wraparound to the new cache node. Continue to the caching lesson.",
      "conceptPath": ["cache-change", "cache-assignment", "ownership", "traversal", "wraparound"],
      "evidenceIds": ["d17a00de-80be-40c9-b047-224829d0f11e"],
      "optional": false,
      "controls": ["continue", "inspect-evidence"]
    }
  },
  "requestId": "0c185129-b1d7-44e5-9788-4cf07543c3c7"
}
```

The evidence ID in this example represents the stored wraparound dimension, with no second successful family implied. A missing-evidence offer would use reason code `relevant-unassessed`, the reviewed mandatory path and `evidenceIds: []`. An unowned object returns the same 404 body as an absent record.

## Responsive wireframes

Use a shared header with LearnGraph, Learn and Progress navigation, a visible mode label and account or demo-session controls. Use a content canvas of up to 1120 px with readable prose lines. Below 768 px, stack side panels after primary content, move the graph to a tabbed detail section and keep controls full-width where useful. Tab order follows visual order. Use native forms, inline errors, status text, visible focus indicators and live-region updates. Target readable contrast and 44 px primary controls. Keep lesson, feedback and graph navigation accessible with keyboard alone.

```text
1 LANDING                 desktop                          narrow
┌ LearnGraph ──────────────────────────────┐             LearnGraph
│ Learn consistent hashing and caching    │             Same heading and intro
│ [Sign in for Live AI] [Try synthetic demo]│             [Sign in for Live AI]
│ Two objectives and a short privacy link │             [Try synthetic demo]
└─────────────────────────────────────────┘

2 ONBOARDING
┌ Live AI ─────────────────────────────────┐             Mode, then form
│ Set up your private learning profile     │             [18+ acknowledgement]
│ [ ] I am 18 or older                      │             ( ) Direct  ( ) Guided
│ ( ) Direct explanation   ( ) Guided       │             What is stored and sent
│ What is saved and sent to OpenAI [Start]  │             [Start learning]
└───────────────────────────────────────────┘

3 OBJECTIVE SELECTION
┌ Choose what to learn ─────────────────────┐             Stack objective choices
│ [Consistent hashing] [Distributed caching]│             State and goal match
│ Or enter a goal [________________] [Match]│             [Confirm and start]
│ Supported match + path preview [Start]    │
└───────────────────────────────────────────┘

4 INTERACTIVE CLASSROOM
┌ Consistent hashing ───────────────────────┐             Mode → lesson → actions
│ Lesson and numeric walkthrough │ Path     │             Optional check and Skip
│ [Teach differently] [Request a check]     │             Expandable Path
│ Optional check [Try] [Skip and continue]   │
└───────────────────────────────────────────┘

5 ASSESSMENT AND FEEDBACK
┌ Fresh application ────────────────────────┐             Prompt → answer → reasoning
│ Question prompt [Hint]                    │             [Submit]
│ Result [____] Reasoning [______________]   │             Result and reasoning verdicts
│ [Submit] [Continue]                        │             Evidence and next action
│ Result verdict | Reasoning verdict         │
│ Help marker · evidence · [Try a fresh item]│
└───────────────────────────────────────────┘

6 KNOWLEDGE GRAPH AND EVIDENCE
┌ Your knowledge graph ─────────────────────┐             [Text] [Diagram]
│ [Diagram] [Text relationships] │ Wraparound│             Selected concept details
│ Select a concept               │ Status    │             Status and cited response
│ Path from the current lesson    │ Evidence  │             [Flag inference]
│                                │ [Flag]    │
└───────────────────────────────────────────┘

7 PROGRESS AND HISTORY
┌ Your learning history ────────────────────┐             Recent sessions and evidence
│ [Sessions] [Evidence]       [Clear history]│             [Clear history] at bottom
│ Recent objectives · statuses and dates    │             Confirmation in a modal
│ Select item for result, reasoning and help│
└───────────────────────────────────────────┘

8 RETURNING LEARNER RECOMMENDATION
┌ Distributed caching · new session ────────┐             Suggested action and reason
│ Optional wraparound check                  │             [Try the check]
│ Earlier result was right; reasoning missing│             [Skip and continue]
│ [Inspect earlier answer and path]          │             [Inspect evidence]
│ [Try check] [Skip and continue]            │
└───────────────────────────────────────────┘
```

### Interaction and state details

1. **Landing.** Live sign-in goes through GitHub and shows access-pending, cancelled or retry states. Demo is an independent primary action. The hosted demo uses a synthetic profile. Provide runnable entry instructions for the disconnected package.
2. **Onboarding.** Explain saved objective, responses, reasoning, help and progress, provider use and deletion. Demo displays “Deterministic demo · synthetic profile” and bypasses collection of account details. Live proposes a preference and requires adult acknowledgement. Returning profiles skip setup.
3. **Objectives.** Show title, one-sentence fit and known statuses. Free text only suggests a supported match. An unmatched goal shows both choices and keeps the input editable. Starting a second objective opens a distinct session.
4. **Classroom.** Direct proceeds to explanation, Guided uses one numerical example. Present Teach differently, Hint when relevant, and Request a check. If a diagnostic would alter the next step, show the specific uncertainty and an immediately available skip. Close navigates to progress with saved evidence.
5. **Assessment.** Keep fields and idempotency key during submission and transient retries. Display grading progress using a polite status message and disable duplicate submits. Record help when the learner requests a hint. Show the reviewed solution in feedback after submission. Separate result and reasoning feedback, include uncertain and assisted labels, focus the feedback heading on completion and offer a fresh item or Continue.
6. **Graph.** Default to Text on compact screens. Shared selection synchronizes concept and relationship details. Tab and Enter reach the same details as clicking. Evidence links open the original question and response, with a provisional misconception and validated excerpt if supported. Flagging an inference marks it disputed and refreshes the concept. A fresh assessment updates both views.
7. **History.** Empty state points to the two lessons. Paginate with Load more and stable focus. Clear history uses a confirmation dialog describing removal, supports cancel, and returns focus to objective selection on success. If deletion fails, keep the view and display retry. Do not optimistically erase confirmed history.
8. **Cross-session card.** Show earlier reason, supported steps and a labelled prerequisite path, with one optional check and Continue. If evidence is sufficient, give a single Continue action and an inspection link to its support. An unrelated gap stays inspectable without interrupting the learner.

Use compact loading text/skeletons for protected reads, meaningful empty states, inline validation near the relevant controls and a consistent retry action that preserves entered content when safe. If live inference fails, label reviewed content accurately and offer Retry or explicit demo sign-in. Remove stale feedback and draft state after successful history deletion or a profile switch. [Approved journey](USER_JOURNEYS.md) · [Accessibility acceptance](SUCCESS_CRITERIA.md#mvp-acceptance-criteria)
