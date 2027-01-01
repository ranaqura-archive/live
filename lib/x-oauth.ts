import { env } from "cloudflare:workers";
import { toBase64Url } from "./session";

/**
 * X (Twitter) OAuth 2.0 with PKCE, used for one thing only: signing visitors in.
 * Scope is `users.read`; the access token lives for the two requests below and is never stored.
 */
const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const ME_URL = "https://api.x.com/2/users/me";

export const X_SCOPE = "users.read";

export function xOAuthConfigured(): boolean {
  return Boolean(env.X_CLIENT_ID && env.X_CLIENT_SECRET);
}

export interface PkcePair {
  verifier: string;
  challenge: string;
}

export async function createPkce(): Promise<PkcePair> {
  const verifier = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = toBase64Url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  return { verifier, challenge };
}

export function buildAuthorizeUrl(params: { redirectUri: string; state: string; challenge: string }): URL {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", env.X_CLIENT_ID!);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("scope", X_SCOPE);
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url;
}

export interface XUser {
  xId: string;
  username: string;
  name: string;
  imageUrl: string | null;
}

export type XUserResult = { ok: true; user: XUser } | { ok: false; reason: "token" | "user" };

/** Exchanges the authorization code (valid for 30 seconds) for an access token and fetches the account. */
export async function fetchXUser(input: { code: string; redirectUri: string; verifier: string }): Promise<XUserResult> {
  const clientId = env.X_CLIENT_ID!;
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: input.redirectUri,
    client_id: clientId,
    code_verifier: input.verifier,
  });
  // Web App = confidential client: authenticated with the Client Secret in a Basic header.
  let accessToken: string | undefined;
  try {
    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${env.X_CLIENT_SECRET}`)}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    });
    const token = (await tokenResponse.json().catch(() => null)) as { access_token?: string } | null;
    accessToken = token?.access_token;
  } catch {
    return { ok: false, reason: "token" };
  }
  if (!accessToken) return { ok: false, reason: "token" };

  let data: { id?: unknown; name?: unknown; username?: unknown; profile_image_url?: unknown } | undefined;
  try {
    const meResponse = await fetch(`${ME_URL}?user.fields=id,name,username,profile_image_url`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const me = (await meResponse.json().catch(() => null)) as { data?: typeof data } | null;
    data = me?.data;
  } catch {
    return { ok: false, reason: "user" };
  }
  if (typeof data?.id !== "string" || typeof data.username !== "string") return { ok: false, reason: "user" };
  return {
    ok: true,
    user: {
      xId: data.id,
      username: data.username,
      name: typeof data.name === "string" && data.name ? data.name : data.username,
      imageUrl: typeof data.profile_image_url === "string" && data.profile_image_url ? data.profile_image_url : null,
    },
  };
}
