import Link from "next/link";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-16 border-t-2 border-white/80 bg-white/50 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-8 text-sm text-ink-soft sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-bold text-ink">
          <span className="pixel text-xs text-ink-soft">OFFICIAL LINKS</span>
          <a className="hover:text-lav-deep" href={SITE.official.site} target="_blank" rel="noreferrer noopener">
            公式サイト
          </a>
          <a className="hover:text-lav-deep" href={SITE.official.x} target="_blank" rel="noreferrer noopener">
            公式X
          </a>
          <a className="hover:text-lav-deep" href={SITE.official.youtube} target="_blank" rel="noreferrer noopener">
            YouTube
          </a>
          <Link className="hover:text-lav-deep" href={SITE.repoUrl}>
            GitHub
          </Link>
          <span className="h-4 w-0.5 rounded-full bg-ink/20" aria-hidden />
          <span className="pixel text-xs text-ink-soft">CONTACT</span>
          <Link className="hover:text-lav-deep" href="/propose/request">
            ご要望・誤りの報告
          </Link>
        </div>
        <p className="text-xs leading-relaxed">
          このサイトはファンが運営する非公式のデータベースです。掲載情報の正確性は保証されません。
          セットリストは来場者の申請にもとづき、管理者の承認後に公開されます。登録内容の誤りに気づいたら
          <Link href="/propose/request" className="font-bold text-ink underline decoration-candy-deep decoration-2 underline-offset-2 hover:text-lav-deep">
            ご報告
          </Link>
          いただけると嬉しいです。
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-ink-soft">
          <Link href="/terms" className="hover:text-lav-deep">
            利用規約
          </Link>
          <Link href="/privacy" className="hover:text-lav-deep">
            プライバシーポリシー
          </Link>
        </p>
        <p className="pixel text-xs text-ink-muted">
          {SITE.greeting} 冒険の旅は今君と始まる — {SITE.name}
        </p>
      </div>
    </footer>
  );
}
