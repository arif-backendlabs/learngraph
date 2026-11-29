import "server-only";

import { X509Certificate } from "node:crypto";
import type { PoolConfig } from "pg";
import { z } from "zod";

function isLoopback(hostname: string) {
  return ["127.0.0.1", "localhost", "[::1]"].includes(hostname);
}

function webUrl(value: string) {
  const url = new URL(value);
  return (url.protocol === "https:" || (isLoopback(url.hostname) && url.protocol === "http:"))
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

const invalidDatabase = "Invalid LearnGraph runtime database configuration";
const invalidCa = "Invalid LearnGraph runtime database CA configuration";

function databaseCa(pem = "") {
  const pattern = /-----BEGIN CERTIFICATE-----\r?\n[A-Za-z0-9+/=\r\n]+-----END CERTIFICATE-----/g;
  const certificates = pem.match(pattern);
  if (!certificates || pem.replace(pattern, "").trim()) throw new Error(invalidCa);

  const now = Date.now();
  try {
    if (certificates.every((value) => {
      const certificate = new X509Certificate(value);
      return certificate.ca && certificate.validFromDate.getTime() <= now && now < certificate.validToDate.getTime();
    })) return certificates;
  } catch {
    // Report configuration failures without including the supplied PEM or parser details.
  }
  throw new Error(invalidCa);
}

export function databaseConfig(): PoolConfig {
  const config = process.env;
  if (!config.DATABASE_URL || !URL.canParse(config.DATABASE_URL)) throw new Error(invalidDatabase);
  const url = new URL(config.DATABASE_URL);
  const sslMode = url.searchParams.get("sslmode");
  const loopback = isLoopback(url.hostname);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.username ||
      url.searchParams.has("host") || url.searchParams.getAll("sslmode").length > 1 ||
      (sslMode !== "verify-full" && !(loopback && ["disable", null].includes(sslMode)))) {
    throw new Error(invalidDatabase);
  }

  // Production builds also run on the operator's machine. Recognize its loopback origin
  // for the existing file-based CA, even when it points to a remote database.
  const origin = originSchema.safeParse(config.APP_ORIGIN);
  const local = origin.success ? isLoopback(new URL(origin.data).hostname) : loopback && config.APP_ORIGIN === undefined;
  const hosted = config.VERCEL === "1" || config.VERCEL_ENV === "preview" || config.VERCEL_ENV === "production" ||
    config.DATABASE_CA_PEM !== undefined || !local;
  if (!hosted) return { connectionString: url.href };

  if (sslMode !== "verify-full" || url.searchParams.size !== 1 || url.hash ||
      url.port !== "6543" || !url.password || url.pathname.length < 2) {
    throw new Error(invalidDatabase);
  }

  let user: string;
  let password: string;
  let database: string;
  try {
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
    database = decodeURIComponent(url.pathname.slice(1));
  } catch {
    throw new Error(invalidDatabase);
  }
  if (!/^learngraph_app(?:\.[a-z0-9]+)?$/.test(user)) throw new Error(invalidDatabase);

  // A connectionString would let pg's URI parser replace this explicit SSL object.
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: Number(url.port),
    user,
    password,
    database,
    ssl: { ca: databaseCa(config.DATABASE_CA_PEM), rejectUnauthorized: true },
  };
}
