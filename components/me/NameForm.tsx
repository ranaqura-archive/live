"use client";

import { useActionState } from "react";
import { renameAction, type NameState } from "@/app/me/actions";
import { keepFormValues } from "@/components/ui/formReset";

/** Display name of the account, shown on /me and in the header. Optional. */
export function NameForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState<NameState, FormData>(renameAction, {});

  return (
    <form action={action} onReset={keepFormValues} className="mt-4 flex flex-wrap items-start gap-3" noValidate>
      <div className="min-w-0 flex-1">
        <label className="field-label" htmlFor="name">
          表示名（任意）
        </label>
        <input id="name" name="name" defaultValue={initial} maxLength={20} className="field" placeholder="未設定" autoComplete="nickname" />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn-game mt-[1.45rem] bg-white px-5 py-2 text-sm text-ink [--btn-ring:var(--color-aqua-deep)] hover:bg-aqua disabled:opacity-60"
      >
        {pending ? "保存中…" : "保存"}
      </button>
      <span role={state.error ? "alert" : "status"} className={`mt-[1.7rem] text-xs font-bold ${state.error ? "text-candy-deep" : "text-mint-deep"}`}>
        {state.error ?? (state.saved && !pending ? "保存しました ✦" : "")}
      </span>
    </form>
  );
}
