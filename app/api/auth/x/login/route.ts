import { buildAuthorizeUrl, createPkce, xOAuthConfigured } from "@/lib/x-oauth";
import {
  cookieOptions,
  isSecureRequest,
  redirectWithCookies,
  safeReturnPath,
  serializeCookie,
  X_STATE_COOKIE,
} from "@/lib/session";

/** Starts the visitor login: redirects to X (PKCE). State, code verifier and the destination travel in a 10 min cookie. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = isSecureRequest(url);

  if (!xOAuthConfigured()) {
    const target = new URL("/me", url.origin);
    target.searchParams.set("error", "not_configured");
    return redirectWithCookies(target, []);
  }

  const state = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  const { verifier, challenge } = await createPkce();
  const authorize = buildAuthorizeUrl({
    redirectUri: `${url.origin}/api/auth/x/callback`,
    state,
    challenge,
  });

  return redirectWithCookies(
    authorize,
    [
      serializeCookie(
        X_STATE_COOKIE,
        `${state}|${safeReturnPath(url.searchParams.get("next"))}|${verifier}`,
        cookieOptions(secure, 600),
      ),
    ],
  );
}
