"use client";

import { useRef, useState, type FormEvent } from "react";
import type { Objective, Session } from "@/domain/learning/entry";
import { Button } from "./ui/button";

async function submit<T>(path: string, method: string, body: object, headers?: Record<string, string>) {
  const response = await fetch(path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.error?.message || "LearnGraph is temporarily unavailable. Try again.");
  }
  return (await response.json()).data as T;
}

export function ProfileForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setPending(true);
    try {
      await submit("/api/v1/profile", "PUT", {
        adultAcknowledged: form.get("adult") === "on",
        preference: form.get("preference"),
      });
      window.location.replace("/learn");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Try again.");
      setPending(false);
    }
  }

  return (
    <form className="panel entry-form" onSubmit={onSubmit} aria-busy={pending}>
      <fieldset disabled={pending}>
        <legend>How would you like to begin?</legend>
        <label className="choice">
          <input name="preference" type="radio" value="guided" defaultChecked required />
          <span><strong>Guided walkthrough</strong><small>Follow the numbers step by step.</small></span>
        </label>
        <label className="choice">
          <input name="preference" type="radio" value="direct" required />
          <span><strong>Direct explanation</strong><small>Read the rule first and open the example when you need it.</small></span>
        </label>
        <label className="acknowledgement"><input name="adult" type="checkbox" required /> I confirm I am 18 or older.</label>
      </fieldset>
      {error && <p className="message" role="alert">{error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving profile…" : "Save and continue"}</Button>
      <span className="sr-only" role="status">{pending ? "Saving your profile." : ""}</span>
    </form>
  );
}

export function ObjectiveForm({ objectives, historyVersion }: { objectives: Objective[]; historyVersion: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const operation = useRef<{ slug: string; key: string } | null>(null);
  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const slug = String(form.get("objective") ?? "");
    setPending(true);
    setError("");
    try {
      if (operation.current?.slug !== slug) operation.current = { slug, key: crypto.randomUUID() };
      const session = await submit<Session>("/api/v1/sessions", "POST", { objectiveSlug: slug },
        { "If-Match": historyVersion, "Idempotency-Key": operation.current.key });
      window.location.assign("/learn/sessions/" + session.id);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Try again.");
      setPending(false);
    }
  }

  if (!objectives.length) {
    return <p className="panel empty-state">No learning objectives are available. Try again after the lesson catalog is loaded.</p>;
  }

  return (
    <form className="panel entry-form" onSubmit={onSubmit} aria-busy={pending}>
      <fieldset disabled={pending}>
        <legend className="sr-only">Learning objectives</legend>
        {objectives.map((objective, index) => (
          <label key={objective.slug} className="choice">
            <input type="radio" name="objective" value={objective.slug} defaultChecked={index === 0} required />
            <span><strong>{objective.title}</strong><small>{objective.summary}</small></span>
          </label>
        ))}
      </fieldset>
      {error && <p className="message" role="alert">{error}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Starting session…" : "Start session"}</Button>
      <span className="sr-only" role="status">{pending ? "Starting your learning session." : ""}</span>
    </form>
  );
}
