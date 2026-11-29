import { NextResponse, type NextRequest } from "next/server";
import { makeAuthClient, authCookieName } from "@/server/auth/supabase";
import { authConfig } from "@/server/env";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (request.cookies.getAll().some(({ name }) => name === authCookieName || name.startsWith(authCookieName + "."))) {
    try {
      const client = makeAuthClient(authConfig(), {
        getAll: () => request.cookies.getAll(),
        setAll: (pending) => {
          for (const { name, value } of pending) request.cookies.set(name, value);
          const next = NextResponse.next({ request });
          for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
          for (const { name, value, options } of pending) next.cookies.set(name, value, options);
          response = next;
        },
      });
      await client.auth.getClaims();
    } catch {
      // Protected queries independently verify identity and render safe service errors.
    }
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/learn/:path*"] };
