import Link from "next/link";
import { PROPOSAL_STATUSES, PROPOSAL_STATUS_LABELS, type ProposalStatus } from "@/lib/types";

/** Status filter pills ("すべて" + pending / approved / rejected) for the admin inbox lists. */
export function StatusTabs({
  href,
  counts,
  active,
}: {
  href: string;
  counts: Record<ProposalStatus | "all", number>;
  /** `null` = no pill active (e.g. while filtered by event). */
  active: ProposalStatus | "all" | null;
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      <StatusTab href={href} label="すべて" count={counts.all} active={active === "all"} />
      {PROPOSAL_STATUSES.map((s) => (
        <StatusTab key={s} href={`${href}?status=${s}`} label={PROPOSAL_STATUS_LABELS[s]} count={counts[s]} active={active === s} />
      ))}
    </div>
  );
}

export function StatusTab({ href, label, count, active }: { href: string; label: string; count: number; active: boolean }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full border-2 border-white px-4 py-1.5 text-sm font-extrabold transition ${
        active ? "bg-ink text-white shadow-[0_0_0_2px_var(--color-mc-pink)]" : "bg-white/80 text-ink-soft hover:bg-white"
      }`}
    >
      {label}
      <span className="pixel ml-2 text-xs">{count}</span>
    </Link>
  );
}
