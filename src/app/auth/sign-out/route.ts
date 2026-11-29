import { cookies } from "next/headers";
import { authCookieName, requestAuthClient } from "@/server/auth/supabase";
import { authConfig } from "@/server/env";
import { authMutation, privateRedirect } from "@/server/http/navigation";

export function POST(request: Request) {
  return authMutation(request, async (origin) => {
    const client = await requestAuthClient(authConfig());
    try {
      await client.auth.signOut({ scope: "local" });
    } catch {
      // Clear local state even when the provider is temporarily unreachable.
    }
    const jar = await cookies();
    for (const { name } of jar.getAll()) {
      if (name === authCookieName || name.startsWith(authCookieName + ".") || name === authCookieName + "-code-verifier") {
        jar.delete(name);
      }
    }
    return privateRedirect(new URL("/", origin));
  });
}
