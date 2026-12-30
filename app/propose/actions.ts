"use server";

import { redirect } from "next/navigation";
import { createProposal, getAppearance } from "@/lib/db";
import { clientIp, hashIp, isProposalRateLimited, PROPOSAL_RATE_LIMIT } from "@/lib/rate-limit";
import { fieldErrors, proposalSchema, rowsFromForm } from "@/lib/validation";

export interface ProposalState {
  errors?: Record<string, string>;
  error?: string;
}

export async function submitProposal(_prev: ProposalState, formData: FormData): Promise<ProposalState> {
  // Honeypot filled in → bot. Pretend nothing happened.
  if (formData.get("website")) redirect("/propose?done=1");

  const parsed = proposalSchema.safeParse({
    appearanceId: formData.get("appearanceId"),
    submitterName: formData.get("submitterName") || undefined,
    sourceUrl: formData.get("sourceUrl") || undefined,
    comment: formData.get("comment") || undefined,
    items: rowsFromForm(formData),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const value = parsed.data;

  const appearance = await getAppearance(value.appearanceId);
  if (!appearance) return { errors: { appearanceId: "ステージを選択してください" }, error: "入力内容を確認してください" };

  const ipHash = await hashIp(await clientIp());
  if (await isProposalRateLimited(ipHash)) {
    return {
      error: `申請が集中しています。1時間あたり${PROPOSAL_RATE_LIMIT}件まで受け付けています。しばらく時間をおいて再度お試しください。`,
    };
  }

  await createProposal({
    appearanceId: appearance.id,
    eventId: appearance.event_id,
    submitterName: value.submitterName ?? null,
    sourceUrl: value.sourceUrl ?? null,
    comment: value.comment ?? null,
    items: value.items,
    ipHash,
  });
  redirect("/propose?done=1");
}
