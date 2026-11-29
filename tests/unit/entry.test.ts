import { describe, expect, it } from "vitest";
import { profileInput, startInput } from "@/domain/learning/entry";
import { classifyClaims } from "@/server/auth/principal";
import { jsonInput, noQuery, startHeaders } from "@/server/http/api";

const sub = "a194489a-a683-420b-a696-fda002618964";
const issuer = "https://project.example/auth/v1";
const now = 1_800_000_000;
const claims = { iss: issuer, aud: "authenticated", sub, exp: now + 300, role: "authenticated", is_anonymous: false };

describe("verified claims classification", () => {
  it("accepts an eligible subject for this project", () => {
    expect(classifyClaims(claims, issuer, new Set([sub]), now)).toEqual({
      kind: "allowed", principal: { mode: "live", subject: sub },
    });
  });
  it.each([
    undefined, null, { ...claims, exp: now }, { ...claims, iss: "https://elsewhere.example/auth/v1" },
    { ...claims, aud: "anon" }, { ...claims, sub: "invalid" }, { ...claims, is_anonymous: undefined },
  ])("rejects missing, expired or invalid claims", (candidate) => {
    expect(classifyClaims(candidate, issuer, new Set([sub]), now)).toEqual({ kind: "invalid" });
  });
  it("restricts a verified but unapproved or anonymous subject", () => {
    expect(classifyClaims(claims, issuer, new Set(), now)).toEqual({ kind: "restricted" });
    expect(classifyClaims({ ...claims, is_anonymous: true }, issuer, new Set([sub]), now)).toEqual({ kind: "restricted" });
  });
});

describe("entry request validation", () => {
  it("rejects owner or mode fields and malformed objectives", () => {
    expect(profileInput.safeParse({ preference: "guided", ownerId: sub }).success).toBe(false);
    expect(startInput.safeParse({ objectiveSlug: "consistent-hashing", mode: "demo" }).success).toBe(false);
    expect(startInput.safeParse({ objectiveSlug: "unsafe slug" }).success).toBe(false);
    expect(startInput.parse({ objectiveSlug: "consistent-hashing" })).toEqual({ objectiveSlug: "consistent-hashing" });
  });
  it("requires a strong version and UUID key", () => {
    const request = (headers?: HeadersInit) => new Request("http://localhost/api/v1/sessions", { headers });
    expect(() => startHeaders(request())).toThrow(expect.objectContaining({ status: 428 }));
    expect(() => startHeaders(request({ "If-Match": 'W/"0"', "Idempotency-Key": sub })))
      .toThrow(expect.objectContaining({ status: 400 }));
    expect(startHeaders(request({ "If-Match": '"0"', "Idempotency-Key": sub })))
      .toEqual({ historyVersion: '"0"', key: sub });
    expect(() => noQuery(new Request("http://localhost/api/v1/profile?ownerId=a")))
      .toThrow(expect.objectContaining({ status: 400 }));
  });
  it("validates streaming size, JSON syntax and content type", async () => {
    const request = (body: string, type = "application/json") =>
      new Request("http://localhost/api/v1/profile", { method: "PUT", body, headers: { "Content-Type": type } });
    await expect(jsonInput(request("{}", "text/plain"), profileInput)).rejects.toMatchObject({ status: 415 });
    await expect(jsonInput(request("{"), profileInput)).rejects.toMatchObject({ status: 400 });
    await expect(jsonInput(request("x".repeat(16385)), profileInput)).rejects.toMatchObject({ status: 413 });
    await expect(jsonInput(request('{"preference":"direct"}'), profileInput)).resolves.toEqual({ preference: "direct" });
  });
});
