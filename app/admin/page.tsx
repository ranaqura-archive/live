import Link from "next/link";
import { countUsers, getStats, listEventProposals, listProposals, listAllEvents, listRequests } from "@/lib/db";
import { countSongs, parseItemsJson, parseStagesJson, REQUEST_CATEGORY_LABELS } from "@/lib/types";
import { formatDotDate, formatDateTimeJST, isUpcoming, weekdayEn } from "@/lib/format";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "ダッシュボード" };

export default async function AdminDashboardPage() {
  const [stats, pending, pendingEvents, openRequests, users, events] = await Promise.all([
    getStats(),
    listProposals("pending"),
    listEventProposals("pending"),
    listRequests("open"),
    countUsers(),
    listAllEvents(8),
  ]);
  const next = events.filter((e) => isUpcoming(e.event_date)).slice(0, 3);

  return (
    <>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="統計">
        <Stat label="EVENTS" value={stats.events} tone="aqua" />
        <Stat label="VENUES" value={stats.venues} tone="mint" />
        <Stat label="SETLISTS" value={stats.setlists} tone="lav" />
        <Link href={stats.pendingEvents > 0 ? "/admin/event-proposals?status=pending" : "/admin/proposals?status=pending"} className="block focus-visible:outline-4 focus-visible:outline-mc-yellow">
          <Stat
            label="PENDING"
            value={stats.pending + stats.pendingEvents}
            tone={stats.pending + stats.pendingEvents > 0 ? "candy" : "cream"}
            highlight={stats.pending + stats.pendingEvents > 0}
          />
        </Link>
      </section>
      {/* Count only: what visitors recorded in MY RECORD is never shown here. */}
      <p className="pixel mt-3 text-right text-xs text-ink-soft">MY RECORD 利用者 {users} 人</p>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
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
          {pendingEvents.length > 0 && (
            <>
              <p className="pixel mt-4 text-xs text-ink-soft">イベント情報の申請 {pendingEvents.length}件</p>
              <GamePanel tone="mint" className="mt-2 divide-y-2 divide-mint/60">
                {pendingEvents.slice(0, 5).map((p) => {
                  const first = parseStagesJson(p.stages_json).map((s) => s.date).sort()[0];
                  return (
                    <Link key={p.id} href={`/admin/event-proposals/${p.id}`} className="block px-4 py-3 transition hover:bg-mint/40">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="pixel text-ink-soft">#{p.id}</span>
                        <span className="font-black">{first ? formatDotDate(first) : "日付なし"}</span>
                        <span className="text-ink-muted">@ {p.venue_name}</span>
                        <span className="text-ink-muted">･ {p.submitter_name ?? "匿名"} ･ {formatDateTimeJST(p.created_at)}</span>
                      </div>
                      <p className="mt-0.5 text-sm font-extrabold">{p.title}</p>
                    </Link>
                  );
                })}
              </GamePanel>
            </>
          )}
          {openRequests.length > 0 && (
            <>
              <p className="pixel mt-4 text-xs text-ink-soft">ご要望・誤りの報告 {openRequests.length}件</p>
              <GamePanel tone="lav" className="mt-2 divide-y-2 divide-lav/60">
                {openRequests.slice(0, 5).map((r) => (
                  <Link key={r.id} href="/admin/requests" className="block px-4 py-3 transition hover:bg-lav/40">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="pixel text-ink-soft">#{r.id}</span>
                      <span className="pixel rounded-full border-2 border-white bg-white px-2 py-0.5 text-[10px] text-ink">
                        {REQUEST_CATEGORY_LABELS[r.category] ?? r.category}
                      </span>
                      <span className="text-ink-muted">･ {r.submitter_name ?? "匿名"} ･ {formatDateTimeJST(r.created_at)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-sm font-extrabold">{r.body}</p>
                  </Link>
                ))}
              </GamePanel>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <GameButton href="/admin/proposals" tone="secondary" size="sm">
              セットリスト申請一覧へ
            </GameButton>
            <GameButton href="/admin/event-proposals" tone="secondary" size="sm">
              イベント申請一覧へ
            </GameButton>
            <GameButton href="/admin/requests" tone="secondary" size="sm">
              ご要望一覧へ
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
