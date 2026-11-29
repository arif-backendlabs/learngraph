import { randomUUID } from "node:crypto";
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
