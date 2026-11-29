import { startInput } from "@/domain/learning/entry";
import { api, jsonInput, noQuery, requireIdentity, sameOrigin, startHeaders } from "@/server/http/api";
import { startSession } from "@/server/learning/entry";

export function POST(request: Request) {
  return api("session_start", async () => {
    sameOrigin(request);
    noQuery(request);
    const principal = await requireIdentity();
    const { historyVersion, key } = startHeaders(request);
    const { objectiveSlug } = await jsonInput(request, startInput);
    const { session, created } = await startSession(principal, objectiveSlug, historyVersion, key);
    return { data: session, status: created ? 201 : 200 };
  });
}
