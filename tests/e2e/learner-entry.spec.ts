import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import type { Pool } from "pg";
import { learnerA, learnerB, prepareTestDatabase, removeTestLearners } from "../fixtures/postgres";
import { startIssuer, testCookie } from "../fixtures/auth-issuer";

const origin = "http://127.0.0.1:3100";
const headers = { Origin: origin, "If-Match": '"0"' };
const objective = { objectiveSlug: "consistent-hashing" };
let owner: Pool;
let stopIssuer: () => Promise<void>;

test.beforeAll(async () => {
  ({ owner } = await prepareTestDatabase());
  await owner.query("DELETE FROM learngraph.learner_profile WHERE owner_id = ANY($1::uuid[])", [[learnerA, learnerB]]);
  stopIssuer = await startIssuer();
});

test.afterAll(async () => {
  await stopIssuer?.();
  if (owner) await removeTestLearners(owner);
});

test("approved learner completes PKCE entry, returns and remains isolated from a second identity", async ({ page, browser }) => {
  const captures = process.env.BLD001_CAPTURE_SCREENSHOTS === "1";
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Make sense of consistent hashing." })).toBeVisible();
  if (captures) await page.screenshot({ path: resolve("codex-evidence/screenshots/BLD-001-landing.png") });

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page.getByRole("heading", { name: "Set up your private profile" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Guided walkthrough/ })).toBeChecked();
  await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByRole("heading", { name: "Choose what to learn" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Consistent hashing/ })).toBeChecked();
  await page.getByRole("button", { name: "Start session" }).click();
  await expect(page.getByRole("heading", { name: "Place a key on the ring" })).toBeVisible();

  const first = new URL(page.url()).pathname;
  const endpoint = first.replace("/learn/", "/api/v1/");
  const loaded = await page.request.get(endpoint);
  expect(loaded.status()).toBe(200);
  expect(loaded.headers()["cache-control"]).toBe("private, no-store");
  expect((await loaded.json()).data).toMatchObject({ lesson: { source: "reviewed" } });
  await expect(page.getByText("The first node you reach is 30", { exact: false })).toBeVisible();
  const hint = page.getByText("Reviewed hint", { exact: true });
  await hint.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Scan for the first node", { exact: false })).toBeVisible();
  await page.getByRole("heading", { name: "Place a key on the ring" }).click();
  if (captures) await page.screenshot({ path: resolve("codex-evidence/screenshots/BLD-001-lesson.png") });

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  if (captures) await page.screenshot({ path: resolve("codex-evidence/screenshots/BLD-001-lesson-mobile.png"), fullPage: true });

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Continue with GitHub" })).toBeVisible();
  expect((await page.request.get(endpoint)).status()).toBe(401);
  await page.getByRole("button", { name: "Continue with GitHub" }).click();
  await expect(page.getByRole("heading", { name: "Choose what to learn" })).toBeVisible();
  await page.getByRole("button", { name: "Start session" }).click();
  await expect(page.getByRole("heading", { name: "Place a key on the ring" })).toBeVisible();
  expect(new URL(page.url()).pathname).not.toBe(first);
  expect((await page.request.get(endpoint)).status()).toBe(200);

  const other = await browser.newContext({ baseURL: origin });
  try {
    await other.addCookies([testCookie(learnerB)]);
    const otherProfile = await other.request.put("/api/v1/profile", {
      headers, data: { adultAcknowledged: true, preference: "direct" },
    });
    expect(otherProfile.status()).toBe(200);
    const hidden = await other.request.get(endpoint);
    const missing = await other.request.get("/api/v1/sessions/" + randomUUID());
    expect(hidden.status()).toBe(404);
    expect(missing.status()).toBe(404);
    expect((await hidden.json()).error).toEqual((await missing.json()).error);
    const otherPage = await other.newPage();
    await otherPage.goto(first);
    await expect(otherPage.getByRole("heading", { name: "Session unavailable" })).toBeVisible();
    await otherPage.goto("/learn/sessions/invalid-id");
    await expect(otherPage.getByRole("heading", { name: "Session unavailable" })).toBeVisible();
  } finally {
    await other.close();
  }
});

test("rejects unauthenticated, invalid and unapproved sessions and validates direct requests", async ({ page, context }) => {
  expect((await page.request.get("/api/v1/bootstrap")).status()).toBe(401);
  for (const kind of ["forged", "malformed", "expired", "wrong-issuer"] as const) {
    await context.addCookies([testCookie(learnerA, kind)]);
    expect((await page.request.get("/api/v1/bootstrap")).status(), kind).toBe(401);
  }
  await context.addCookies([testCookie(randomUUID())]);
  expect((await page.request.get("/api/v1/bootstrap")).status()).toBe(403);
  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Access pending" })).toBeVisible();
  await context.addCookies([testCookie(learnerA, "anonymous")]);
  expect((await page.request.get("/api/v1/bootstrap")).status()).toBe(403);
  await context.addCookies([testCookie(learnerA)]);

  const hostCheck = await page.request.post("/api/v1/sessions", { headers: { Origin: "https://another.example" }, data: objective });
  expect(hostCheck.status()).toBe(403);
  expect((await page.request.put("/api/v1/profile", { headers, data: {
    preference: "guided", adultAcknowledged: true, ownerId: learnerB,
  } })).status()).toBe(400);
  await page.request.put("/api/v1/profile", { headers, data: { preference: "guided", adultAcknowledged: true } });
  expect((await page.request.post("/api/v1/sessions", { headers, data: objective })).status()).toBe(428);
  const idempotency = { ...headers, "Idempotency-Key": randomUUID() };
  expect((await page.request.post("/api/v1/sessions", {
    headers: idempotency, data: { objectiveSlug: "missing-objective" },
  })).status()).toBe(422);

  const [created, replay] = await Promise.all([
    page.request.post("/api/v1/sessions", { headers: idempotency, data: objective }),
    page.request.post("/api/v1/sessions", { headers: idempotency, data: objective }),
  ]);
  expect([created.status(), replay.status()].sort()).toEqual([200, 201]);
  expect((await created.json()).data.id).toBe((await replay.json()).data.id);
  expect((await page.request.post("/api/v1/sessions", {
    headers: idempotency, data: { objectiveSlug: "different-objective" },
  })).status()).toBe(409);
  await page.goto("/auth/callback?code=unknown&next=https://another.example");
  await expect(page.getByText("Sign-in didn’t finish. Try again with GitHub.")).toBeVisible();
});

const restartOrigin = "http://127.0.0.1:3102";
const checking = { objectiveSlug: "distributed-caching" };
const soundReasoning = "There is no node at or above 90, so the walk restarts at 0 and reaches 10.";
const transferReasoning = "Node 5 now owns the interval after 70 through 5, crossing zero.";

async function restartableApp(env = process.env) {
  const child = spawn(process.execPath, ["tests/fixtures/start-browser-app.mjs", "3102"], {
    stdio: "ignore", windowsHide: true,
    env,
  });
  await once(child, "spawn");
  const stop = async () => {
    if (child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, "exit");
    child.kill();
    await exited;
  };
  try {
    await expect.poll(async () => {
      if (child.exitCode !== null) return "exited";
      const response = await fetch(`${restartOrigin}/api/v1/bootstrap`, { signal: AbortSignal.timeout(750) }).catch(() => null);
      return response?.status;
    }, { timeout: 10000 }).toBe(401);
    return stop;
  } catch (error) {
    await stop();
    throw error;
  }
}

test("both browser launch paths serve authenticated fixture requests", async ({ context }) => {
  await context.addCookies([testCookie(learnerA)]);
  const initial = await context.request.get("/api/v1/bootstrap");
  expect(initial.status()).toBe(200);

  const stop = await restartableApp({
    ...process.env,
    APP_ORIGIN: "https://preview.example.test",
    DATABASE_URL: "invalid synthetic runtime URL",
    DATABASE_CA_PEM: "synthetic conflicting PEM",
    VERCEL: "1",
    VERCEL_ENV: "preview",
  });
  try {
    const restarted = await context.request.get(`${restartOrigin}/api/v1/bootstrap`);
    expect(restarted.status()).toBe(200);
    expect((await restarted.json()).data).toEqual((await initial.json()).data);
  } finally {
    await stop();
  }
});

test("persists assessment evidence across a server restart and explains the skippable returning recommendation", async ({ page, context, browser }) => {
  const restartHeaders = { ...headers, Origin: restartOrigin };
  const capture = process.env.BLD002_CAPTURE_SCREENSHOTS === "1";
  let stopApp = await restartableApp();
  try {
    await context.addCookies([testCookie(learnerA)]);
    await page.goto(`${restartOrigin}/learn`);
    await page.getByRole("radio", { name: /Consistent hashing/ }).check();
    await page.getByRole("button", { name: "Start session" }).click();
    await page.getByRole("button", { name: "Try the assessment" }).click();
    await expect(page.getByRole("heading", { name: "Wraparound assessment" })).toBeFocused();
    const first = new URL(page.url()).pathname;
    const firstApi = first.replace("/learn/", "/api/v1/");
    const before = await page.request.get(`${restartOrigin}${firstApi}`);
    const preSubmission = await before.json();
    const input = { revision: preSubmission.data.session.revision, questionId: preSubmission.data.question.id, result: "10", reasoning: "" };
    expect(preSubmission.data.feedback).toBeUndefined();
    expect(preSubmission.data.evidence).toEqual([]);
    expect(JSON.stringify(preSubmission)).not.toMatch(/reviewedSolution|answerKey|Node 10 owns the key/);
    expect(await page.content()).not.toContain("Node 10 owns the key");
    const assessment = `${restartOrigin}${firstApi}/assessments`;
    const valid = { ...restartHeaders, "Idempotency-Key": randomUUID() };
    expect((await page.request.post(assessment, { headers: valid, data: { ...input, ownerId: learnerB } })).status()).toBe(400);
    expect((await page.request.post(assessment, { headers: valid, data: { ...input, questionId: "invalid" } })).status()).toBe(400);
    expect((await page.request.post(assessment, { headers: { ...valid, Origin: "https://third-party.invalid" }, data: input })).status()).toBe(403);
    expect((await page.request.post(assessment, { headers: restartHeaders, data: input })).status()).toBe(428);

    await page.getByLabel("Your answer").fill("10");
    await page.getByRole("button", { name: "Submit response" }).click();
    await expect(page.getByRole("heading", { name: "Assessment feedback" })).toBeFocused();
    await expect(page.getByText("The answer leaves the wraparound step unexplained.", { exact: false })).toBeVisible();
    await expect(page.getByText("Node 10 owns the key.", { exact: false })).toBeVisible();
    const saved = (await (await page.request.get(`${restartOrigin}${firstApi}`)).json()).data;
    expect(saved.feedback.evidenceIds).toHaveLength(1);
    if (capture) await page.screenshot({ path: resolve("codex-evidence/screenshots/BLD-002-feedback.png"), fullPage: true });
    await page.getByRole("button", { name: "End session" }).click();
    await expect(page.getByRole("heading", { name: "Choose what to learn" })).toBeVisible();

    await stopApp();
    stopApp = await restartableApp();
    await page.reload();
    await page.getByRole("radio", { name: /Distributed caching/ }).check();
    await page.getByRole("button", { name: "Start session" }).click();
    await expect(page.getByRole("heading", { name: "Check wraparound before caching" })).toBeVisible();
    expect(new URL(page.url()).pathname).not.toBe(first);
    const decision = await page.request.get(page.url().replace("/learn/", "/api/v1/"));
    expect(decision.headers()["cache-control"]).toBe("private, no-store");
    expect((await decision.json()).data).toMatchObject({
      session: { nextActivity: { reasonCode: "relevant-insufficient", evidenceIds: saved.feedback.evidenceIds } },
      evidence: saved.evidence,
    });
    await page.getByText("View saved assessment", { exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("No explanation submitted")).toBeVisible();
    await expect(page.locator("time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/);
    await expect(page.getByText("Cache-node assignment → Key ownership → Clockwise ring traversal → Wraparound", { exact: false })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open source session" })).toHaveAttribute("href", first);
    if (capture) await page.screenshot({ path: resolve("codex-evidence/screenshots/BLD-002-caching-recommendation.png"), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.getByRole("button", { name: "Continue to caching" }).click();
    await expect(page.getByRole("heading", { name: "Route keys after a cache node joins" })).toBeFocused();
    await page.reload();
    await expect(page.getByRole("button", { name: "Try the wraparound check" })).toHaveCount(0);

    const other = await browser.newContext();
    try {
      expect((await other.request.post(assessment, { headers: valid, data: input })).status()).toBe(401);
      await other.addCookies([testCookie(learnerB)]);
      await other.request.put(`${restartOrigin}/api/v1/profile`, { headers: restartHeaders, data: { adultAcknowledged: true, preference: "direct" } });
      expect((await other.request.get(`${restartOrigin}${firstApi}`)).status()).toBe(404);
      expect((await other.request.post(assessment, { headers: valid, data: input })).status()).toBe(404);
      const independent = await other.request.post(`${restartOrigin}/api/v1/sessions`, { headers: valid, data: checking });
      expect(independent.status()).toBe(201);
      expect((await independent.json()).data.nextActivity).toMatchObject({ reasonCode: "relevant-unassessed", evidenceIds: [] });
    } finally {
      await other.close();
    }
  } finally {
    await stopApp();
  }
});

test("resumes the same private verification and later enters caching with sufficient evidence", async ({ page, context, browser }) => {
  await context.addCookies([testCookie(learnerA)]);
  expect((await page.request.put("/api/v1/profile", { headers, data: { adultAcknowledged: true, preference: "guided" } })).status()).toBe(200);
  await page.goto("/learn");
  await page.getByRole("radio", { name: /Consistent hashing/ }).check();
  await page.getByRole("button", { name: "Start session" }).click();
  await page.getByRole("button", { name: "Try the assessment" }).click();
  await page.getByLabel("Your answer").fill("10");
  await page.getByLabel("How did you work it out?").fill(soundReasoning);
  await page.getByRole("button", { name: "Submit response" }).click();
  await expect(page.getByText("Your explanation supports the wraparound step.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "End session" }).click();

  await page.getByRole("radio", { name: /Distributed caching/ }).check();
  await page.getByRole("button", { name: "Start session" }).click();
  await page.getByRole("button", { name: "Try the wraparound check" }).click();
  await expect(page.getByRole("heading", { name: "Wraparound verification" })).toBeFocused();
  const verification = new URL(page.url()).pathname;
  const verificationApi = verification.replace("/learn/", "/api/v1/");
  const issued = (await (await page.request.get(verificationApi)).json()).data.question;
  await page.getByRole("link", { name: "All objectives" }).click();
  const resume = page.getByRole("link", { name: "Resume wraparound verification" });
  await expect(resume).toHaveAttribute("href", verification);

  const other = await browser.newContext({ baseURL: origin });
  try {
    await other.addCookies([testCookie(learnerB)]);
    expect((await other.request.put("/api/v1/profile", { headers, data: { adultAcknowledged: true, preference: "direct" } })).status()).toBe(200);
    const otherPage = await other.newPage();
    await otherPage.goto("/learn");
    await expect(otherPage.getByRole("link", { name: "Resume wraparound verification" })).toHaveCount(0);
    expect((await other.request.get(verificationApi)).status()).toBe(404);
    await otherPage.getByRole("radio", { name: /Distributed caching/ }).check();
    await otherPage.getByRole("button", { name: "Start session" }).click();
    await otherPage.getByRole("button", { name: "Try the wraparound check" }).click();
    await expect(otherPage.getByRole("heading", { name: "Wraparound verification" })).toBeVisible();
    await otherPage.getByRole("button", { name: "End session" }).click();
    await expect(otherPage.getByRole("heading", { name: "Choose what to learn" })).toBeVisible();
    await expect(otherPage.getByRole("link", { name: "Resume wraparound verification" })).toHaveCount(0);
  } finally { await other.close(); }

  await resume.click();
  await expect(page.getByRole("heading", { name: "Wraparound verification" })).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(verification);
  expect((await (await page.request.get(verificationApi)).json()).data.question).toEqual(issued);
  await expect(page.getByText("Keys 0, 5 and 90 move", { exact: false })).toHaveCount(0);
  await page.getByLabel("Your answer").fill("0, 5, 90");
  await page.getByLabel("How did you work it out?").fill(transferReasoning);
  await page.getByRole("button", { name: "Submit response" }).click();
  await expect(page.getByText("Keys 0, 5 and 90 move", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the wraparound check" })).toHaveCount(0);
  await page.getByRole("button", { name: "End session" }).click();
  await expect(page.getByRole("heading", { name: "Choose what to learn" })).toBeVisible();
  await expect(resume).toHaveCount(0);

  await page.getByRole("radio", { name: /Distributed caching/ }).check();
  await page.getByRole("button", { name: "Start session" }).click();
  await expect(page.getByRole("heading", { name: "Route keys after a cache node joins" })).toBeVisible();
  await expect(page.getByText("Two recent, unaided responses", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "Try the wraparound check" })).toHaveCount(0);
  await page.getByText("View saved assessments", { exact: true }).click();
  await expect(page.getByRole("link", { name: "Open source session" })).toHaveCount(2);
});
