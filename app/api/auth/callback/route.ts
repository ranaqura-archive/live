import { env } from "cloudflare:workers";
import {
  clearCookie,
  cookieOptions,
  createSessionToken,
  isAdminLogin,
  isSecureRequest,
  OAUTH_STATE_COOKIE,
  parseCookie,
  redirectWithCookies,
  SESSION_COOKIE,
  serializeCookie,
  timingSafeEqual,
} from "@/lib/session";

interface OAuthTokenResponse {
  access_token?: string;
}

interface GitHubUser {
  login?: string;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = isSecureRequest(url);
  const fail = (reason: string) => {
    const target = new URL("/login", url.origin);
    target.searchParams.set("error", reason);
    return redirectWithCookies(target, [clearCookie(OAUTH_STATE_COOKIE, secure)]);
  };

  const stateCookie = parseCookie(request.headers.get("cookie"), OAUTH_STATE_COOKIE);
  const [expectedState, next = "/admin"] = stateCookie?.split("|") ?? [];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!expectedState || !state || !timingSafeEqual(expectedState, state)) return fail("state");
  if (!code) return fail("denied");
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) return fail("not_configured");

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/auth/callback`,
    }),
  });
  const token = (await tokenResponse.json().catch(() => ({}))) as OAuthTokenResponse;
  if (!token.access_token) return fail("token");

  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "ranaqura-live-archive",
    },
  });
  const user = (await userResponse.json().catch(() => ({}))) as GitHubUser;
  if (!user.login) return fail("user");
  if (!isAdminLogin(user.login)) return fail("not_admin");

  return redirectWithCookies(
    new URL(next, url.origin),
    [
      serializeCookie(SESSION_COOKIE, await createSessionToken(user.login), cookieOptions(secure, 7 * 24 * 60 * 60)),
      clearCookie(OAUTH_STATE_COOKIE, secure),
    ],
  );
}
