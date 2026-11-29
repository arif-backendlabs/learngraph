import { X509Certificate } from "node:crypto";
import { getCACertificates } from "node:tls";
import { Client } from "pg";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { databaseConfig } from "@/server/env";

const transactionUrl = "postgresql://learngraph_app.fixture:synthetic%40password@pooler.example.test:6543/postgres?sslmode=verify-full";
const certificate = getCACertificates("bundled").find((pem) => {
  const ca = new X509Certificate(pem);
  return ca.ca && ca.validFromDate.getTime() <= Date.now() && ca.validToDate.getTime() > Date.now();
})!;
const invalidDatabase = "Invalid LearnGraph runtime database configuration";
const invalidCa = "Invalid LearnGraph runtime database CA configuration";

beforeEach(() => {
  vi.stubEnv("VERCEL", undefined);
  vi.stubEnv("VERCEL_ENV", undefined);
  vi.stubEnv("APP_ORIGIN", undefined);
  vi.stubEnv("DATABASE_URL", undefined);
  vi.stubEnv("DATABASE_CA_PEM", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("hosted database configuration", () => {
  beforeEach(() => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("DATABASE_URL", transactionUrl);
    vi.stubEnv("DATABASE_CA_PEM", certificate);
  });

  it("passes only explicit connection settings and verified TLS to pg", () => {
    const windowsPem = certificate.replace(/\r?\n/g, "\r\n");
    vi.stubEnv("DATABASE_CA_PEM", windowsPem);
    vi.stubEnv("PGSSLMODE", "no-verify");
    const config = databaseConfig();
    expect(config).toEqual({
      host: "pooler.example.test",
      port: 6543,
      user: "learngraph_app.fixture",
      password: "synthetic@password",
      database: "postgres",
      ssl: { ca: [windowsPem.trim()], rejectUnauthorized: true },
    });
    expect(new Client(config).ssl).toBe(config.ssl);
  });

  it.each([
    ["missing CA", undefined],
    ["empty CA", ""],
    ["unwrapped text", "dummy secret-shaped value"],
    ["malformed certificate", "-----BEGIN CERTIFICATE-----\nYmFk\n-----END CERTIFICATE-----"],
    ["extra content", certificate + "\nextra content"],
  ])("rejects %s with a generic error", (_label, value) => {
    vi.stubEnv("DATABASE_CA_PEM", value);
    expect(databaseConfig).toThrow(invalidCa);
  });

  it("rejects an expired CA", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new X509Certificate(certificate).validToDate);
    expect(databaseConfig).toThrow(invalidCa);
  });

  it.each([
    ["missing URI", undefined],
    ["invalid URI", "not-a-url"],
    ["missing SSL mode", transactionUrl.split("?")[0]],
    ["weaker SSL mode", transactionUrl.replace("verify-full", "require")],
    ["duplicate SSL mode", transactionUrl + "&sslmode=disable"],
    ["SSL object override", transactionUrl + "&ssl=0"],
    ["CA file override", transactionUrl + "&sslrootcert=C%3A%2Fcertificate.crt"],
    ["host override", transactionUrl + "&host=other.example.test"],
    ["Session pooler port", transactionUrl.replace(":6543", ":5432")],
    ["missing port", transactionUrl.replace(":6543", "")],
    ["other valid TCP port", transactionUrl.replace(":6543", ":6432")],
    ["zero port", transactionUrl.replace(":6543", ":0")],
    ["out-of-range port", transactionUrl.replace(":6543", ":65536")],
    ["administrator account", transactionUrl.replace("learngraph_app.fixture", "postgres.fixture")],
    ["missing password", transactionUrl.replace(":synthetic%40password", "")],
    ["bad password encoding", transactionUrl.replace("%40", "%zz")],
  ])("rejects %s before connecting", (_label, value) => {
    vi.stubEnv("DATABASE_URL", value);
    expect(databaseConfig).toThrow(invalidDatabase);
  });

  it("fails closed when Vercel provides only the deployment environment", () => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("APP_ORIGIN", "http://127.0.0.1:3000");
    vi.stubEnv("DATABASE_CA_PEM", undefined);
    expect(databaseConfig).toThrow(invalidCa);
  });

  it("requires verified TLS for a hosted origin even without Vercel metadata", () => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("APP_ORIGIN", "https://preview.example.test");
    vi.stubEnv("DATABASE_URL", "postgresql://learngraph_app:fixture@127.0.0.1:5432/postgres?sslmode=disable");
    expect(databaseConfig).toThrow(invalidDatabase);
  });
});

describe("local database configuration", () => {
  it("preserves the Windows CA path for a remote session started on loopback", () => {
    const url = transactionUrl.replace(":6543", ":5432") + "&sslrootcert=C%3A%5Ccerts%5Csupabase.crt";
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "http://127.0.0.1:3000");
    vi.stubEnv("DATABASE_URL", url);
    expect(databaseConfig()).toEqual({ connectionString: url });
  });

  it("preserves the dedicated loopback fixture without requiring TLS", () => {
    const url = "postgresql://learngraph_app:fixture@127.0.0.1:55432/learngraph_bld001_test?sslmode=disable";
    vi.stubEnv("DATABASE_URL", url);
    expect(databaseConfig()).toEqual({ connectionString: url });
  });
});
