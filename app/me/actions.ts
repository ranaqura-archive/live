"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ACCOUNT_CREATE_LIMIT, ACCOUNT_RESTORE_LIMIT, generateRecoveryCode, hashRecoveryCode, normalizeRecoveryCode } from "@/lib/accounts";
import {
  accountAttemptsSince,
  createAccount,
  deleteUser,
  findAccountByCodeHash,
  getEvent,
  recordAccountAttempt,
  renameAccount,
  replaceAccountCode,
  saveMyRecord,
} from "@/lib/db";
import { clientIp, hashIp } from "@/lib/rate-limit";
import { USER_COOKIE, USER_TTL_SECONDS, createUserToken } from "@/lib/session";
import { displayNameSchema, fieldErrors, myRecordFromForm, myRecordSchema } from "@/lib/validation";

export interface MyRecordState {
  errors?: Record<string, string>;
  error?: string;
  saved?: boolean;
}

/** State of the actions that start, restore or re-secure an account. `code` is a recovery code, handed out exactly once. */
export interface AccountState {
  error?: string;
  code?: string;
  restored?: boolean;
}

export interface NameState {
  error?: string;
  saved?: boolean;
}

const hourAgo = () => new Date(Date.now() - 60 * 60 * 1000).toISOString();

/** Signed session cookie for an account, valid for a month. */
async function signIn(uid: number, name: string): Promise<void> {
  (await cookies()).set(USER_COOKIE, await createUserToken({ uid, name }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: USER_TTL_SECONDS,
  });
}

/** Too many attempts from one address in the last hour? Without an address (local development) never. */
async function isLimited(kind: "create" | "restore"): Promise<boolean> {
  const ipHash = await hashIp(await clientIp());
  if (!ipHash) return false;
  return (await accountAttemptsSince(ipHash, kind, hourAgo())) >= (kind === "create" ? ACCOUNT_CREATE_LIMIT : ACCOUNT_RESTORE_LIMIT);
}

/**
 * Starts a new MY RECORD account and returns its recovery code, which is shown once and never stored.
 * No session yet: the visitor signs in by submitting that code, so the page keeps showing the code until then.
 */
export async function createAccountAction(_prev: AccountState, _formData: FormData): Promise<AccountState> {
  if (await isLimited("create")) {
    return { error: "アカウントの作成が集中しています。しばらく時間をおいて再度お試しください。" };
  }
  const code = generateRecoveryCode();
  await createAccount(await hashRecoveryCode(normalizeRecoveryCode(code)!));
  await recordAccountAttempt((await hashIp(await clientIp())) ?? "unknown", "create");
  return { code };
}

/** Opens an existing account on this device with its recovery code (also the step right after creating one). */
export async function restoreAccountAction(_prev: AccountState, formData: FormData): Promise<AccountState> {
  if (await isLimited("restore")) {
    return { error: "試行回数が多すぎます。しばらく時間をおいて再度お試しください。" };
  }
  const chars = normalizeRecoveryCode(String(formData.get("code") ?? ""));
  if (!chars) return { error: "復元コードを確認してください（英数字24文字）。" };
  await recordAccountAttempt((await hashIp(await clientIp())) ?? "unknown", "restore");
  const account = await findAccountByCodeHash(await hashRecoveryCode(chars));
  if (!account) return { error: "この復元コードは見つかりませんでした。" };

  await signIn(account.id, account.name);
  revalidatePath("/me");
  return { restored: true };
}

/** Issues a new recovery code; the previous one stops working at once. The new code is returned once. */
export async function regenerateCodeAction(_prev: AccountState): Promise<AccountState> {
  const user = await requireUser();
  const code = generateRecoveryCode();
  await replaceAccountCode(user.uid, await hashRecoveryCode(normalizeRecoveryCode(code)!));
  return { code };
}

/** Sets the display name shown on /me and in the header. */
export async function renameAction(_prev: NameState, formData: FormData): Promise<NameState> {
  const user = await requireUser();
  const parsed = displayNameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "名前を確認してください" };
  await renameAccount(user.uid, parsed.data);
  await signIn(user.uid, parsed.data); // the header shows the name carried in the signed cookie
  revalidatePath("/me");
  return { saved: true };
}

/** Stores the MY RECORD panel of one event page. The visitor stays on the page and can keep editing. */
export async function saveMyRecordAction(_prev: MyRecordState, formData: FormData): Promise<MyRecordState> {
  const user = await requireUser();
  const parsed = myRecordSchema.safeParse(myRecordFromForm(formData));
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const value = parsed.data;
  if (!(await getEvent(value.eventId))) return { error: "このイベントは存在しません" };

  try {
    await saveMyRecord(user.uid, value.eventId, value.targets);
  } catch {
    // The account or the event vanished while the page was open (a foreign key refused the write).
    return { error: "保存できませんでした。ページを再読み込みしてもう一度お試しください。" };
  }
  revalidatePath("/me");
  return { saved: true };
}

/** Deletes the account with all of its records and ends the session. */
export async function deleteUserAction(): Promise<void> {
  const user = await requireUser();
  await deleteUser(user.uid);
  (await cookies()).delete(USER_COOKIE);
  redirect("/");
}
