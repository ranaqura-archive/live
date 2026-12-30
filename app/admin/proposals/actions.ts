"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { approveProposal, getProposal, setProposalStatus } from "@/lib/db";
import { reviewNoteSchema } from "@/lib/validation";

/** Approve: the proposal replaces the event's official setlist (single D1 transaction). */
export async function approveProposalAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const proposal = Number.isInteger(id) && id > 0 ? await getProposal(id) : null;
  if (!proposal) return { error: "申請が見つかりませんでした" };
  if (proposal.status === "approved") return { error: "この申請はすでに採用されています" };

  const ok = await approveProposal(id, admin.sub);
  if (!ok) return { error: "採用処理に失敗しました。申請内容を確認してください" };
  redirect(`/admin/proposals/${id}?ok=approved`);
}

export async function rejectProposalAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const note = reviewNoteSchema.parse(formData.get("note") || undefined) ?? null;
  const proposal = Number.isInteger(id) && id > 0 ? await getProposal(id) : null;
  if (!proposal) return { error: "申請が見つかりませんでした" };

  await setProposalStatus(id, "rejected", note, admin.sub);
  redirect(`/admin/proposals/${id}?ok=rejected`);
}
