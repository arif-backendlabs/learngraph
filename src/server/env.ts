import "server-only";

import { z } from "zod";

function webUrl(value: string) {
  const url = new URL(value);
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  return (url.protocol === "https:" || (loopback && url.protocol === "http:"))
    && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash;
}

const originSchema = z.url().refine(webUrl).transform((value) => new URL(value).origin);
const subjects = z.string().default("").transform((value) =>
  value.split(",").map((subject) => subject.trim().toLowerCase()).filter(Boolean),
).pipe(z.array(z.uuid())).transform((value) => new Set(value));
const authSchema = z.object({
  APP_ORIGIN: originSchema,
  SUPABASE_URL: originSchema,
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1).refine((key) =>
    !key.startsWith("sb_secret_") &&
    (key.startsWith("sb_publishable_") || isLegacyAnonKey(key)),
  ),
  LIVE_ALLOWED_SUBJECTS: subjects,
});

function isLegacyAnonKey(key: string) {
  try {
    return key.split(".").length === 3 &&
      JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role === "anon";
  } catch {
    return false;
  }
}

export function authConfig() {
  const parsed = authSchema.safeParse(process.env);
  if (!parsed.success) throw new Error("Invalid LearnGraph authentication configuration");
  return parsed.data;
}

export function databaseUrl() {
  const parsed = z.url().safeParse(process.env.DATABASE_URL);
  if (parsed.success) {
    const url = new URL(parsed.data);
    const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
    const sslMode = url.searchParams.get("sslmode");
    if (["postgres:", "postgresql:"].includes(url.protocol) &&
        url.hostname && url.username && !url.searchParams.has("host") &&
        url.searchParams.getAll("sslmode").length <= 1 &&
        (sslMode === "verify-full" || (loopback && ["disable", null].includes(sslMode)))) {
      return url.href;
    }
  }
  throw new Error("Invalid LearnGraph runtime database configuration");
}
