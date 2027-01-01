import { env } from "cloudflare:workers";
import { toBase64Url } from "./session";

/**
 * X (Twitter) OAuth 2.0 with PKCE, used for one thing only: signing visitors in.
 * Scope is `users.read`; the access token lives for the two requests below and is never stored.
 */
const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";
const ME_URL = "https://api.x.com/2/users/me";
const USER_AGENT = "ranaqura-live-archive";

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

/** `detail` is a short, secret-free summary of what X answered, shown on /me and written to the Worker log. */
export type XUserResult = { ok: true; user: XUser } | { ok: false; reason: "token" | "user"; detail: string };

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
  let detail: string;
  try {
    const tokenResponse = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${clientId}:${env.X_CLIENT_SECRET}`)}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": USER_AGENT,
      },
      body,
    });
    const token = (await tokenResponse.json().catch(() => null)) as { access_token?: string } | null;
    accessToken = token?.access_token;
    detail = await summarize(tokenResponse, token);
  } catch (error) {
    return { ok: false, reason: "token", detail: `network: ${error instanceof Error ? error.message : String(error)}` };
  }
  if (!accessToken) return { ok: false, reason: "token", detail };

  type Me = { data?: { id?: unknown; name?: unknown; username?: unknown; profile_image_url?: unknown } };
  let data: Me["data"];
  try {
    const meResponse = await fetch(`${ME_URL}?user.fields=id,name,username,profile_image_url`, {
      headers: { Authorization: `Bearer ${accessToken}`, "User-Agent": USER_AGENT },
    });
    const me = (await meResponse.json().catch(() => null)) as Me | null;
    data = me?.data;
    if (typeof data?.id !== "string" || typeof data.username !== "string") {
      detail = await summarize(meResponse, me);
      console.error("[x-oauth] users/me failed:", detail);
      return { ok: false, reason: "user", detail };
    }
  } catch (error) {
    detail = `network: ${error instanceof Error ? error.message : String(error)}`;
    console.error("[x-oauth] users/me failed:", detail);
    return { ok: false, reason: "user", detail };
  }

  return {
    ok: true,
    user: {
      xId: data.id as string,
      username: data.username as string,
      name: typeof data.name === "string" && data.name ? data.name : (data.username as string),
      imageUrl: typeof data.profile_image_url === "string" && data.profile_image_url ? data.profile_image_url : null,
    },
  };
}

/** "HTTP 403 Unsupported Authentication: …" from X's problem+json / OAuth error bodies. Never contains secrets. */
async function summarize(response: Response, json: unknown): Promise<string> {
  const j = json as Record<string, unknown> | null;
  let text = "";
  if (typeof j?.title === "string") {
    text = `${j.title}${typeof j.detail === "string" ? `: ${j.detail}` : ""}`;
  } else if (typeof j?.error === "string") {
    text = `${j.error}${typeof j.error_description === "string" ? `: ${j.error_description}` : ""}`;
  } else if (Array.isArray(j?.errors)) {
    text = JSON.stringify(j.errors);
  } else if (!j) {
    // Not JSON at all (an HTML block page, for instance).
    text = `content-type ${response.headers.get("content-type") ?? "unknown"}`;
  }
  return `HTTP ${response.status}${text ? ` ${text}` : ""}`.slice(0, 200);
}
