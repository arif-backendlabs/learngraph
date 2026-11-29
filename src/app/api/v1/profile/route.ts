import { profileInput } from "@/domain/learning/entry";
import { api, jsonInput, noQuery, requireIdentity, sameOrigin } from "@/server/http/api";
import { saveProfile } from "@/server/learning/entry";

export function PUT(request: Request) {
  return api("profile_save", async () => {
    sameOrigin(request);
    noQuery(request);
    const principal = await requireIdentity();
    return { data: await saveProfile(principal, await jsonInput(request, profileInput)) };
  });
}
