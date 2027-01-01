"use client";

import { useFormStatus } from "react-dom";
import { deleteUserAction } from "@/app/me/actions";
import { ConfirmForm } from "@/components/admin/ConfirmForm";

/** "Delete my account" on /me: asks for confirmation, then removes the account with all of its records. */
export function DeleteAccountForm() {
  return (
    <ConfirmForm action={deleteUserAction} message="アカウントを削除します。記録したチェキ・写メ・動画の数もすべて消え、元に戻せません。よろしいですか？">
      <SubmitButton />
    </ConfirmForm>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-game bg-white px-5 py-2 text-sm text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy disabled:opacity-60"
    >
      {pending ? "削除中…" : "アカウントを削除"}
    </button>
  );
}
