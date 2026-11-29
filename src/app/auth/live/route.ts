import { requestAuthClient, verifiedIdentity } from "@/server/auth/supabase";
import { authConfig } from "@/server/env";
import { authMutation, privateRedirect } from "@/server/http/navigation";

export function POST(request: Request) {
  return authMutation(request, async (origin) => {
    const identity = await verifiedIdentity();
    if (identity.kind === "allowed") return privateRedirect(new URL("/learn", origin));
    if (identity.kind === "restricted") return privateRedirect(new URL("/learn/access-pending", origin));

    const config = authConfig();
    const client = await requestAuthClient(config);
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: new URL("/auth/callback", origin).href },
    });
    if (error || !data.url) return privateRedirect(new URL("/?sign-in=unavailable", origin));
    const target = new URL(data.url);
    if (target.origin !== config.SUPABASE_URL || target.pathname !== "/auth/v1/authorize") {
      return privateRedirect(new URL("/?sign-in=unavailable", origin));
    }
    return privateRedirect(target);
  });
}
