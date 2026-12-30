import { env } from "cloudflare:workers";
import {
  cookieOptions,
  isSecureRequest,
  OAUTH_STATE_COOKIE,
  redirectWithCookies,
  safeNextPath,
  serializeCookie,
} from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = isSecureRequest(url);

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET || env.GITHUB_CLIENT_ID === "replace-me") {
    const target = new URL("/login", url.origin);
    target.searchParams.set("error", "not_configured");
    return redirectWithCookies(target, []);
  }

  const next = safeNextPath(url.searchParams.get("next"));
  const state = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${url.origin}/api/auth/callback`);
  authorize.searchParams.set("scope", "read:user");
  authorize.searchParams.set("state", state);
  authorize.searchParams.set("allow_signup", "false");

  // carry the post-login destination through the OAuth round trip inside the state cookie
  return redirectWithCookies(
    authorize,
    [serializeCookie(OAUTH_STATE_COOKIE, `${state}|${next}`, cookieOptions(secure, 600))],
  );
}
