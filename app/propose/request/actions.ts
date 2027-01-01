"use server";

import { redirect } from "next/navigation";
import { createRequest } from "@/lib/db";
import { clientIp, hashIp, isProposalRateLimited, PROPOSAL_RATE_LIMIT } from "@/lib/rate-limit";
import { fieldErrors, requestSchema } from "@/lib/validation";

export interface RequestState {
  errors?: Record<string, string>;
  error?: string;
}

/** Stores an anonymous request / error report. It is never shown publicly; the admin reads it on /admin/requests. */
export async function submitRequest(_prev: RequestState, formData: FormData): Promise<RequestState> {
  // Honeypot filled in → bot. Pretend nothing happened.
  if (formData.get("website")) redirect("/propose/request?done=1");

  const parsed = requestSchema.safeParse({
    category: formData.get("category"),
    body: formData.get("body"),
    pageUrl: formData.get("pageUrl") || undefined,
    submitterName: formData.get("submitterName") || undefined,
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const value = parsed.data;

  const ipHash = await hashIp(await clientIp());
  if (await isProposalRateLimited(ipHash)) {
    return {
      error: `送信が集中しています。1時間あたり${PROPOSAL_RATE_LIMIT}件まで受け付けています。しばらく時間をおいて再度お試しください。`,
    };
  }

  await createRequest({
    category: value.category,
    body: value.body,
    pageUrl: value.pageUrl ?? null,
    submitterName: value.submitterName ?? null,
    ipHash,
  });
  redirect("/propose/request?done=1");
}
