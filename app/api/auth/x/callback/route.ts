import { upsertXUser } from "@/lib/db";
import {
  clearCookie,
  cookieOptions,
  createUserToken,
  isSecureRequest,
  parseCookie,
  redirectWithCookies,
  safeReturnPath,
  serializeCookie,
  timingSafeEqual,
  USER_COOKIE,
  USER_TTL_SECONDS,
  X_STATE_COOKIE,
} from "@/lib/session";
import { fetchXUser, xOAuthConfigured } from "@/lib/x-oauth";

/** X sends the visitor back here with ?code=&state= (or ?error= when they cancelled). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secure = isSecureRequest(url);
  // `x` carries what X answered when the failure came from X; /me shows it under the generic message.
  const fail = (reason: string, detail?: string) => {
    const target = new URL("/me", url.origin);
    target.searchParams.set("error", reason);
    if (detail) target.searchParams.set("x", detail);
    return redirectWithCookies(target, [clearCookie(X_STATE_COOKIE, secure)]);
  };

  const stateCookie = parseCookie(request.headers.get("cookie"), X_STATE_COOKIE);
  const [expectedState, next = "/me", verifier = ""] = stateCookie?.split("|") ?? [];
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  if (!expectedState || !state || !timingSafeEqual(expectedState, state)) return fail("state");
  if (!code) return fail("denied");
  if (!verifier || !xOAuthConfigured()) return fail("not_configured");

  const result = await fetchXUser({ code, redirectUri: `${url.origin}/api/auth/x/callback`, verifier });
  if (!result.ok) return fail(result.reason, result.detail);

  let uid: number;
  try {
    uid = await upsertXUser({
      xId: result.user.xId,
      username: result.user.username,
      name: result.user.name,
      imageUrl: result.user.imageUrl,
    });
  } catch {
    return fail("db");
  }

  return redirectWithCookies(
    new URL(safeReturnPath(next), url.origin),
    [
      serializeCookie(USER_COOKIE, await createUserToken({ uid, sub: result.user.xId, handle: result.user.username }), cookieOptions(secure, USER_TTL_SECONDS)),
      clearCookie(X_STATE_COOKIE, secure),
    ],
  );
}
