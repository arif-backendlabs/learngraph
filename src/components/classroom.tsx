"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type { ActivityInput, Evidence, Feedback, Question, Verdict } from "@/domain/learning/assessment";
import type { Activity, Lesson, Preference, Session } from "@/domain/learning/entry";
import { HashRing } from "./hash-ring";
import { Button } from "./ui/button";

type View = {
  session: Session;
  lesson: Lesson;
  question?: Question;
  feedback?: Feedback;
  recommendation?: Activity;
  evidence: Evidence[];
  help?: { hint: string };
};
type Command = ActivityInput extends infer Input ? Input extends ActivityInput ? Omit<Input, "revision"> : never : never;
type FieldErrors = Record<string, string[] | undefined>;

class RequestError extends Error {
  constructor(message: string, readonly fields: FieldErrors, readonly stale: boolean) { super(message); }
}

async function responseData<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) {
    throw new RequestError(payload?.error?.message ?? "LearnGraph is temporarily unavailable. Try again.",
      payload?.error?.fieldErrors ?? {}, response.status === 409 || response.status === 412);
  }
  return payload.data;
}

const labels: Record<string, string> = {
  "cache-change": "Cache-node addition or removal",
  "cache-assignment": "Cache-node assignment",
  ownership: "Key ownership",
  traversal: "Clockwise ring traversal",
  wraparound: "Wraparound",
};
const verdictLabels: Record<Verdict, string> = {
  correct: "Correct", incorrect: "Incorrect", partial: "Partial", ambiguous: "Uncertain",
};
const assessmentDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const subscribeToTime = () => () => undefined;

function SavedTime({ value }: { value: string }) {
  const text = useSyncExternalStore(subscribeToTime, () => assessmentDate.format(new Date(value)),
    () => `${value.slice(0, 10)} ${value.slice(11, 16)} UTC`);
  return <time dateTime={value}>{text}</time>;
}

function SavedEvidence({ records }: { records: Evidence[] }) {
  if (!records.length) return null;
  return <details className="disclosure evidence-details">
    <summary>{records.length === 1 ? "View saved assessment" : "View saved assessments"}</summary>
    {records.map((record) => <section className="saved-assessment" key={record.id}>
      <h3>{record.objective === "consistent-hashing" ? "Consistent hashing" : "Distributed caching"} · {labels[record.concept] ?? record.concept}</h3>
      <p>{record.prompt}</p>
      <dl className="assessment-facts">
        <dt>Answer</dt><dd>{record.result}</dd>
        <dt>Reasoning</dt><dd>{record.reasoning || "No explanation submitted"}</dd>
        <dt>Evaluation</dt><dd>{verdictLabels[record.resultVerdict]} result · {verdictLabels[record.reasoningVerdict]} reasoning</dd>
        <dt>Assistance</dt><dd>{record.assistance ? "Used a reviewed hint" : "Unaided"}</dd>
        <dt>Saved on</dt><dd><SavedTime value={record.assessedAt} /></dd>
        {record.misconception && <><dt>Possible misconception</dt><dd>Closest-node rule · “{record.misconception.excerpt}”</dd></>}
      </dl>
      <Link href={`/learn/sessions/${record.sessionId}`} prefetch={false}>Open source session</Link>
    </section>)}
  </details>;
}

export function ClassroomView({ initial, historyVersion, preference, archivedEntry }: {
  initial: View; historyVersion: string; preference: Preference; archivedEntry: boolean;
}) {
  const [view, setView] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<RequestError>();
  const [focus, setFocus] = useState<"question" | "feedback" | "lesson">();
  const heading = useRef<HTMLHeadingElement>(null);
  const lastOperation = useRef<{ contents: string; key: string }>(null);
  const inFlight = useRef(false);
  const { session, lesson, recommendation, question, feedback, evidence, help } = view;
  const hashing = session.objective.slug === "consistent-hashing";
  const active = session.lifecycle === "active";
  const askVerification = active && session.nextActivity.kind === "verification";
  const endpoint = `/api/v1/sessions/${session.id}`;

  useEffect(() => {
    if (focus) heading.current?.focus();
  }, [focus]);

  async function mutate(path: "activities" | "assessments", body: object, nextFocus?: typeof focus, close = false) {
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError(undefined);
    const contents = JSON.stringify({ revision: session.revision, ...body });
    try {
      if (lastOperation.current?.contents !== contents) lastOperation.current = { contents, key: crypto.randomUUID() };
      const response = await fetch(`${endpoint}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "If-Match": historyVersion, "Idempotency-Key": lastOperation.current.key },
        body: contents,
      });
      if (path === "assessments") await responseData<Feedback>(response);
      const next = await responseData<View>(path === "activities" ? response : await fetch(endpoint, { cache: "no-store" }));
      if (close) {
        window.location.assign("/learn");
        return;
      }
      setView(next);
      setFocus(nextFocus);
      lastOperation.current = null;
    } catch (cause) {
      setError(cause instanceof RequestError ? cause : new RequestError("Try again to load the latest session state.", {}, false));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function command(body: Command, nextFocus?: typeof focus) {
    return mutate("activities", body, nextFocus, body.action === "close");
  }

  function assess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question) return;
    const data = new FormData(event.currentTarget);
    void mutate("assessments", { questionId: question.id, result: data.get("result"), reasoning: data.get("reasoning") }, "feedback");
  }

  return <>
    <Link className="back-link" href="/learn">All objectives</Link>
    <div className="classroom">
      <article>
        <p className="eyebrow">{session.objective.title} <span aria-hidden="true">·</span> Reviewed lesson</p>
        <h1 id="lesson" tabIndex={-1} ref={focus === "lesson" ? heading : undefined}>
          {askVerification ? "Check wraparound before caching" : lesson.title}
        </h1>
        {!active && <p className="intro">This session has ended. You can still review its saved work.</p>}
        {archivedEntry && <p className="learning-note">Start a new Consistent hashing session to save an assessment.</p>}
        {recommendation && !question && !feedback &&
          (askVerification || recommendation.reasonCode === "prerequisite-supported" || recommendation.reasonCode === "verification-unavailable") &&
          <section className="panel learning-card" aria-label="Prerequisite recommendation">
            <p>{recommendation.reason}</p>
            <p className="prerequisite-path"><strong>Prerequisite path</strong><br />
              {recommendation.conceptPath.map((concept) => labels[concept] ?? concept).join(" → ")}</p>
            <SavedEvidence records={evidence.filter(({ id }) => recommendation.evidenceIds.includes(id))} />
            {askVerification && <>
              <p className="learning-note">The check is optional. You can continue directly to the lesson.</p>
              <div className="learning-actions">
                <Button disabled={pending} onClick={() => command({ action: "skip", activityId: recommendation.id }, "lesson")}>Continue to caching</Button>
                <Button disabled={pending} variant="quiet" onClick={() => command({ action: "take-offer", activityId: recommendation.id }, "question")}>Try the wraparound check</Button>
              </div>
            </>}
          </section>}
        {!askVerification && (!question || !active) && <>
          <p className="intro">{lesson.summary}</p>
          <details className="disclosure" open={preference === "guided"}>
            <summary>Worked example</summary>
            <p>{lesson.example.introduction}</p>
            <ol>{lesson.example.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </details>
          <details className="disclosure">
            <summary>Reviewed hint</summary>
            <p>{lesson.hint}</p>
          </details>
        </>}
        {active && hashing && session.nextActivity.controls.includes("request-check") &&
          <section className="panel learning-card">
            <h2>Check your understanding</h2>
            <p>Try a wraparound example and save your response for a later session.</p>
            <Button disabled={pending} onClick={() => command({ action: "request-check", activityId: session.nextActivity.id }, "question")}>Try the assessment</Button>
          </section>}
        {active && question && <form className="panel learning-card" key={question.id} onSubmit={assess} aria-busy={pending}>
          <h2 tabIndex={-1} ref={focus === "question" ? heading : undefined}>{question.purpose === "verification" ? "Wraparound verification" : "Wraparound assessment"}</h2>
          <p>{question.prompt}</p>
          <div className="learning-actions">
            <Button type="button" variant="quiet" disabled={pending} onClick={() => command({ action: "hint", questionId: question.id })}>
              {question.helpUsed ? "Show hint again" : "Get a hint"}
            </Button>
          </div>
          {help && <p className="learning-note" role="status">{help.hint} This response will be marked as assisted.</p>}
          <fieldset className="answer-fields" disabled={pending}>
            <legend className="sr-only">Your response</legend>
            <label htmlFor="result">Your answer</label>
            <input id="result" name="result" required maxLength={500} autoComplete="off" aria-invalid={!!error?.fields.result}
              aria-describedby={error?.fields.result ? "result-error" : "result-format"} />
            <p className="learning-note" id="result-format">
              {question.purpose === "verification" ? "Separate key positions with commas." : "Enter the position of the node."}
            </p>
            {error?.fields.result && <p className="message" id="result-error">{error.fields.result.join(" ")}</p>}
            <label htmlFor="reasoning">How did you work it out?</label>
            <textarea id="reasoning" name="reasoning" maxLength={1200} rows={3} aria-invalid={!!error?.fields.reasoning}
              aria-describedby={error?.fields.reasoning ? "reasoning-error" : undefined} />
            {error?.fields.reasoning && <p className="message" id="reasoning-error">{error.fields.reasoning.join(" ")}</p>}
            <p className="learning-note">Explain the ring rule if you can. Leave out personal information.</p>
          </fieldset>
          <Button disabled={pending} type="submit">{pending ? "Saving…" : "Submit response"}</Button>
        </form>}
        {feedback && <section className="panel learning-card">
          <h2 tabIndex={-1} ref={focus === "feedback" ? heading : undefined}>Assessment feedback</h2>
          <dl className="assessment-facts">
            <dt>Result</dt><dd>{verdictLabels[feedback.resultVerdict]}</dd>
            <dt>Reasoning</dt><dd>{verdictLabels[feedback.reasoningVerdict]}</dd>
            <dt>Assistance</dt><dd>{feedback.assisted ? "Used a reviewed hint" : "Unaided"}</dd>
          </dl>
          <p>{feedback.feedbackText}</p>
          <h3>Reviewed solution</h3>
          <p>{feedback.reviewedSolution}</p>
          <SavedEvidence records={evidence.filter(({ id }) => feedback.evidenceIds.includes(id))} />
          {!hashing && <a className="back-link" href="#lesson">Continue to the caching lesson</a>}
        </section>}
        {error && <div className="message learning-error" role="alert">
          <p>{error.message}</p>
          {error.stale && <button type="button" onClick={() => window.location.reload()}>Reload session</button>}
        </div>}
        {active && !archivedEntry && <div className="learning-actions end-session">
          <Button disabled={pending} variant="quiet" onClick={() => command({ action: "close" })}>End session</Button>
        </div>}
      </article>
      {hashing && <HashRing />}
    </div>
  </>;
}
