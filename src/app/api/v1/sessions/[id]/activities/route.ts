import { activityInput } from "@/domain/learning/assessment";
import { api, jsonInput, noQuery, requestSessionId, requireIdentity, sameOrigin, startHeaders } from "@/server/http/api";
import { saveActivity } from "@/server/learning/entry";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return api("session_activity", async () => {
    sameOrigin(request);
    noQuery(request);
    const principal = await requireIdentity();
    const id = await requestSessionId(context);
    const { historyVersion, key } = startHeaders(request);
    const input = await jsonInput(request, activityInput);
    const { session, lesson, question, feedback, recommendation, evidence, help } =
      await saveActivity(principal, id, historyVersion, key, input);
    return { data: { session, lesson, question, feedback, recommendation, evidence, help } };
  });
}
