"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { approveEventProposalAction, rejectEventProposalAction } from "@/app/admin/event-proposals/actions";

type State = { error?: string };

/** Approve (creates the event) / reject controls for an event information proposal. */
export function EventProposalReviewForm({ id, status, eventId }: { id: number; status: "pending" | "rejected" | "approved"; eventId: number | null }) {
  const [approveState, approveAction, approving] = useActionState<State, FormData>(approveEventProposalAction, {});
  const [rejectState, rejectAction, rejecting] = useActionState<State, FormData>(rejectEventProposalAction, {});
  const [note, setNote] = useState("");

  if (status === "approved") {
    return (
      <div className="game-panel border-mint-deep p-5 sm:p-6">
        <p className="pixel text-sm text-mint-deep">APPROVED — 登録済み</p>
        {eventId && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/admin/events/${eventId}/edit`} className="btn-game bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-lav-deep)]">
              登録したイベントを編集 ▶
            </Link>
            <Link href={`/events/${eventId}`} className="btn-game bg-white px-4 py-2 text-sm text-ink-soft [--btn-ring:var(--color-aqua-deep)]">
              公開ページ ▶
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="game-panel border-candy-deep p-5 sm:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <form action={approveAction}>
          <input type="hidden" name="id" value={id} />
          <button
            type="submit"
            disabled={approving}
            className="btn-game bg-linear-to-r from-mint-deep to-aqua-deep px-6 py-3 text-base text-white [--btn-ring:var(--color-mint-deep)] disabled:opacity-60"
          >
            {approving ? "処理中…" : "✓ 承認してイベントを登録する"}
          </button>
        </form>
        {status === "pending" && (
          <form action={rejectAction} className="flex min-w-[16rem] flex-1 flex-wrap items-start gap-2">
            <input type="hidden" name="id" value={id} />
            <input
              name="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="却下理由（任意・申請者には公開されません）"
              maxLength={300}
              className="field flex-1"
              aria-label="却下理由"
            />
            <button
              type="submit"
              disabled={rejecting}
              className="btn-game bg-white px-5 py-2.5 text-sm text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy disabled:opacity-60"
            >
              {rejecting ? "処理中…" : "却下する"}
            </button>
          </form>
        )}
      </div>
      <p className="mt-3 text-xs font-semibold text-ink-muted">
        承認すると、会場（未登録なら新規作成）・イベント・出演が登録されます。細かい修正は登録後の編集画面で行えます。
      </p>
      {(approveState.error || rejectState.error) && (
        <p role="alert" className="mt-3 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-2 text-sm font-bold">
          {approveState.error ?? rejectState.error}
        </p>
      )}
    </div>
  );
}
