"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

const LINKS = [
  { href: "/events", label: "イベント", en: "QUEST LOG" },
  { href: "/venues", label: "会場", en: "MAP" },
  { href: "/propose", label: "申請", en: "SUBMIT" },
  { href: "/admin", label: "管理", en: "GM MODE" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-40 border-b-2 border-white/70 bg-white/60 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-1.5" aria-label={SITE.name}>
          <span className="rainbow-text text-xl leading-none" aria-hidden>
            ✦
          </span>
          <span className="logo-text text-base font-black tracking-wide sm:text-xl">
            <span className="hidden sm:inline">ラナキュラ </span>
            LIVE ARCHIVE
          </span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="メイン">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-2.5 py-1.5 text-center transition sm:px-3 ${
                  active
                    ? "bg-white text-ink shadow-[0_0_0_2px_var(--color-aqua-deep)]"
                    : "text-ink-soft hover:bg-white/80 hover:text-ink"
                }`}
              >
                <span className="block whitespace-nowrap text-xs font-extrabold sm:text-sm">{link.label}</span>
                <span className="pixel hidden text-[10px] text-ink-muted sm:block">{link.en}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
