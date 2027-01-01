"use server";

import { redirect } from "next/navigation";
import { createEventProposal } from "@/lib/db";
import { clientIp, hashIp, isProposalRateLimited, PROPOSAL_RATE_LIMIT } from "@/lib/rate-limit";
import { eventProposalSchema, fieldErrors, stagesFromForm } from "@/lib/validation";

export interface EventProposalState {
  errors?: Record<string, string>;
  error?: string;
}

/** Stores an anonymous proposal of event information (pending until the admin approves it). */
export async function submitEventProposal(_prev: EventProposalState, formData: FormData): Promise<EventProposalState> {
  // Honeypot filled in → bot. Pretend nothing happened.
  if (formData.get("website")) redirect("/propose/event?done=1");

  const parsed = eventProposalSchema.safeParse({
    title: formData.get("title"),
    eventType: formData.get("eventType"),
    venueName: formData.get("venueName"),
    venuePrefecture: formData.get("venuePrefecture") || undefined,
    venueCity: formData.get("venueCity") || undefined,
    officialUrl: formData.get("officialUrl") || undefined,
    note: formData.get("note") || undefined,
    stages: stagesFromForm(formData).map((s) => ({ ...s, label: s.label || undefined, note: s.note || undefined })),
    submitterName: formData.get("submitterName") || undefined,
    sourceUrl: formData.get("sourceUrl") || undefined,
    comment: formData.get("comment") || undefined,
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const value = parsed.data;

  const ipHash = await hashIp(await clientIp());
  if (await isProposalRateLimited(ipHash)) {
    return {
      error: `申請が集中しています。1時間あたり${PROPOSAL_RATE_LIMIT}件まで受け付けています。しばらく時間をおいて再度お試しください。`,
    };
  }

  await createEventProposal({
    title: value.title,
    eventType: value.eventType,
    venueName: value.venueName,
    venuePrefecture: value.venuePrefecture ?? null,
    venueCity: value.venueCity ?? null,
    officialUrl: value.officialUrl ?? null,
    note: value.note ?? null,
    stages: value.stages.map((s) => ({
      label: s.label ?? null,
      date: s.date,
      start: s.start ?? null,
      end: s.end ?? null,
      minutes: s.minutes ?? null,
      usesSe: s.usesSe,
      note: s.note ?? null,
    })),
    submitterName: value.submitterName ?? null,
    sourceUrl: value.sourceUrl ?? null,
    comment: value.comment ?? null,
    ipHash,
  });
  redirect("/propose/event?done=1");
}
