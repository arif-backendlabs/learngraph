import { createHash, generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { createServer } from "node:http";
import { learnerA } from "./postgres";

const issuer = "http://127.0.0.1:3101/auth/v1";
const app = "http://127.0.0.1:3100";
const keys = generateKeyPairSync("ec", { namedCurve: "P-256" });
const kid = randomUUID();
const jwk = { ...keys.publicKey.export({ format: "jwk" }), use: "sig", alg: "ES256", kid };
const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function session(subject: string, variation?: "forged" | "malformed" | "expired" | "wrong-issuer" | "anonymous") {
  const now = Math.floor(Date.now() / 1000);
  const expires_at = now + 3600;
  const user = { id: subject, aud: "authenticated", role: "authenticated",
    app_metadata: { provider: "github", providers: ["github"] }, user_metadata: {},
    created_at: new Date().toISOString(), is_anonymous: variation === "anonymous" };
  const signingInput = encode({ alg: "ES256", kid, typ: "JWT" }) + "." + encode({
    sub: subject, aud: user.aud, role: user.role, is_anonymous: user.is_anonymous,
    iss: variation === "wrong-issuer" ? "https://another-project.example/auth/v1" : issuer,
    exp: variation === "expired" ? now - 120 : expires_at, iat: now - 180,
  });
  const signature = sign("sha256", Buffer.from(signingInput), { key: keys.privateKey, dsaEncoding: "ieee-p1363" });
  if (variation === "forged") signature[0] ^= 1;

  return {
    access_token: variation === "malformed" ? "eA.eA.eA" : signingInput + "." + signature.toString("base64url"),
    refresh_token: "local-fixture-" + randomUUID(),
    expires_in: 3600,
    expires_at,
    token_type: "bearer",
    user,
  };
}

export function testCookie(subject: string, variation?: Parameters<typeof session>[1]) {
  return { name: "learngraph-auth", value: "base64-" + encode(session(subject, variation)), url: app, httpOnly: true };
}

export async function startIssuer() {
  const codeChallenges = new Map<string, string>();
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", issuer);
    const json = (status: number, value: object) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(value));
    };
    if (url.pathname === "/auth/v1/.well-known/jwks.json") return json(200, { keys: [jwk] });
    if (url.pathname === "/auth/v1/logout") {
      response.writeHead(204).end();
      return;
    }
    if (url.pathname === "/auth/v1/authorize") {
      const challenge = url.searchParams.get("code_challenge");
      if (url.searchParams.get("provider") !== "github" || url.searchParams.get("code_challenge_method") !== "s256" ||
          url.searchParams.get("redirect_to") !== app + "/auth/callback" || !challenge) {
        return json(400, { message: "Unexpected local OAuth request" });
      }
      const code = randomUUID();
      codeChallenges.set(code, challenge);
      response.writeHead(302, { Location: app + "/auth/callback?code=" + code }).end();
      return;
    }
    if (url.pathname === "/auth/v1/token" && url.searchParams.get("grant_type") === "pkce") {
      let raw = "";
      for await (const chunk of request) raw += chunk.toString();
      const { auth_code, code_verifier } = JSON.parse(raw);
      const challenge = codeChallenges.get(auth_code);
      codeChallenges.delete(auth_code);
      if (!challenge || typeof code_verifier !== "string" ||
          createHash("sha256").update(code_verifier).digest("base64url") !== challenge) {
        return json(400, { message: "Invalid local PKCE verifier" });
      }
      return json(200, session(learnerA));
    }
    return json(404, { message: "Route unavailable in local Auth fixture" });
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(3101, "127.0.0.1", resolve);
  });
  return () => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
