import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  USER_COOKIE,
  verifySessionToken,
  verifyUserToken,
  type AdminSession,
  type UserSession,
} from "./session";

export {
  SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  USER_COOKIE,
  createSessionToken,
  isAdminLogin,
  safeNextPath,
  safeReturnPath,
  verifySessionToken,
} from "./session";
export type { AdminSession, UserSession } from "./session";

/** Reads the admin session from the request cookies (server components / actions). */
export async function getAdmin(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/** Call at the top of every admin server component / server action. */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdmin();
  if (!session) redirect("/login");
  return session;
}

/** Reads the visitor session (Login with X) from the request cookies. Signed token only, no DB access. */
export async function getUser(): Promise<UserSession | null> {
  const store = await cookies();
  return verifyUserToken(store.get(USER_COOKIE)?.value);
}

/** Call at the top of visitor-only server actions. */
export async function requireUser(): Promise<UserSession> {
  const session = await getUser();
  if (!session) redirect("/me");
  return session;
}
