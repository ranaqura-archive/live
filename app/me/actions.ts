"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { deleteUser, getEvent, saveMyRecord } from "@/lib/db";
import { USER_COOKIE } from "@/lib/session";
import { fieldErrors, myRecordFromForm, myRecordSchema } from "@/lib/validation";

export interface MyRecordState {
  errors?: Record<string, string>;
  error?: string;
  saved?: boolean;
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

  await saveMyRecord(user.uid, value.eventId, value.targets);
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
