import { api, noQuery, requireIdentity } from "@/server/http/api";
import { bootstrap } from "@/server/learning/entry";

export function GET(request: Request) {
  return api("bootstrap", async () => {
    noQuery(request);
    return { data: await bootstrap(await requireIdentity()) };
  });
}
