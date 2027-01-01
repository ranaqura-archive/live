"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { setRequestStatus } from "@/lib/db";

/** Marks a visitor request as done / reopens it. */
export async function setRequestStatusAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const status = formData.get("status");
  if (!Number.isInteger(id) || id <= 0 || (status !== "open" && status !== "done")) {
    return { error: "不正なリクエストです" };
  }
  await setRequestStatus(id, status);
  revalidatePath("/admin/requests");
  revalidatePath("/admin");
  return {};
}
