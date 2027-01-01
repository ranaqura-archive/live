"use client";

import { useActionState } from "react";
import { setRequestStatusAction } from "@/app/admin/requests/actions";
import type { RequestStatus } from "@/lib/types";

/** "対応済みにする" / "未対応に戻す" button of one request row. */
export function RequestStatusButton({ id, status }: { id: number; status: RequestStatus }) {
  const [state, formAction, pending] = useActionState(setRequestStatusAction, {});
  const next: RequestStatus = status === "open" ? "done" : "open";

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={next} />
      <button
        type="submit"
        disabled={pending}
        className={`btn-game px-4 py-1.5 text-xs disabled:opacity-60 ${
          next === "done" ? "bg-mint text-ink [--btn-ring:var(--color-mint-deep)]" : "bg-white text-ink-soft [--btn-ring:var(--color-ink-muted)]"
        }`}
      >
        {pending ? "…" : next === "done" ? "対応済みにする" : "未対応に戻す"}
      </button>
      {state.error && (
        <span role="alert" className="text-xs font-bold text-candy-deep">
          {state.error}
        </span>
      )}
    </form>
  );
}
