import { requestAuthClient, verifiedIdentity } from "@/server/auth/supabase";
import { authConfig } from "@/server/env";
import { privateRedirect } from "@/server/http/navigation";
import { z } from "zod";

const callbackQuery = z.strictObject({ code: z.string().min(1).max(512) });

export async function GET(request: Request) {
  let origin: string;
  try {
    origin = authConfig().APP_ORIGIN;
  } catch {
    return new Response("Sign-in is temporarily unavailable.", {
      status: 503, headers: { "Cache-Control": "private, no-store" },
    });
  }
  const params = new URL(request.url).searchParams;
  const query = callbackQuery.safeParse(Object.fromEntries(params));
  const retry = () => privateRedirect(new URL("/?sign-in=retry", origin));
  if (!query.success || params.getAll("code").length !== 1) return retry();

  try {
    const client = await requestAuthClient(authConfig());
    const { error } = await client.auth.exchangeCodeForSession(query.data.code);
    if (error) return retry();
    const identity = await verifiedIdentity();
    if (identity.kind === "allowed") return privateRedirect(new URL("/learn", origin));
    if (identity.kind === "restricted") return privateRedirect(new URL("/learn/access-pending", origin));
    return retry();
  } catch {
    return privateRedirect(new URL("/?sign-in=unavailable", origin));
  }
}
