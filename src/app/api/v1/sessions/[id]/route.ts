import { api, noQuery, requestSessionId, requireIdentity } from "@/server/http/api";
import { sessionDetails } from "@/server/learning/entry";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return api("session_read", async () => {
    noQuery(request);
    const principal = await requireIdentity();
    const { session, lesson, question, feedback, recommendation, evidence } = await sessionDetails(principal, await requestSessionId(context));
    return { data: { session, lesson, question, feedback, recommendation, evidence } };
  });
}
