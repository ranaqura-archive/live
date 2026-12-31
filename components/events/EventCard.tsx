import { pad2, prefectureShort, stageTimeOf, weekdayEn } from "@/lib/format";
import { isUpcoming } from "@/lib/format";
import { appearanceLabel, stageGroups, type Appearance, type AppearanceSummary, type EventWithVenue } from "@/lib/types";
import { EventTypeChip } from "./EventTypeChip";
import { StageTimeBadge } from "./StageTimeBadge";

const PILL = "rounded-full border-2 border-aqua bg-white/80 px-2.5 py-1 text-xs font-bold text-ink-soft";

export type CardAppearance = Pick<
  Appearance,
  "label" | "event_date" | "stage_start" | "stage_end" | "stage_minutes" | "stage_venue_name" | "same_stage"
>;

interface EventCardProps {
  event: EventWithVenue;
  /** Appearances of the event (ordered). Omitted when not loaded. */
  appearances?: CardAppearance[];
  /** Stage / song summary, when known. */
  summary?: AppearanceSummary;
  /** Venue pages: which stage(s) of the event took place there when the event is based elsewhere. */
  stageNote?: string | null;
}

export function EventCard({ event, appearances, summary, stageNote }: EventCardProps) {
  const pref = prefectureShort(event.venue_prefecture);
  // Sets on the same stage are one stage; they count as one here and get a note instead of a second badge.
  const groups = stageGroups(appearances ?? []);
  const stages = groups.length || summary?.count || 0;
  const sets = appearances?.length || summary?.sets || stages;
  const single = stages === 1 && sets === 1 ? appearances?.[0] : undefined;
  const sameStageSets = groups.length > 0 ? Math.max(...groups.map((g) => g.length)) : 1;
  const lastDate = appearances?.at(-1)?.event_date;
  const multiDay = sets > 1 && lastDate && lastDate !== event.event_date;
  const otherVenues = (appearances ?? []).filter((a) => a.stage_venue_name);

  return (
    <a
      href={`/events/${event.id}`}
      className="game-panel block border-aqua-deep p-4 transition hover:-translate-y-0.5 hover:border-lav-deep focus-visible:outline-4 focus-visible:outline-mc-yellow sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-2xl font-black tracking-wide">{event.event_date.replaceAll("-", ".")}</span>
        {multiDay && <span className="text-sm font-black text-ink-soft">〜 {lastDate!.replaceAll("-", ".")}</span>}
        <span className="pixel text-sm text-lav-deep">{weekdayEn(event.event_date)}</span>
        <EventTypeChip type={event.event_type} />
        {isUpcoming(event.event_date) && <span className="pixel text-xs text-mint-deep">UPCOMING</span>}
      </div>
      <h3 className="mt-1.5 font-extrabold leading-snug">{event.title}</h3>
      <p className="mt-1 text-sm font-semibold text-ink-soft">
        <span aria-hidden>📍</span> {event.venue_name}
        {pref && <span className="text-ink-muted">（{pref}）</span>}
      </p>
      {otherVenues.length > 0 && (
        <p className="mt-0.5 text-xs font-bold text-ink-soft">
          <span aria-hidden>📍</span>{" "}
          {otherVenues.map((a) => `${appearanceLabel(a, true) || "STAGE"} @ ${a.stage_venue_name}`).join(" / ")}
        </p>
      )}
      {stageNote && <p className="pixel mt-1 text-[11px] text-lav-deep">{stageNote}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {single ? (
          <StageTimeBadge time={stageTimeOf(single)} />
        ) : stages > 1 ? (
          <span className="pixel rounded-full border-2 border-lav bg-lav px-2.5 py-1 text-xs font-bold text-ink">
            {pad2(stages)} STAGES
          </span>
        ) : null}
        {sameStageSets > 1 && (
          <span className="pixel rounded-full border-2 border-aqua bg-white/80 px-2.5 py-1 text-xs font-bold text-ink-soft">
            同一ステージ {sameStageSets}ライブ
          </span>
        )}
        <span className={PILL}>開場 {event.open_time ?? "—"}</span>
        <span className={PILL}>開演 {event.start_time ?? "—"}</span>
        {summary &&
          (summary.songs > 0 ? (
            <span className="rounded-full border-2 border-lav bg-lav px-2.5 py-1 text-xs font-bold text-ink">♪ 全{summary.songs}曲</span>
          ) : (
            <span className={PILL}>セットリスト未登録</span>
          ))}
      </div>
    </a>
  );
}
