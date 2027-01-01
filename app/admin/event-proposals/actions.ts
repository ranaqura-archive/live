"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { approveEventProposal, getEventProposal, setEventProposalStatus } from "@/lib/db";
import { reviewNoteSchema } from "@/lib/validation";

/** Approve: creates the venue (when unknown), the event and its appearances from the proposal. */
export async function approveEventProposalAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const proposal = Number.isInteger(id) && id > 0 ? await getEventProposal(id) : null;
  if (!proposal) return { error: "申請が見つかりませんでした" };
  if (proposal.status === "approved") return { error: "この申請はすでに承認されています" };

  const eventId = await approveEventProposal(id, admin.sub);
  if (!eventId) return { error: "承認処理に失敗しました。申請内容を確認してください" };
  redirect(`/admin/events/${eventId}/edit?ok=event_approved`);
}

export async function rejectEventProposalAction(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const admin = await requireAdmin();
  const id = Number(formData.get("id"));
  const note = reviewNoteSchema.parse(formData.get("note") || undefined) ?? null;
  const proposal = Number.isInteger(id) && id > 0 ? await getEventProposal(id) : null;
  if (!proposal) return { error: "申請が見つかりませんでした" };

  await setEventProposalStatus(id, "rejected", note, admin.sub);
  redirect(`/admin/event-proposals/${id}?ok=event_rejected`);
}
