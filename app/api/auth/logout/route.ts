import { clearCookie, isSecureRequest, redirectWithCookies, SESSION_COOKIE } from "@/lib/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return redirectWithCookies(new URL("/", url.origin), [clearCookie(SESSION_COOKIE, isSecureRequest(url))]);
}
