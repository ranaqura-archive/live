import type { Metadata } from "next";
import Link from "next/link";
import { appearanceSummaries, listAllEvents, listAppearancesForEvents } from "@/lib/db";
import { formatDotDate, isUpcoming, weekdayEn } from "@/lib/format";
import { stageGroups } from "@/lib/types";
import { EventTypeChip } from "@/components/events/EventTypeChip";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Flash } from "@/components/admin/Form";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { deleteEventAction } from "./actions";

export const metadata: Metadata = { title: "イベント管理" };

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; year?: string }>;
}) {
  const sp = await searchParams;
  const all = await listAllEvents(3000);
  const years = [...new Set(all.map((e) => e.event_date.slice(0, 4)))].sort().reverse();
  const year = sp.year && /^\d{4}$/.test(sp.year) ? sp.year : years[0];
  const events = year ? all.filter((e) => e.event_date.startsWith(year)) : all;
  const ids = events.map((e) => e.id);
  const [appearances, summaries] = await Promise.all([listAppearancesForEvents(ids), appearanceSummaries(ids)]);
  const byEvent = new Map<number, typeof appearances>();
  for (const a of appearances) byEvent.set(a.event_id, [...(byEvent.get(a.event_id) ?? []), a]);

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <SectionHeading title="イベント管理" en="QUESTS" accent={0} className="mb-0" />
        <div className="flex flex-wrap gap-2">
          {years.map((y) => (
            <Link
              key={y}
              href={`/admin/events?year=${y}`}
              aria-current={y === year ? "page" : undefined}
              className={`pixel rounded-full border-2 border-white px-3 py-1 text-xs transition ${
                y === year ? "bg-ink text-white" : "bg-white/80 text-ink-soft hover:bg-white"
              }`}
            >
              {y}
            </Link>
          ))}
          <GameButton href="/admin/events/new" size="sm">
            ＋ イベントを登録
          </GameButton>
        </div>
      </div>
      <Flash code={sp.ok} />

      {events.length === 0 ? (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">イベントがまだありません</GamePanel>
      ) : (
        <GamePanel tone="aqua" className="divide-y-2 divide-aqua/60">
          {events.map((e) => {
            const apps = byEvent.get(e.id) ?? [];
            const summary = summaries.get(e.id);
            const play = apps
              .map((a) => (a.stage_start && a.stage_end ? `${a.stage_start}–${a.stage_end}` : a.stage_minutes ? `${a.stage_minutes}分` : "—"))
              .join(" / ");
            const stages = stageGroups(apps).length;
            const sameStageSets = Math.max(...stageGroups(apps).map((g) => g.length));
            return (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-black">{formatDotDate(e.event_date)}</span>
                    <span className="pixel text-ink-muted">{weekdayEn(e.event_date)}</span>
                    <EventTypeChip type={e.event_type} />
                    {isUpcoming(e.event_date) && <span className="pixel text-mint-deep">UPCOMING</span>}
                    {stages > 1 && <span className="pixel rounded-full border-2 border-lav bg-lav px-2 py-0.5 text-[10px] text-ink">{stages} STAGES</span>}
                    {sameStageSets > 1 && (
                      <span className="pixel rounded-full border-2 border-aqua bg-white/80 px-2 py-0.5 text-[10px] text-ink">同一ステージ {sameStageSets}ライブ</span>
                    )}
                  </div>
                  <Link href={`/admin/events/${e.id}/edit`} className="mt-0.5 block truncate text-sm font-extrabold hover:text-lav-deep">
                    {e.title}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs font-semibold text-ink-soft">
                    <span>
                      @ {e.venue_name}
                      {apps
                        .filter((a) => a.stage_venue_name)
                        .map((a) => (
                          <span key={a.id} className="text-lav-deep">
                            {" "}
                            / {a.label ?? "STAGE"} @ {a.stage_venue_name}
                          </span>
                        ))}
                    </span>
                    <span className="pixel text-ink-muted">PLAY {play || "—"}</span>
                    <span className={`pixel ${summary?.songs ? "text-mint-deep" : "text-ink-muted"}`}>
                      {summary?.songs ? `♪ ${summary.songs}曲` : "♪ 未登録"}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/events/${e.id}`} className="pixel text-xs text-ink-soft hover:text-lav-deep">
                    公開 ▶
                  </Link>
                  <Link href={`/admin/events/${e.id}/edit`} className="pixel text-xs text-lav-deep hover:underline">
                    EDIT ▶
                  </Link>
                  <ConfirmForm action={deleteEventAction} message={`「${e.title}」を削除しますか？各ステージのセットリストも削除されます。`}>
                    <input type="hidden" name="id" value={e.id} />
                    <button type="submit" className="pixel rounded-full border-2 border-white bg-white px-2.5 py-1 text-xs text-candy-deep transition hover:bg-candy">
                      DELETE
                    </button>
                  </ConfirmForm>
                </div>
              </div>
            );
          })}
        </GamePanel>
      )}
    </>
  );
}
