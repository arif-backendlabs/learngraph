import { assessmentInput } from "@/domain/learning/assessment";
import { api, jsonInput, noQuery, requestSessionId, requireIdentity, sameOrigin, startHeaders } from "@/server/http/api";
import { saveAssessment } from "@/server/learning/entry";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return api("assessment_submit", async () => {
    sameOrigin(request);
    noQuery(request);
    const principal = await requireIdentity();
    const id = await requestSessionId(context);
    const { historyVersion, key } = startHeaders(request);
    const input = await jsonInput(request, assessmentInput);
    const { feedback, created } = await saveAssessment(principal, id, historyVersion, key, input);
    return { data: feedback, status: created ? 201 : 200 };
  });
}
