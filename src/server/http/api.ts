import "server-only";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { verifiedIdentity } from "@/server/auth/supabase";
import { authConfig } from "@/server/env";
import { Problem } from "@/server/problem";

export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== authConfig().APP_ORIGIN) {
    throw new Problem(403, "ORIGIN_REQUIRED", "This request must come from LearnGraph.");
  }
}

export function noQuery(request: Request) {
  if (new URL(request.url).search) throw new Problem(400, "INVALID_QUERY", "This request does not accept query parameters.");
}

export async function requireIdentity() {
  const identity = await verifiedIdentity();
  if (identity.kind === "invalid") throw new Problem(401, "SIGN_IN_REQUIRED", "Sign in to open your private learning profile.");
  if (identity.kind === "restricted") throw new Problem(403, "LIVE_ACCESS_RESTRICTED", "Live learning access is restricted.");
  return identity.principal;
}

const limit = 16 * 1024;

export async function jsonInput<T>(request: Request, schema: z.ZodType<T>) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new Problem(415, "JSON_REQUIRED", "Send a JSON request.");
  }
  if (Number(request.headers.get("content-length")) > limit) {
    throw new Problem(413, "BODY_TOO_LARGE", "The request is larger than 16 KiB.");
  }
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  if (reader) {
    let size = 0;
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > limit) {
        await reader.cancel().catch(() => undefined);
        throw new Problem(413, "BODY_TOO_LARGE", "The request is larger than 16 KiB.");
      }
      chunks.push(chunk.value);
    }
  }
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new Problem(400, "INVALID_JSON", "The request body is not valid JSON.");
  }
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new Problem(400, "INVALID_BODY", "Check the submitted fields.", z.flattenError(parsed.error).fieldErrors);
  }
  return parsed.data;
}

export const sessionId = z.uuid().transform((value) => value.toLowerCase());

export async function requestSessionId(context: { params: Promise<{ id: string }> }) {
  const parsed = sessionId.safeParse((await context.params).id);
  if (!parsed.success) throw new Problem(400, "INVALID_SESSION_ID", "The learning session ID is invalid.");
  return parsed.data;
}

export function startHeaders(request: Request) {
  const historyVersion = request.headers.get("if-match");
  const key = request.headers.get("idempotency-key");
  if (!historyVersion || !key) throw new Problem(428, "PRECONDITION_REQUIRED", "Reload the page before trying again.");
  const parsed = sessionId.safeParse(key);
  if (!/^"(0|[1-9]\d{0,18})"$/.test(historyVersion) || !parsed.success) {
    throw new Problem(400, "INVALID_PRECONDITION", "The session request contains an invalid version or key.");
  }
  return { historyVersion, key: parsed.data };
}

export async function api<T>(operation: string, run: () => Promise<{ data: T; status?: number }>) {
  const requestId = randomUUID();
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const { data, status = 200 } = await run();
    return Response.json({ data, requestId }, { status, headers });
  } catch (error) {
    if (!(error instanceof Problem)) {
      console.error(JSON.stringify({ requestId, operation, outcome: "unavailable" }));
    }
    const problem = error instanceof Problem
      ? error
      : new Problem(503, "SERVICE_UNAVAILABLE", "LearnGraph is temporarily unavailable. Please try again.");
    return Response.json({
      error: { code: problem.code, message: problem.message, fieldErrors: problem.fields, retryable: problem.status === 503 },
      requestId,
    }, { status: problem.status, headers });
  }
}
