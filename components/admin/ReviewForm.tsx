"use client";

import { useActionState, useState } from "react";
import { approveProposalAction, rejectProposalAction } from "@/app/admin/proposals/actions";

type State = { error?: string };

export function ReviewForm({
  id,
  hasCurrentSetlist,
  status,
}: {
  id: number;
  hasCurrentSetlist: boolean;
  status: "pending" | "rejected" | "approved";
}) {
  const [approveState, approveAction, approving] = useActionState<State, FormData>(approveProposalAction, {});
  const [rejectState, rejectAction, rejecting] = useActionState<State, FormData>(rejectProposalAction, {});
  const [note, setNote] = useState("");

  if (status === "approved") return null;

  return (
    <GamePanelShell>
      <div className="flex flex-wrap items-start gap-4">
        <form
          id="approve-form"
          action={approveAction}
          onSubmit={(e) => {
            if (hasCurrentSetlist && !window.confirm("すでに採用済みのセットリストがあります。上書きしてよろしいですか？")) {
              e.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={id} />
          <button type="submit" disabled={approving} className="btn-game bg-linear-to-r from-mint-deep to-aqua-deep px-6 py-3 text-base text-white [--btn-ring:var(--color-mint-deep)] disabled:opacity-60">
            {approving ? "処理中…" : "✓ 採用して公開する"}
          </button>
        </form>
        <form id="reject-form" action={rejectAction} className="flex min-w-[16rem] flex-1 flex-wrap items-start gap-2">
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
          <button type="submit" disabled={rejecting} className="btn-game bg-white px-5 py-2.5 text-sm text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy disabled:opacity-60">
            {rejecting ? "処理中…" : "却下する"}
          </button>
        </form>
      </div>
      {hasCurrentSetlist && (
        <p className="mt-3 text-xs font-semibold text-ink-muted">採用すると、現在のセットリストはこの申請内容で上書きされます。</p>
      )}
      {(approveState.error || rejectState.error) && (
        <p role="alert" className="mt-3 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-2 text-sm font-bold">
          {approveState.error ?? rejectState.error}
        </p>
      )}
    </GamePanelShell>
  );
}

function GamePanelShell({ children }: { children: React.ReactNode }) {
  return <div className="game-panel border-candy-deep p-5 sm:p-6">{children}</div>;
}
