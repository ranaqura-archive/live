import Link from "next/link";

const TABS = [
  { href: "/propose", label: "セットリスト", en: "TRACKS", key: "setlist" },
  { href: "/propose/event", label: "イベント情報", en: "EVENT", key: "event" },
] as const;

/** Switch between the two proposal forms (setlist / event information). */
export function ProposeTabs({ active }: { active: "setlist" | "event" }) {
  return (
    <nav className="mb-6 flex flex-wrap gap-2" aria-label="申請の種類">
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={active === tab.key ? "page" : undefined}
          className={`flex items-baseline gap-2 rounded-full border-2 border-white px-5 py-2 transition ${
            active === tab.key ? "bg-ink text-white shadow-[0_0_0_2px_var(--color-mc-pink)]" : "bg-white/80 text-ink-soft hover:bg-white"
          }`}
        >
          <span className="text-sm font-extrabold">{tab.label}</span>
          <span className="pixel text-[10px] opacity-70">{tab.en}</span>
        </Link>
      ))}
    </nav>
  );
}
