"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "ダッシュボード", en: "HOME" },
  { href: "/admin/proposals", label: "セットリスト申請", en: "TRACKS" },
  { href: "/admin/event-proposals", label: "イベント申請", en: "INFO" },
  { href: "/admin/requests", label: "ご要望", en: "VOICE" },
  { href: "/admin/events", label: "イベント", en: "QUEST" },
  { href: "/admin/venues", label: "会場", en: "MAP" },
];

export function AdminTabs() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-wrap gap-1" aria-label="管理メニュー">
      {TABS.map((tab) => {
        const active = tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-center transition ${
              active ? "bg-ink text-white shadow-[0_0_0_2px_var(--color-mc-pink)]" : "bg-white/80 text-ink-soft hover:bg-white hover:text-ink"
            }`}
          >
            <span className="block text-xs font-extrabold sm:text-sm">{tab.label}</span>
            <span className="pixel block text-[10px] opacity-70">{tab.en}</span>
          </Link>
        );
      })}
    </nav>
  );
}
