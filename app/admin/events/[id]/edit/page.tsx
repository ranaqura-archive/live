import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, getSetlists, listAppearancesForEvent, listSongs, listVenues } from "@/lib/db";
import { formatDotDate } from "@/lib/format";
import { GamePanel } from "@/components/ui/GamePanel";
import { GameButton } from "@/components/ui/GameButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { EventForm, type AppearanceFormValue } from "@/components/admin/EventForm";
import { Flash } from "@/components/admin/Form";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const event = /^\d+$/.test(id) ? await getEvent(Number(id)) : null;
  return { title: event ? `編集: ${event.title}` : "イベントを編集" };
}

export default async function EditEventPage({ params, searchParams }: PageProps) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const event = /^\d+$/.test(id) ? await getEvent(Number(id)) : null;
  if (!event) notFound();
  const [appearanceRows, venues, songs] = await Promise.all([
    listAppearancesForEvent(event.id),
    listVenues(),
    listSongs(),
  ]);
  const items = await getSetlists(appearanceRows.map((a) => a.id));

  const appearances: AppearanceFormValue[] = appearanceRows.map((a) => ({
    id: a.id,
    label: a.label ?? "",
    date: a.event_date,
    stageStart: a.stage_start ?? "",
    stageEnd: a.stage_end ?? "",
    stageMinutes: a.stage_minutes?.toString() ?? "",
    usesSe: a.uses_se === null ? "" : a.uses_se ? "1" : "0",
    note: a.note ?? "",
    venueId: a.venue_id?.toString() ?? "",
    sameStage: a.same_stage === 1,
    items: (items.get(a.id) ?? []).map((it) => ({ title: it.title, section: it.section, note: it.note ?? "" })),
  }));

  return (
    <>
      <Flash code={sp.ok} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <SectionHeading title="イベントを編集" en="EDIT QUEST" accent={0} className="mb-1" />
          <p className="text-sm font-bold text-ink-soft">
            {formatDotDate(event.event_date)} ／ {event.title} ／ {event.venue_name}
          </p>
        </div>
        <div className="flex gap-2">
          <GameButton href={`/events/${event.id}`} tone="secondary" size="sm" cursor={false}>
            公開ページ
          </GameButton>
          <GameButton href={`/admin/proposals?event=${event.id}`} tone="secondary" size="sm" cursor={false}>
            このイベントの申請
          </GameButton>
        </div>
      </div>
      <GamePanel tone="lav" className="p-5 sm:p-7">
        <EventForm
          event={{
            id: event.id,
            title: event.title,
            eventType: event.event_type,
            venueId: event.venue_id,
            ticketPrice: event.ticket_price ?? "",
            officialUrl: event.official_url ?? "",
            note: event.note ?? "",
          }}
          appearances={appearances}
          venues={venues}
          songs={songs.map((s) => s.title)}
        />
      </GamePanel>
    </>
  );
}
