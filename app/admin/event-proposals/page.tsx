import type { Metadata } from "next";
import Link from "next/link";
import { eventProposalStatusCounts, listEventProposals } from "@/lib/db";
import { EVENT_TYPE_LABELS, parseStagesJson, type ProposalStatus } from "@/lib/types";
import { formatDotDate, formatDateTimeJST } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { StatusTabs } from "@/components/admin/StatusTabs";
import { Flash } from "@/components/admin/Form";

export const metadata: Metadata = { title: "イベント情報の申請一覧" };

const PER_PAGE = 300;

export default async function AdminEventProposalsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; ok?: string }>;
}) {
  const sp = await searchParams;
  const status = (["pending", "approved", "rejected"] as const).includes(sp.status as ProposalStatus)
    ? (sp.status as ProposalStatus)
    : undefined;
  const [proposals, counts] = await Promise.all([listEventProposals(status), eventProposalStatusCounts()]);

  return (
    <>
      <SectionHeading title="イベント情報の申請" en="INBOX" accent={5} />
      <Flash code={sp.ok} />
      <StatusTabs href="/admin/event-proposals" counts={counts} active={status ?? "all"} />

      {proposals.length > 0 ? (
        <GamePanel tone="aqua" className="divide-y-2 divide-aqua/60">
          {proposals.slice(0, PER_PAGE).map((p) => {
            const stages = parseStagesJson(p.stages_json);
            const dates = stages.map((s) => s.date).sort();
            return (
              <Link
                key={p.id}
                href={`/admin/event-proposals/${p.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 transition hover:bg-aqua/40"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="pixel text-ink-soft">#{p.id}</span>
                  <span className="font-black">
                    {dates[0] ? formatDotDate(dates[0]) : "日付なし"}
                    {dates.length > 1 && (dates[0] !== dates[dates.length - 1] ? ` 〜 ${formatDotDate(dates[dates.length - 1])}` : "")}
                  </span>
                    <span className="pixel rounded-full border-2 border-white bg-lav px-2 py-0.5 text-[10px] text-ink">
                      {EVENT_TYPE_LABELS[p.event_type] ?? p.event_type}
                    </span>
                    <span className="text-ink-muted">@ {p.venue_name}</span>
                    <span className="text-ink-muted">･ {p.submitter_name ?? "匿名"} ･ {formatDateTimeJST(p.created_at)}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-extrabold">{p.title}</p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="pixel text-xs text-ink-soft">{stages.length} STAGE{stages.length === 1 ? "" : "S"}</span>
                  <StatusBadge status={p.status} />
                </div>
              </Link>
            );
          })}
        </GamePanel>
      ) : (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">申請はありません</GamePanel>
      )}
    </>
  );
}
