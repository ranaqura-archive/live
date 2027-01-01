"use client";

import { useState } from "react";

/** A recovery code, shown exactly once. The site stores only its hash, so it can never be shown a second time. */
export function RecoveryCodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl border-2 border-candy-deep bg-white p-4 text-center sm:p-5">
      <p className="text-xs font-extrabold text-candy-deep">復元コード — これは一度しか表示されません</p>
      <p className="pixel mt-3 text-lg font-bold leading-relaxed tracking-widest text-ink sm:text-2xl">{code}</p>
      <p className="mt-3 text-xs font-semibold leading-relaxed text-ink-soft">
        メモアプリやスクリーンショットで必ず保存してください。コードを知っている人は誰でもこの記録を開けるため、他人には教えないでください。
      </p>
      <button
        type="button"
        onClick={copy}
        className="btn-game mt-4 bg-white px-5 py-2 text-sm text-ink [--btn-ring:var(--color-aqua-deep)]"
      >
        {copied ? "コピーしました ✦" : "コードをコピー"}
      </button>
    </div>
  );
}
