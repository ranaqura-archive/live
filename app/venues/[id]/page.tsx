import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { appearanceSummaries, getVenue, listAppearancesForEvents, listEventsByVenue } from "@/lib/db";
import { SITE } from "@/lib/site";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventCard } from "@/components/events/EventCard";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const venue = /^\d+$/.test(id) ? await getVenue(Number(id)) : null;
  if (!venue) return { title: "会場" };
  const location = [venue.prefecture, venue.city].filter(Boolean).join(" ");
  return {
    title: `${venue.name}（会場）`,
    description: `${venue.name}${location ? `（${location}）` : ""} の開催履歴。${SITE.description}`,
  };
}

export default async function VenueDetailPage({ params }: PageProps) {
  const { id } = await params;
  const venue = /^\d+$/.test(id) ? await getVenue(Number(id)) : null;
  if (!venue) notFound();
  const events = await listEventsByVenue(venue.id);
  const ids = events.map((e) => e.id);
  const [appearances, summaries] = await Promise.all([listAppearancesForEvents(ids), appearanceSummaries(ids)]);
  const byEvent = new Map<number, typeof appearances>();
  for (const a of appearances) byEvent.set(a.event_id, [...(byEvent.get(a.event_id) ?? []), a]);
  const mapsQuery = [venue.name, venue.prefecture, venue.city, venue.address].filter(Boolean).join(" ");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`;

  return (
    <>
      <Link href="/venues" className="pixel mb-4 inline-block text-xs text-ink-soft hover:text-mint-deep">
        ◀ MAP 一覧へ
      </Link>

      <GamePanel tone="mint" className="p-5 sm:p-7">
        <h1 className="text-2xl font-black sm:text-3xl">{venue.name}</h1>
        {venue.kana && <p className="mt-1 text-sm font-semibold text-ink-muted">{venue.kana}</p>}
        <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <Info label="所在地" en="LOCATION">
            {[venue.prefecture, venue.city, venue.address].filter(Boolean).join(" ") || "—"}
          </Info>
          <Info label="キャパシティ" en="CAPACITY">
            {venue.capacity ? `${venue.capacity}人` : "—"}
          </Info>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={mapsUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-game bg-white px-4 py-1.5 text-xs [--btn-ring:var(--color-mint-deep)]"
          >
            Googleマップで見る ▶
          </a>
          {venue.url && (
            <a
              href={venue.url}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-game bg-white px-4 py-1.5 text-xs [--btn-ring:var(--color-mint-deep)]"
            >
              公式サイト ▶
            </a>
          )}
        </div>
        {venue.note && (
          <p className="mt-4 whitespace-pre-wrap border-t-2 border-dashed border-mint pt-4 text-sm font-semibold text-ink-soft">
            {venue.note}
          </p>
        )}
      </GamePanel>

      <section className="mt-10">
        <SectionHeading title="開催履歴" en="EVENT HISTORY" accent={6} />
        {events.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                appearances={byEvent.get(event.id)}
                summary={summaries.get(event.id)}
                stageNote={event.stage_here ? `この会場での出演: ${event.stage_here}` : null}
              />
            ))}
          </div>
        ) : (
          <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">
            この会場の開催履歴はまだありません
          </GamePanel>
        )}
      </section>
    </>
  );
}

function Info({ label, en, children }: { label: string; en: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-mint bg-white/70 px-4 py-3">
      <dt className="flex items-baseline gap-2">
        <span className="text-xs font-extrabold text-ink-soft">{label}</span>
        <span className="pixel text-[10px] text-ink-muted">{en}</span>
      </dt>
      <dd className="mt-1.5 font-bold">{children}</dd>
    </div>
  );
}
