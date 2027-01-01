import { clearCookie, isSecureRequest, redirectWithCookies, USER_COOKIE } from "@/lib/session";

/** Ends the visitor session only (the admin session has its own logout). */
export async function GET(request: Request) {
  const url = new URL(request.url);
  return redirectWithCookies(new URL("/me", url.origin), [clearCookie(USER_COOKIE, isSecureRequest(url))]);
}
