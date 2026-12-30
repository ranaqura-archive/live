import type { Metadata } from "next";
import Link from "next/link";
import { listProposals, listProposalsForEvent, proposalStatusCounts } from "@/lib/db";
import { PROPOSAL_STATUSES, PROPOSAL_STATUS_LABELS, countSongs, parseItemsJson, type ProposalStatus } from "@/lib/types";
import { formatDotDate, formatDateTimeJST } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Flash } from "@/components/admin/Form";

export const metadata: Metadata = { title: "申請一覧" };

const PER_PAGE = 300;

export default async function AdminProposalsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ok?: string; event?: string }>;
}) {
  const sp = await searchParams;
  const status = (PROPOSAL_STATUSES as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as ProposalStatus)
    : undefined;
  const eventId = sp.event && /^\d+$/.test(sp.event) ? Number(sp.event) : undefined;
  const [proposals, counts] = await Promise.all([
    eventId ? listProposalsForEvent(eventId) : listProposals(status),
    proposalStatusCounts(),
  ]);
  const eventTitle = eventId ? proposals[0]?.event_title : undefined;

  return (
    <>
      <SectionHeading title={eventId ? `申請一覧：${eventTitle ?? "このイベント"}` : "セットリスト申請"} en="INBOX" accent={5} />
      {eventId && (
        <p className="-mt-2 mb-3 text-xs font-bold text-ink-soft">
          イベント単位の絞り込み中 ・{" "}
          <Link href="/admin/proposals" className="text-lav-deep underline">
            すべての申請を表示
          </Link>
        </p>
      )}
      <Flash code={sp.ok} />

      <div className="mb-4 flex flex-wrap gap-2">
        <StatusTab href="/admin/proposals" label="すべて" count={counts.all} active={status === undefined && !eventId} />
        {PROPOSAL_STATUSES.map((s) => (
          <StatusTab
            key={s}
            href={`/admin/proposals?status=${s}`}
            label={PROPOSAL_STATUS_LABELS[s]}
            count={counts[s]}
            active={status === s && !eventId}
          />
        ))}
      </div>

      {proposals.length > 0 ? (
        <GamePanel tone="aqua" className="divide-y-2 divide-aqua/60">
          {proposals.slice(0, PER_PAGE).map((p) => (
            <Link
              key={p.id}
              href={`/admin/proposals/${p.id}`}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition hover:bg-aqua/40"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="pixel text-ink-soft">#{p.id}</span>
                  <span className="font-black">{formatDotDate(p.appearance_date)}</span>
                  {p.appearance_label && (
                    <span className="pixel rounded-full border-2 border-white bg-lav px-2 py-0.5 text-[10px] text-ink">{p.appearance_label}</span>
                  )}
                  <span className="text-ink-muted">@ {p.venue_name}</span>
                  <span className="text-ink-muted">･ {p.submitter_name ?? "匿名"} ･ {formatDateTimeJST(p.created_at)}</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-extrabold">{p.event_title}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="pixel text-xs text-ink-soft">{countSongs(parseItemsJson(p.items_json))} TRACKS</span>
                <StatusBadge status={p.status} />
              </div>
            </Link>
          ))}
        </GamePanel>
      ) : (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">申請はありません</GamePanel>
      )}
    </>
  );
}

function StatusTab({ href, label, count, active }: { href: string; label: string; count: number; active: boolean }) {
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
