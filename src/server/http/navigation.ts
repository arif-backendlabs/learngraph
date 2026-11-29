import "server-only";

import { NextResponse } from "next/server";
import { authConfig } from "@/server/env";
import { Problem } from "@/server/problem";
import { sameOrigin } from "./api";

export function privateRedirect(url: URL) {
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export async function authMutation(request: Request, action: (origin: string) => Promise<Response>) {
  try {
    sameOrigin(request);
    return await action(authConfig().APP_ORIGIN);
  } catch (error) {
    if (error instanceof Problem) {
      return new Response(error.message, { status: error.status, headers: { "Cache-Control": "private, no-store" } });
    }
    // An invalid environment may prevent construction of a configured redirect origin.
    return new Response("Sign-in is temporarily unavailable. Open LearnGraph and try again.", {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
}
