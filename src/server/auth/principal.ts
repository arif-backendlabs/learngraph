import "server-only";

import { z } from "zod";

const claimsSchema = z.object({
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  sub: z.uuid().transform((value) => value.toLowerCase()),
  exp: z.number().int(),
  role: z.literal("authenticated"),
  is_anonymous: z.boolean(),
});

export function classifyClaims(value: unknown, issuer: string, allowed: Set<string>, now: number) {
  const claims = claimsSchema.safeParse(value);
  if (!claims.success) return { kind: "invalid" } as const;
  const { iss, aud, sub, exp, is_anonymous: anonymous } = claims.data;
  const audiences = typeof aud === "string" ? [aud] : aud;
  if (iss !== issuer || !audiences.includes("authenticated") || exp <= now) {
    return { kind: "invalid" } as const;
  }
  if (anonymous || !allowed.has(sub)) return { kind: "restricted" } as const;
  return { kind: "allowed", principal: { subject: sub, mode: "live" as const } } as const;
}

export type Principal = Extract<ReturnType<typeof classifyClaims>, { kind: "allowed" }>["principal"];
