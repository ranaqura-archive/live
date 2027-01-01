"use client";

import { useActionState, useState } from "react";
import { submitRequest, type RequestState } from "@/app/propose/request/actions";
import { keepFormValues } from "@/components/ui/formReset";
import { REQUEST_CATEGORIES, REQUEST_CATEGORY_LABELS, type RequestCategory } from "@/lib/types";

/** Anonymous request / error report. Nothing here is published on the site; only the admin reads it. */
export function RequestForm() {
  const [state, formAction, pending] = useActionState<RequestState, FormData>(submitRequest, {});
  // Controlled so values survive React's automatic form reset after a failed action.
  const [category, setCategory] = useState<RequestCategory>("request");
  const [body, setBody] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [submitterName, setSubmitterName] = useState("");

  return (
    <form action={formAction} onReset={keepFormValues} className="space-y-6" noValidate>
      <div>
        <label className="field-label" htmlFor="category">
          種別
        </label>
        <select
          id="category"
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as RequestCategory)}
          className="field cursor-pointer font-bold"
        >
          {REQUEST_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {REQUEST_CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="field-label" htmlFor="pageUrl">
          対象ページ（任意）
        </label>
        <input
          id="pageUrl"
          name="pageUrl"
          value={pageUrl}
          onChange={(e) => setPageUrl(e.target.value)}
          maxLength={300}
          className="field"
          placeholder="例: https://…/events/123"
        />
        <p className="mt-1 text-xs font-semibold text-ink-muted">
          誤りの報告の場合は、対象のイベントや会場のページURLを入力してください。わからなければイベント名でも構いません。
        </p>
        <FieldError message={state.errors?.pageUrl} />
      </div>

      <div>
        <label className="field-label" htmlFor="body">
          内容 <span className="text-candy-deep">*</span>
        </label>
        <textarea
          id="body"
          name="body"
          rows={6}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          required
          className="field resize-y"
          placeholder={
            category === "report"
              ? "例: 〇〇のイベントの日付が1日ずれています。正しくは○月○日です。"
              : "要望や聞きたいこと、改善してほしい点など、ご自由にどうぞ"
          }
        />
        <div className="mt-1 flex items-start justify-between gap-3">
          <FieldError message={state.errors?.body} />
          <span className="ml-auto shrink-0 text-xs font-semibold text-ink-muted">{body.length}/2000</span>
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="submitterName">
          お名前（任意）
        </label>
        <input
          id="submitterName"
          name="submitterName"
          value={submitterName}
          onChange={(e) => setSubmitterName(e.target.value)}
          maxLength={40}
          className="field"
          placeholder="匿名OK"
        />
        <FieldError message={state.errors?.submitterName} />
      </div>

      {/* honeypot: hidden from humans, tempting for bots */}
      <div className="hidden" aria-hidden>
        <label>
          website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-7 py-3 text-base text-white [--btn-ring:var(--color-candy-deep)] disabled:opacity-60"
        >
          {pending ? "送信中…" : "送信する"}
        </button>
        <p className="text-xs font-semibold text-ink-muted">
          送信内容はサイトには表示されず、管理者だけが確認します。ご要望にお応えできるかは保証できませんが、すべて目を通します。
        </p>
      </div>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-bold text-candy-deep">
      {message}
    </p>
  );
}
