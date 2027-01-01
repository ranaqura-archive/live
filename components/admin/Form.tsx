import type { ReactNode } from "react";

const MESSAGES: Record<string, { text: string; tone: "ok" | "error" }> = {
  saved: { text: "イベントを保存しました", tone: "ok" },
  deleted: { text: "イベントを削除しました", tone: "ok" },
  approved: { text: "申請を採用し、セットリストを公開しました", tone: "ok" },
  rejected: { text: "申請を却下しました", tone: "ok" },
  event_approved: { text: "イベント情報の申請を承認し、イベントを登録しました。内容を確認してください", tone: "ok" },
  event_rejected: { text: "イベント情報の申請を却下しました", tone: "ok" },
  venue_saved: { text: "会場を保存しました", tone: "ok" },
  venue_deleted: { text: "会場を削除しました", tone: "ok" },
  venue_in_use: { text: "この会場にはイベントが登録されているため削除できません", tone: "error" },
  not_found: { text: "対象が見つかりませんでした", tone: "error" },
  invalid: { text: "入力内容を確認してください", tone: "error" },
};

/** Success / error banner driven by `?ok=<code>` after a post-redirect-get. */
export function Flash({ code }: { code?: string }) {
  if (!code) return null;
  const message = MESSAGES[code];
  if (!message) return null;
  return (
    <p
      role="status"
      className={`pop-in mb-4 rounded-2xl border-2 px-4 py-3 text-sm font-bold ${
        message.tone === "ok" ? "border-mint-deep bg-mint text-ink" : "border-candy-deep bg-candy text-ink"
      }`}
    >
      {message.tone === "ok" ? "✦ " : "! "}
      {message.text}
    </p>
  );
}

export function SubmitButton({
  children,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  tone?: "primary" | "danger" | "secondary";
  className?: string;
}) {
  const tones = {
    primary: "bg-linear-to-r from-aqua-deep to-lav-deep text-white [--btn-ring:var(--color-lav-deep)]",
    danger: "bg-white text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy",
    secondary: "bg-white text-ink [--btn-ring:var(--color-aqua-deep)] hover:bg-aqua",
  };
  return (
    <button type="submit" className={`btn-game px-5 py-2.5 text-sm ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-bold text-candy-deep">
      {message}
    </p>
  );
}

export const INPUT = "field";
export const LABEL = "field-label";
