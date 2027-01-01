"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { regenerateCodeAction, type AccountState } from "@/app/me/actions";
import { GamePanel } from "@/components/ui/GamePanel";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { RecoveryCodeBox } from "@/components/me/RecoveryCodeBox";

/** The signed-in side of the recovery code: it cannot be shown again, only replaced by a new one. */
export function RecoveryCodePanel() {
  const [state, action, pending] = useActionState<AccountState, FormData>(regenerateCodeAction, {});

  return (
    <GamePanel tone="cream" className="p-5 sm:p-6">
      <h2 className="text-sm font-black">復元コード</h2>
      <p className="mt-1 text-xs font-semibold text-ink-soft">
        他の端末で記録を引き継ぐときに使います。コードは保存していないため再表示はできません。紛失した場合は新しいコードを発行してください（以前のコードは使えなくなります）。
      </p>
      {state.code ? (
        <div className="mt-4">
          <RecoveryCodeBox code={state.code} />
        </div>
      ) : (
        <ConfirmForm action={action} message="新しい復元コードを発行します。以前のコードは使えなくなります。よろしいですか？" className="mt-4">
          <button
            type="submit"
            disabled={pending}
            className="btn-game bg-white px-5 py-2 text-sm text-ink [--btn-ring:var(--color-cream-deep)] hover:bg-cream disabled:opacity-60"
          >
            <SubmitLabel pending={pending} />
          </button>
        </ConfirmForm>
      )}
    </GamePanel>
  );
}

function SubmitLabel({ pending }: { pending: boolean }) {
  const { pending: formPending } = useFormStatus();
  return <>{pending || formPending ? "発行中…" : "新しいコードを発行"}</>;
}
