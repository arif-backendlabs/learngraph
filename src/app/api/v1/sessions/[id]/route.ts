import { api, noQuery, requireIdentity, sessionId } from "@/server/http/api";
import { sessionDetails } from "@/server/learning/entry";
import { Problem } from "@/server/problem";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return api("session_read", async () => {
    noQuery(request);
    const principal = await requireIdentity();
    const parsed = sessionId.safeParse((await context.params).id);
    if (!parsed.success) throw new Problem(400, "INVALID_SESSION_ID", "The learning session ID is invalid.");
    const { session, lesson } = await sessionDetails(principal, parsed.data);
    return { data: { session, lesson } };
  });
}
