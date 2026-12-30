import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken, type AdminSession } from "./session";

export {
  SESSION_COOKIE,
  OAUTH_STATE_COOKIE,
  createSessionToken,
  isAdminLogin,
  safeNextPath,
  verifySessionToken,
} from "./session";
export type { AdminSession } from "./session";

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
