import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, safeNextPath } from "@/lib/auth";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = { title: "管理者ログイン", robots: { index: false } };

const ERRORS: Record<string, string> = {
  not_admin: "この GitHub アカウントは管理者として登録されていません。",
  not_configured: "GitHub OAuth が設定されていません。管理者にお問い合わせください。",
  state: "セッションの有効期限が切れました。もう一度ログインしてください。",
  denied: "GitHub での認可がキャンセルされました。",
  token: "GitHub との通信に失敗しました。少ししてから再度お試しください。",
  user: "GitHub アカウント情報を取得できませんでした。",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  if (await getAdmin()) redirect(safeNextPath(sp.next));

  const next = safeNextPath(sp.next);
  const error = sp.error ? (ERRORS[sp.error] ?? "ログインに失敗しました。") : null;

  return (
    <div className="mx-auto max-w-lg">
      <SectionHeading title="管理者ログイン" en="GM MODE" accent={1} />
      <GamePanel tone="cream" className="p-6 text-center sm:p-8">
        <p className="pixel text-sm text-cream-deep">GM MODE は管理者専用です</p>
        <h1 className="mt-2 text-xl font-black">GitHub アカウントでログイン</h1>
        <p className="mt-3 text-sm font-semibold text-ink-soft">
          イベント・会場・持ち時間の登録と、セットリスト申請の承認は管理者のみ行えます。
          <br />
          セットリストの申請はログイン不要です。
        </p>
        {error && (
          <p role="alert" className="mt-4 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
            {error}
          </p>
        )}
        <div className="mt-6">
          <a href={`/api/auth/login?next=${encodeURIComponent(next)}`} className="btn-game bg-ink px-7 py-3 text-base text-white [--btn-ring:var(--color-ink)]">
            GitHub でログイン ▶
          </a>
        </div>
        <div className="mt-6">
          <GameButton href="/" tone="ghost" size="sm">
            ホームへ戻る
          </GameButton>
        </div>
      </GamePanel>
      <p className="mt-4 text-center text-xs">
        <Link href="/propose" className="font-bold text-candy-deep underline decoration-wavy underline-offset-4">
          セットリストを申請する方はこちら
        </Link>
      </p>
    </div>
  );
}
