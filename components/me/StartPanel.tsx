"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { createAccountAction, restoreAccountAction, type AccountState } from "@/app/me/actions";
import { GamePanel } from "@/components/ui/GamePanel";
import { keepFormValues } from "@/components/ui/formReset";
import { RecoveryCodeBox } from "@/components/me/RecoveryCodeBox";
import { RECOVERY_CODE_PLACEHOLDER } from "@/lib/accounts";

/** Shown on /me to visitors without an account: start a new one, or open an existing one with its recovery code. */
export function StartPanel() {
  const router = useRouter();
  const [createState, createAction, creating] = useActionState<AccountState, FormData>(createAccountAction, {});
  const [restoreState, restoreAction, restoring] = useActionState<AccountState, FormData>(restoreAccountAction, {});

  // After a restore the server knows the session; the action response already re-renders the page, and this
  // refresh makes sure the signed-in view arrives even if it did not.
  useEffect(() => {
    if (restoreState.restored) router.refresh();
  }, [restoreState.restored, router]);

  // The code is shown until the visitor confirms having noted it; that submits the code to the restore action,
  // which signs in (the page then re-renders as the signed-in view, unmounting this panel).
  if (createState.code) {
    return (
      <GamePanel tone="mint" className="pop-in p-5 sm:p-7">
        <p className="pixel text-sm text-mint-deep">ACCOUNT CREATED!</p>
        <h2 className="mt-1 text-lg font-black">あなたの復元コード</h2>
        <p className="mt-2 text-sm font-semibold text-ink-soft">機種変や他の端末で記録を引き継ぐときに使います。</p>
        <div className="mt-4">
          <RecoveryCodeBox code={createState.code} />
        </div>
        {restoreState.error && (
          <p role="alert" className="mt-4 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
            {restoreState.error}
          </p>
        )}
        <form action={restoreAction} className="mt-5 text-center">
          <input type="hidden" name="code" value={createState.code} />
          <SubmitButton pending={restoring}>メモしました ▶</SubmitButton>
        </form>
      </GamePanel>
    );
  }

  return (
    <div className="space-y-5">
      <GamePanel tone="mint" className="p-5 sm:p-7">
        <h2 className="text-lg font-black">新しくはじめる</h2>
        <p className="mt-2 text-sm font-semibold text-ink-soft">
          アカウントを作ると復元コードが発行されます。ログインもメールアドレスも登録も不要です。
        </p>
        {createState.error && (
          <p role="alert" className="mt-3 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
            {createState.error}
          </p>
        )}
        <form action={createAction} className="mt-4">
          <SubmitButton pending={creating}>新しくはじめる</SubmitButton>
        </form>
      </GamePanel>

      <GamePanel tone="aqua" className="p-5 sm:p-7">
        <h2 className="text-lg font-black">復元コードで引き継ぐ</h2>
        <p className="mt-2 text-sm font-semibold text-ink-soft">前の端末でメモした復元コードを入力してください。</p>
        {restoreState.error && (
          <p role="alert" className="mt-3 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
            {restoreState.error}
          </p>
        )}
        <form action={restoreAction} onReset={keepFormValues} className="mt-4 flex flex-wrap gap-2" noValidate>
          <input
            name="code"
            required
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            placeholder={RECOVERY_CODE_PLACEHOLDER}
            aria-label="復元コード"
            className="field min-w-0 flex-1 font-mono text-base font-bold tracking-wider"
          />
          <SubmitButton pending={restoring} tone="aqua">
            引き継ぐ
          </SubmitButton>
        </form>
      </GamePanel>
    </div>
  );
}

function SubmitButton({ pending, tone = "mint", children }: { pending: boolean; tone?: "mint" | "aqua"; children: React.ReactNode }) {
  const { pending: formPending } = useFormStatus();
  const busy = pending || formPending;
  const classes =
    tone === "mint"
      ? "bg-linear-to-r from-mint-deep to-aqua-deep text-white [--btn-ring:var(--color-mint-deep)]"
      : "bg-linear-to-r from-aqua-deep to-lav-deep text-white [--btn-ring:var(--color-lav-deep)]";
  return (
    <button type="submit" disabled={busy} className={`btn-game px-6 py-2.5 text-sm disabled:opacity-60 ${classes}`}>
      {busy ? "処理中…" : children}
    </button>
  );
}
