import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventProposal } from "@/lib/db";
import type { EventProposalStage } from "@/lib/types";
import { formatDotDate, formatDateTimeJST, weekdayEn } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EventTypeChip } from "@/components/events/EventTypeChip";
import { Flash } from "@/components/admin/Form";
import { EventProposalReviewForm } from "@/components/admin/EventProposalReviewForm";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const p = /^\d+$/.test(id) ? await getEventProposal(Number(id)) : null;
  return { title: p ? `イベント申請 #${p.id} ${p.title}` : "イベント申請" };
}

export default async function AdminEventProposalPage({ params, searchParams }: PageProps) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const proposal = /^\d+$/.test(id) ? await getEventProposal(Number(id)) : null;
  if (!proposal) notFound();
  const firstDate = proposal.stages.map((s) => s.date).sort()[0] ?? "";

  return (
    <>
      <Link href="/admin/event-proposals" className="pixel mb-4 inline-block text-xs text-ink-soft hover:text-candy-deep">
        ◀ INBOX 一覧へ
      </Link>
      <Flash code={sp.ok} />

      <GamePanel tone="candy" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="pixel text-sm text-ink-soft">EVENT PROPOSAL #{proposal.id}</span>
          <StatusBadge status={proposal.status} />
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {firstDate && <span className="text-2xl font-black tracking-wide">{formatDotDate(firstDate)}</span>}
          {firstDate && <span className="pixel text-sm text-lav-deep">{weekdayEn(firstDate)}</span>}
          <EventTypeChip type={proposal.event_type} />
          <span className="text-ink-muted">@ {proposal.venue_name}</span>
          {proposal.venue_prefecture && <span className="text-xs text-ink-muted">（{proposal.venue_prefecture}{proposal.venue_city ? ` ${proposal.venue_city}` : ""}）</span>}
        </div>
        <h1 className="mt-1 text-xl font-black">{proposal.title}</h1>

        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <Meta label="申請者">{proposal.submitter_name ?? "匿名"}</Meta>
          <Meta label="申請日時">{formatDateTimeJST(proposal.created_at)}</Meta>
          <Meta label="出典">
            {proposal.source_url ? (
              <a href={proposal.source_url} target="_blank" rel="noreferrer noopener" className="break-all font-bold text-lav-deep underline">
                {proposal.source_url}
              </a>
            ) : (
              "—"
            )}
          </Meta>
          <Meta label="公式ページ">
            {proposal.official_url ? (
              <a href={proposal.official_url} target="_blank" rel="noreferrer noopener" className="break-all font-bold text-lav-deep underline">
                {proposal.official_url}
              </a>
            ) : (
              "—"
            )}
          </Meta>
          <Meta label="イベント備考">{proposal.note ?? "—"}</Meta>
          <Meta label="コメント">{proposal.comment ?? "—"}</Meta>
          {proposal.status !== "pending" && (
            <Meta label="審査">
              {proposal.status === "approved" ? "承認" : "却下"} ・ {proposal.reviewed_at ? formatDateTimeJST(proposal.reviewed_at) : ""} ・{" "}
              {proposal.reviewed_by}
              {proposal.reviewer_note && <span className="block text-ink-muted">メモ: {proposal.reviewer_note}</span>}
            </Meta>
          )}
        </dl>
      </GamePanel>

      <GamePanel tone="lav" className="mt-6 p-4 sm:p-5">
        <h2 className="mb-3 flex items-baseline gap-2 text-base font-black">
          申請内容の出演 <span className="pixel text-xs text-ink-muted">STAGES</span>
          <span className="pixel ml-auto text-xs text-ink-soft">{proposal.stages.length} STAGE{proposal.stages.length === 1 ? "" : "S"}</span>
        </h2>
        {proposal.stages.length > 0 ? (
          <ol className="space-y-2">
            {proposal.stages.map((s, i) => (
              <StageRow key={i} index={i} stage={s} />
            ))}
          </ol>
        ) : (
          <p className="py-6 text-center text-sm font-semibold text-ink-soft">出演が入力されていません</p>
        )}
      </GamePanel>

      <div className="mt-6">
        <EventProposalReviewForm id={proposal.id} status={proposal.status} eventId={proposal.created_event_id} />
      </div>
    </>
  );
}

function StageRow({ index, stage }: { index: number; stage: EventProposalStage }) {
  const time = stage.start && stage.end ? `${stage.start}–${stage.end}` : stage.minutes ? `${stage.minutes}分` : "—";
  const se = stage.usesSe === null ? "—" : stage.usesSe ? "あり" : "なし";
  return (
    <li className="rounded-2xl border-2 border-white bg-white/70 px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="pixel text-xs text-lav-deep">STAGE {index + 1}</span>
        <span className="font-black">{formatDotDate(stage.date)}</span>
        <span className="pixel text-xs text-ink-muted">{weekdayEn(stage.date)}</span>
        {stage.label && <span className="pixel rounded-full border-2 border-white bg-lav px-2 py-0.5 text-[10px] text-ink">{stage.label}</span>}
        <span className="pixel text-xs text-ink-soft">PLAY TIME {time}</span>
        <span className="pixel text-xs text-ink-soft">SE {se}</span>
      </div>
      {stage.note && <p className="mt-1 text-xs font-semibold text-ink-soft">{stage.note}</p>}
    </li>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-white bg-white/70 px-3 py-2">
      <dt className="text-xs font-extrabold text-ink-soft">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words font-semibold">{children}</dd>
    </div>
  );
}
