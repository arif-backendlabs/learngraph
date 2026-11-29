import "server-only";

import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { cookies } from "next/headers";
import { authConfig } from "@/server/env";
import { classifyClaims } from "./principal";

export const authCookieName = "learngraph-auth";

export function makeAuthClient(config: ReturnType<typeof authConfig>, storage: CookieMethodsServer) {
  return createServerClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY, {
    cookieOptions: {
      name: authCookieName,
      httpOnly: true,
      secure: config.APP_ORIGIN.startsWith("https:"),
      sameSite: "lax",
      path: "/",
    },
    cookies: storage,
  });
}

export async function verifiedIdentity() {
  const config = authConfig();
  const client = await requestAuthClient(config);
  const { data, error } = await client.auth.getClaims().catch((reason: unknown) => {
    // Malformed token JSON can fail parsing or field access before the SDK returns an AuthError.
    if (reason instanceof SyntaxError || reason instanceof TypeError) return { data: null, error: null };
    throw reason;
  });
  if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
    throw new Error("Authentication temporarily unavailable");
  }
  return classifyClaims(data?.claims, config.SUPABASE_URL + "/auth/v1",
    config.LIVE_ALLOWED_SUBJECTS, Math.floor(Date.now() / 1000));
}

export async function requestAuthClient(config: ReturnType<typeof authConfig>) {
  const jar = await cookies();
  return makeAuthClient(config, {
    getAll: () => jar.getAll(),
    setAll: (pending) => {
      // Server Components read the session after Proxy has refreshed its cookies.
      try {
        for (const { name, value, options } of pending) jar.set(name, value, options);
      } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("Cookies can only be modified")) throw error;
      }
    },
  });
}
