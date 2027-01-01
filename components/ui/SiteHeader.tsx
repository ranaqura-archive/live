"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

interface NavLink {
  href: string;
  label: string;
  /** Shown instead of `label` on narrow screens. */
  short: string;
  en: string;
}

const LINKS: NavLink[] = [
  { href: "/events", label: "イベント", short: "イベント", en: "QUEST LOG" },
  { href: "/venues", label: "会場", short: "会場", en: "MAP" },
  { href: "/ranking", label: "ランキング", short: "順位", en: "RANKING" },
  { href: "/propose", label: "申請", short: "申請", en: "SUBMIT" },
];

const ADMIN_LINK: NavLink = { href: "/admin", label: "管理", short: "管理", en: "GM MODE" };

export function SiteHeader({ user }: { user: { name: string } | null }) {
  const pathname = usePathname();
  // The account entry sits between the public pages and GM MODE: the display name (or MY RECORD) when signed
  // in, otherwise a prompt that leads to the MY RECORD page.
  const label = user?.name.trim() || "MY RECORD";
  const account: NavLink = user
    ? { href: "/me", label, short: label, en: "MY RECORD" }
    : { href: "/me", label: "ログイン", short: "ログイン", en: "MY RECORD" };
  const links = [...LINKS, account, ADMIN_LINK];

  return (
    <header className="sticky top-0 z-40 border-b-2 border-white/70 bg-white/60 backdrop-blur-md">
      {/* Narrow screens: the menu wraps to its own row below the logo so every item stays visible. */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:flex-nowrap sm:px-6 sm:py-2.5">
        <Link href="/" className="flex shrink-0 items-center gap-1.5" aria-label={SITE.name}>
          <span className="rainbow-text text-xl leading-none" aria-hidden>
            ✦
          </span>
          <span className="logo-text text-base font-black tracking-wide sm:text-xl">
            <span className="hidden sm:inline">ラナキュラ </span>
            LIVE ARCHIVE
          </span>
        </Link>
        <nav className="flex w-full items-center justify-between gap-0 sm:w-auto sm:justify-start sm:gap-1" aria-label="メイン">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-2.5 py-1.5 text-center transition sm:px-3 ${
                  active
                    ? "bg-white text-ink shadow-[0_0_0_2px_var(--color-aqua-deep)]"
                    : "text-ink-soft hover:bg-white/80 hover:text-ink"
                }`}
              >
                <span className="block max-w-[6.5rem] truncate text-xs font-extrabold sm:hidden">{link.short}</span>
                <span className="hidden max-w-[9rem] truncate whitespace-nowrap text-sm font-extrabold sm:block">{link.label}</span>
                <span className="pixel hidden whitespace-nowrap text-[10px] text-ink-muted sm:block">{link.en}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
