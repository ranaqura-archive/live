import Link from "next/link";
import { getStats, listProposals, listAllEvents } from "@/lib/db";
import { countSongs, parseItemsJson } from "@/lib/types";
import { formatDotDate, formatDateTimeJST, isUpcoming, weekdayEn } from "@/lib/format";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "ダッシュボード" };

export default async function AdminDashboardPage() {
  const [stats, pending, events] = await Promise.all([getStats(), listProposals("pending"), listAllEvents(8)]);
  const next = events.filter((e) => isUpcoming(e.event_date)).slice(0, 3);

  return (
    <>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="統計">
        <Stat label="EVENTS" value={stats.events} tone="aqua" />
        <Stat label="VENUES" value={stats.venues} tone="mint" />
        <Stat label="SETLISTS" value={stats.setlists} tone="lav" />
        <Link href="/admin/proposals?status=pending" className="block focus-visible:outline-4 focus-visible:outline-mc-yellow">
          <Stat label="PENDING" value={stats.pending} tone={stats.pending > 0 ? "candy" : "cream"} highlight={stats.pending > 0} />
        </Link>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeading title="審査待ちの申請" en="INBOX" accent={5} />
          {pending.length > 0 ? (
            <GamePanel tone="candy" className="divide-y-2 divide-candy/60">
              {pending.slice(0, 5).map((p) => (
                <Link key={p.id} href={`/admin/proposals/${p.id}`} className="block px-4 py-3 transition hover:bg-candy/40">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="pixel text-ink-soft">#{p.id}</span>
                    <span className="font-black">{formatDotDate(p.appearance_date)}</span>
                    <span className="pixel text-ink-muted">{weekdayEn(p.appearance_date)}</span>
                    {p.appearance_label && (
                      <span className="pixel rounded-full border-2 border-white bg-lav px-2 py-0.5 text-[10px] text-ink">{p.appearance_label}</span>
                    )}
                    <span className="text-ink-muted">@ {p.venue_name}</span>
                  </div>
                  <p className="mt-0.5 text-sm font-extrabold">{p.event_title}</p>
                  <p className="mt-0.5 text-xs font-semibold text-ink-soft">
                    {p.submitter_name ?? "匿名"} ・ {countSongs(parseItemsJson(p.items_json))}曲 ・ {formatDateTimeJST(p.created_at)}
                  </p>
                </Link>
              ))}
            </GamePanel>
          ) : (
            <GamePanel className="p-6 text-center text-sm font-semibold text-ink-soft">
              審査待ちの申請はありません ✦
            </GamePanel>
          )}
          <div className="mt-3">
            <GameButton href="/admin/proposals" tone="secondary" size="sm">
              申請一覧へ
            </GameButton>
          </div>
        </section>

        <section>
          <SectionHeading title="最近のイベント" en="QUESTS" accent={0} />
          {events.length > 0 ? (
            <GamePanel tone="aqua" className="divide-y-2 divide-aqua/60">
              {events.slice(0, 5).map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-black">{formatDotDate(e.event_date)}</span>
                      {isUpcoming(e.event_date) && <span className="pixel text-mint-deep">UPCOMING</span>}
                      <span className="text-ink-muted">@ {e.venue_name}</span>
                    </div>
                    <p className="mt-0.5 text-sm font-extrabold">{e.title}</p>
                  </div>
                  <Link href={`/admin/events/${e.id}/edit`} className="pixel text-xs text-lav-deep hover:underline">
                    EDIT ▶
                  </Link>
                </div>
              ))}
            </GamePanel>
          ) : (
            <GamePanel className="p-6 text-center text-sm font-semibold text-ink-soft">イベントがまだありません</GamePanel>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <GameButton href="/admin/events/new" size="sm">
              ＋ イベントを登録
            </GameButton>
            <GameButton href="/admin/venues" tone="secondary" size="sm">
              会場を管理
            </GameButton>
          </div>
        </section>
      </div>

      {next.length > 0 && (
        <section className="mt-8">
          <SectionHeading title="次の冒険" en="UPCOMING" accent={2} />
          <GamePanel tone="mint" className="divide-y-2 divide-mint/60">
            {next.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>
                  <span className="font-black">{formatDotDate(e.event_date)}</span>
                  <span className="pixel ml-2 text-xs text-mint-deep">{weekdayEn(e.event_date)}</span>
                  <span className="ml-3 font-extrabold">{e.title}</span>
                  <span className="ml-2 text-xs text-ink-muted">@ {e.venue_name}</span>
                </span>
                <Link href={`/events/${e.id}`} className="pixel text-xs text-ink-soft hover:text-lav-deep">
                  公開ページ ▶
                </Link>
              </div>
            ))}
          </GamePanel>
        </section>
      )}
    </>
  );
}

function Stat({ label, value, tone, highlight = false }: { label: string; value: number; tone: PanelTone; highlight?: boolean }) {
  return (
    <GamePanel tone={tone} className={`px-3 py-3 text-center sm:py-4 ${highlight ? "pop-in" : ""}`}>
      <p className="pixel text-2xl text-ink sm:text-3xl">{value}</p>
      <p className="pixel mt-1 text-[10px] text-ink-soft sm:text-xs">{label}</p>
    </GamePanel>
  );
}
