import Link from "next/link";
import {
  appearanceSummaries,
  getStats,
  listAppearancesForEvents,
  listRecentSetlists,
  listUpcomingEvents,
} from "@/lib/db";
import { formatDotDate, weekdayEn } from "@/lib/format";
import { SITE } from "@/lib/site";
import { GamePanel, type PanelTone } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Divider } from "@/components/ui/Divider";
import { Typewriter } from "@/components/ui/Typewriter";
import { EventCard } from "@/components/events/EventCard";
import { SetlistView } from "@/components/events/SetlistView";
import { countSongs } from "@/lib/types";

const RECENT_TONES: PanelTone[] = ["aqua", "candy", "mint", "lav", "cream"];

export default async function HomePage() {
  const [stats, upcoming, recent] = await Promise.all([getStats(), listUpcomingEvents(4), listRecentSetlists(5)]);
  const ids = upcoming.map((e) => e.id);
  const [upcomingAppearances, upcomingSummaries] = await Promise.all([
    listAppearancesForEvents(ids),
    appearanceSummaries(ids),
  ]);
  const byEvent = new Map<number, typeof upcomingAppearances>();
  for (const a of upcomingAppearances) byEvent.set(a.event_id, [...(byEvent.get(a.event_id) ?? []), a]);

  return (
    <>
      <section className="game-panel border-lav-deep px-5 py-10 text-center sm:px-8 sm:py-14">
        <p className="pixel text-sm text-ink-soft sm:text-base">
          <Typewriter text={SITE.greeting} />
        </p>
        <h1 className="logo-text mt-3 text-4xl font-black leading-tight tracking-wide sm:text-6xl">
          ラナキュラ
          <br />
          LIVE ARCHIVE
        </h1>
        <p className="mt-4 text-lg font-extrabold sm:text-xl">「{SITE.tagline}」</p>
        <p className="mx-auto mt-3 max-w-xl text-sm font-semibold text-ink-soft sm:text-base">{SITE.description}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <GameButton href="/propose" tone="accent" size="lg">
            セットリストを申請する
          </GameButton>
          <GameButton href="/events" size="lg">
            QUEST LOG を見る
          </GameButton>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-3 gap-3 sm:gap-4" aria-label="統計">
        <Stat label="EVENTS" value={stats.events} tone="aqua" />
        <Stat label="VENUES" value={stats.venues} tone="mint" />
        <Stat label="SETLISTS" value={stats.setlists} tone="candy" />
      </section>

      <Divider />

      <section>
        <SectionHeading title="次の冒険" en="NEXT QUEST" accent={0} />
        {upcoming.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {upcoming.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                appearances={byEvent.get(event.id)}
                summary={upcomingSummaries.get(event.id)}
              />
            ))}
          </div>
        ) : (
          <Empty>開催予定のイベントはまだ登録されていません</Empty>
        )}
      </section>

      <Divider />

      <section>
        <SectionHeading title="新着セットリスト" en="LATEST TRACKS" accent={3} />
        {recent.length > 0 ? (
          <div className="space-y-4">
            {recent.map((entry, i) => {
              const total = countSongs(entry.items);
              return (
                <GamePanel key={entry.id} tone={RECENT_TONES[i % RECENT_TONES.length]} className="p-4 sm:p-5">
                  <Link href={`/events/${entry.event.id}`} className="block hover:opacity-80">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-xl font-black tracking-wide">{formatDotDate(entry.event_date)}</span>
                      <span className="pixel text-xs text-lav-deep">{weekdayEn(entry.event_date)}</span>
                      <span className="font-extrabold">{entry.event.title}</span>
                      {entry.label && (
                        <span className="pixel rounded-full border-2 border-white bg-lav px-2 py-0.5 text-[10px] text-ink">
                          {entry.label}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-ink-muted">@ {entry.event.venue_name}</span>
                    </div>
                  </Link>
                  <div className="mt-3">
                    <SetlistView items={entry.items.slice(0, 4)} />
                    {entry.items.length > 4 && (
                      <Link
                        href={`/events/${entry.event.id}`}
                        className="pixel mt-2 inline-block text-xs text-ink-soft hover:text-lav-deep"
                      >
                        … 全{total}曲を見る ▶
                      </Link>
                    )}
                  </div>
                </GamePanel>
              );
            })}
          </div>
        ) : (
          <Empty>
            まだ採用されたセットリストがありません。
            <Link
              href="/propose"
              className="ml-1 font-extrabold text-candy-deep underline decoration-wavy decoration-2 underline-offset-4"
            >
              最初の1件を申請する
            </Link>
          </Empty>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: PanelTone }) {
  return (
    <GamePanel tone={tone} className="px-3 py-3 text-center sm:py-4">
      <p className="pixel text-2xl text-ink sm:text-3xl">{value}</p>
      <p className="pixel mt-1 text-[10px] text-ink-soft sm:text-xs">{label}</p>
    </GamePanel>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <GamePanel className="p-6 text-center text-sm font-semibold text-ink-soft">{children}</GamePanel>;
}
