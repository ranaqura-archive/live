import type { Metadata } from "next";
import Link from "next/link";
import { appearanceSummaries, listAppearancesForEvents, listEventYears, listEvents, listVenues } from "@/lib/db";
import { EVENT_TYPES, EVENT_TYPE_LABELS, type EventType } from "@/lib/types";
import { EventCard } from "@/components/events/EventCard";
import { GamePanel } from "@/components/ui/GamePanel";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = { title: "イベント" };

const PER_PAGE = 20;

interface SearchParams {
  tab?: string;
  year?: string;
  type?: string;
  venue?: string;
  page?: string;
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const tab: "upcoming" | "past" = sp.tab === "upcoming" ? "upcoming" : "past";
  const year = sp.year && /^\d{4}$/.test(sp.year) ? Number(sp.year) : undefined;
  const type = (EVENT_TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as EventType) : undefined;
  const venueId = sp.venue && /^\d+$/.test(sp.venue) ? Number(sp.venue) : undefined;
  const page = sp.page && /^\d+$/.test(sp.page) ? Math.max(1, Number(sp.page)) : 1;

  const [{ items, total }, years, venues] = await Promise.all([
    listEvents({ tab, year, type, venueId, page, perPage: PER_PAGE }),
    listEventYears(),
    listVenues(),
  ]);
  const ids = items.map((e) => e.id);
  const [appearances, summaries] = await Promise.all([listAppearancesForEvents(ids), appearanceSummaries(ids)]);
  const byEvent = new Map<number, typeof appearances>();
  for (const a of appearances) byEvent.set(a.event_id, [...(byEvent.get(a.event_id) ?? []), a]);
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const pageLink = (p: number) => {
    const q = new URLSearchParams();
    q.set("tab", tab);
    if (year) q.set("year", String(year));
    if (type) q.set("type", type);
    if (venueId) q.set("venue", String(venueId));
    q.set("page", String(p));
    return `/events?${q.toString()}`;
  };

  return (
    <>
      <SectionHeading title="イベント" en="QUEST LOG" accent={0} />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border-2 border-white bg-white/70 p-1 shadow-[0_0_0_2px_var(--color-aqua-deep)]">
          <TabLink href="/events?tab=upcoming" active={tab === "upcoming"}>
            開催予定
          </TabLink>
          <TabLink href="/events?tab=past" active={tab === "past"}>
            過去のライブ
          </TabLink>
        </div>
        <span className="pixel text-xs text-ink-soft">{total} EVENTS</span>
        <Link href="/propose/event" className="btn-game bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-lav-deep)]">
          ＋ イベント情報を申請する
        </Link>
      </div>

      <form method="get" action="/events" className="mb-6 flex flex-wrap items-end gap-2">
        <input type="hidden" name="tab" value={tab} />
        <FilterSelect name="year" label="YEAR" defaultValue={year ? String(year) : ""} ariaLabel="年">
          <option value="">すべて</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="type" label="TYPE" defaultValue={type ?? ""} ariaLabel="種別">
          <option value="">すべて</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {EVENT_TYPE_LABELS[t]}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect name="venue" label="VENUE" defaultValue={venueId ? String(venueId) : ""} ariaLabel="会場">
          <option value="">すべて</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </FilterSelect>
        <button type="submit" className="btn-game bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-aqua-deep)]">
          絞り込む
        </button>
      </form>

      {items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              appearances={byEvent.get(event.id)}
              summary={summaries.get(event.id)}
            />
          ))}
        </div>
      ) : (
        <GamePanel className="p-8 text-center text-sm font-semibold text-ink-soft">
          該当するイベントはまだ登録されていません
        </GamePanel>
      )}

      {pages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3" aria-label="ページ送り">
          {page > 1 && (
            <Link href={pageLink(page - 1)} className="btn-game bg-white px-4 py-2 text-sm [--btn-ring:var(--color-aqua-deep)]">
              ◀ 前へ
            </Link>
          )}
          <span className="pixel text-sm text-ink-soft">
            {page} / {pages}
          </span>
          {page < pages && (
            <Link href={pageLink(page + 1)} className="btn-game bg-white px-4 py-2 text-sm [--btn-ring:var(--color-aqua-deep)]">
              次へ ▶
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-1.5 text-sm font-extrabold transition ${
        active ? "bg-ink text-white" : "text-ink-soft hover:bg-aqua"
      }`}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function FilterSelect({
  name,
  label,
  defaultValue,
  ariaLabel,
  children,
}: {
  name: string;
  label: string;
  defaultValue: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="pixel mb-1 block text-[10px] text-ink-soft">{label}</span>
      <select
        name={name}
        defaultValue={defaultValue}
        aria-label={ariaLabel}
        className="field min-w-[9rem] cursor-pointer py-2 text-sm font-bold"
      >
        {children}
      </select>
    </label>
  );
}
