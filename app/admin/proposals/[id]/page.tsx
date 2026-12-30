import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProposal, getSetlist, listAppearancesForEvent } from "@/lib/db";
import { appearanceLabel, countSongs } from "@/lib/types";
import { formatDotDate, formatDateTimeJST, weekdayEn } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SetlistView } from "@/components/events/SetlistView";
import { Flash } from "@/components/admin/Form";
import { ReviewForm } from "@/components/admin/ReviewForm";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const p = /^\d+$/.test(id) ? await getProposal(Number(id)) : null;
  return { title: p ? `申請 #${p.id} ${p.event_title}` : "申請" };
}

export default async function AdminProposalPage({ params, searchParams }: PageProps) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const proposal = /^\d+$/.test(id) ? await getProposal(Number(id)) : null;
  if (!proposal) notFound();
  const appearance = proposal.appearance;
  const event = appearance.event;
  const [current, siblings] = await Promise.all([getSetlist(appearance.id), listAppearancesForEvent(event.id)]);
  const multiple = siblings.length > 1;
  const label = appearanceLabel(appearance, multiple);

  return (
    <>
      <Link href="/admin/proposals" className="pixel mb-4 inline-block text-xs text-ink-soft hover:text-candy-deep">
        ◀ INBOX 一覧へ
      </Link>
      <Flash code={sp.ok} />

      <GamePanel tone="candy" className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="pixel text-sm text-ink-soft">PROPOSAL #{proposal.id}</span>
          <StatusBadge status={proposal.status} />
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-2xl font-black tracking-wide">{formatDotDate(appearance.event_date)}</span>
          <span className="pixel text-sm text-lav-deep">{weekdayEn(appearance.event_date)}</span>
          {label && <span className="pixel rounded-full border-2 border-white bg-lav px-2.5 py-1 text-xs text-ink">{label}</span>}
          <span className="text-ink-muted">@ {event.venue_name}</span>
        </div>
        <h1 className="mt-1 text-xl font-black">{event.title}</h1>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <GameButton href={`/events/${event.id}`} tone="secondary" size="xs" cursor={false}>
            公開ページ
          </GameButton>
          <GameButton href={`/admin/events/${event.id}/edit`} tone="secondary" size="xs" cursor={false}>
            イベントを編集
          </GameButton>
        </div>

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
          <Meta label="コメント">{proposal.comment ?? "—"}</Meta>
          {proposal.status !== "pending" && (
            <Meta label="審査">
              {proposal.status === "approved" ? "採用" : "却下"} ・ {proposal.reviewed_at ? formatDateTimeJST(proposal.reviewed_at) : ""} ・{" "}
              {proposal.reviewed_by}
              {proposal.reviewer_note && <span className="block text-ink-muted">メモ: {proposal.reviewer_note}</span>}
            </Meta>
          )}
        </dl>
      </GamePanel>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <GamePanel tone="aqua" className="p-4 sm:p-5">
          <h2 className="mb-3 flex items-baseline gap-2 text-base font-black">
            現在のセットリスト <span className="pixel text-xs text-ink-muted">CURRENT</span>
          </h2>
          {current.length > 0 ? (
            <SetlistView items={current} />
          ) : (
            <p className="pixel py-6 text-center text-xs text-ink-muted">NO DATA — まだ登録されていません</p>
          )}
        </GamePanel>

        <GamePanel tone="lav" className="p-4 sm:p-5">
          <h2 className="mb-3 flex items-baseline gap-2 text-base font-black">
            申請内容 <span className="pixel text-xs text-ink-muted">PROPOSED</span>
            <span className="pixel ml-auto text-xs text-ink-soft">{countSongs(proposal.items)} TRACKS</span>
          </h2>
          {proposal.items.length > 0 ? (
            <SetlistView items={proposal.items} />
          ) : (
            <p className="py-6 text-center text-sm font-semibold text-ink-soft">曲が入力されていません</p>
          )}
        </GamePanel>
      </div>

      <div className="mt-6">
        <ReviewForm id={proposal.id} hasCurrentSetlist={current.length > 0} status={proposal.status} />
      </div>
    </>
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
