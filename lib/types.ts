/** Event kinds shown on the site. The DB column also still accepts the former values fes / tour, which
 *  db/import/2026-type-consolidation.sql maps onto these (festivals → 対バン, tour dates → 単独). */
export const EVENT_TYPES = ["one_man", "joint", "other"] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  one_man: "単独",
  joint: "対バン",
  other: "その他",
};

export const SECTIONS = ["main", "mc", "encore", "double_encore"] as const;
export type Section = (typeof SECTIONS)[number];

export const SECTION_LABELS: Record<Section, string> = {
  main: "本編",
  mc: "MC",
  encore: "アンコール",
  double_encore: "Wアンコール",
};

export const PROPOSAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type ProposalStatus = (typeof PROPOSAL_STATUSES)[number];

export const PROPOSAL_STATUS_LABELS: Record<ProposalStatus, string> = {
  pending: "審査中",
  approved: "採用",
  rejected: "却下",
};

export interface Venue {
  id: number;
  name: string;
  kana: string | null;
  prefecture: string | null;
  city: string | null;
  address: string | null;
  capacity: number | null;
  url: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventRow {
  id: number;
  title: string;
  event_type: EventType;
  /** Date of the first appearance (YYYY-MM-DD). Kept in sync by the admin action. */
  event_date: string;
  /** 開場 / 開演 are not recorded on the site (the DB columns exist but stay unused). */
  venue_id: number;
  ticket_price: string | null;
  official_url: string | null;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventWithVenue extends EventRow {
  venue_name: string;
  venue_prefecture: string | null;
  venue_city: string | null;
  venue_address: string | null;
  venue_capacity: number | null;
  venue_url: string | null;
}

/** One set on a stage: a date + 持ち時間 (+ setlist). An event has one or more. */
export interface Appearance {
  id: number;
  event_id: number;
  position: number;
  label: string | null;
  event_date: string;
  stage_start: string | null;
  stage_end: string | null;
  stage_minutes: number | null;
  uses_se: number | null;
  note: string | null;
  /** Venue of this stage when it differs from the event's venue; NULL = same as the event. */
  venue_id: number | null;
  /** 1 = another set on the same stage as the appearance before it (counts as the same stage). */
  same_stage: number;
  /** Name of the stage venue (joined by the list queries; absent for bare rows). */
  stage_venue_name?: string | null;
  created_at: string;
  updated_at: string;
}

/** The stages of an event in order: each entry holds the sets performed on one of its stages. */
export function stageGroups<T extends Pick<Appearance, "same_stage">>(apps: T[]): T[][] {
  const groups: T[][] = [];
  for (const a of apps) {
    const last = groups.at(-1);
    if (a.same_stage && last) last.push(a);
    else groups.push([a]);
  }
  return groups;
}

export interface SetlistItem {
  id: number;
  appearance_id: number;
  position: number;
  title: string;
  section: Section;
  note: string | null;
}

export interface SetlistItemInput {
  title: string;
  section: Section;
  note: string | null;
}

export interface Proposal {
  id: number;
  appearance_id: number;
  event_id: number;
  submitter_name: string | null;
  source_url: string | null;
  comment: string | null;
  items_json: string;
  status: ProposalStatus;
  reviewer_note: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  ip_hash: string | null;
  created_at: string;
}

export interface ProposalWithEvent extends Proposal {
  event_title: string;
  venue_name: string;
  appearance_label: string | null;
  appearance_date: string;
}

/** One appearance of a proposed event (event_proposals.stages_json). */
export interface EventProposalStage {
  label: string | null;
  date: string;
  start: string | null;
  end: string | null;
  minutes: number | null;
  usesSe: boolean | null;
  note: string | null;
}

/** An anonymous proposal of event information; approving it creates the event. */
export interface EventProposal {
  id: number;
  title: string;
  event_type: EventType;
  venue_name: string;
  venue_prefecture: string | null;
  venue_city: string | null;
  official_url: string | null;
  note: string | null;
  stages_json: string;
  submitter_name: string | null;
  source_url: string | null;
  comment: string | null;
  status: ProposalStatus;
  reviewer_note: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  ip_hash: string | null;
  created_event_id: number | null;
  created_at: string;
}

export function parseStagesJson(json: string): EventProposalStage[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is Record<string, unknown> => x !== null && typeof x === "object" && typeof x.date === "string")
      .map((x) => ({
        label: typeof x.label === "string" && x.label.trim() ? x.label.trim() : null,
        date: x.date as string,
        start: typeof x.start === "string" && x.start ? x.start : null,
        end: typeof x.end === "string" && x.end ? x.end : null,
        minutes: typeof x.minutes === "number" ? x.minutes : null,
        usesSe: typeof x.usesSe === "boolean" ? x.usesSe : null,
        note: typeof x.note === "string" && x.note.trim() ? x.note.trim() : null,
      }));
  } catch {
    return [];
  }
}

export interface Song {
  id: number;
  title: string;
  note: string | null;
}

/** Visitor requests and error reports (the `requests` table). */
export const REQUEST_CATEGORIES = ["request", "report", "other"] as const;
export type RequestCategory = (typeof REQUEST_CATEGORIES)[number];
export const REQUEST_CATEGORY_LABELS: Record<RequestCategory, string> = {
  request: "ご要望",
  report: "誤りの報告",
  other: "その他",
};
export const REQUEST_STATUSES = ["open", "done"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: "未対応",
  done: "対応済み",
};

export interface SiteRequest {
  id: number;
  category: RequestCategory;
  body: string;
  page_url: string | null;
  submitter_name: string | null;
  status: RequestStatus;
  admin_note: string | null;
  ip_hash: string | null;
  created_at: string;
  updated_at: string;
}

/** A visitor account, identified by a recovery code of which only the hash is stored. */
export interface UserRow {
  id: number;
  code_hash: string;
  /** Display name chosen by the visitor; "" until set. */
  name: string;
  created_at: string;
  updated_at: string;
}

/** One recorded target (member or 囲み) of one event, with the event it belongs to. */
export interface MyRecordEntry {
  event_id: number;
  event_title: string;
  event_type: EventType;
  event_date: string;
  venue_name: string;
  venue_prefecture: string | null;
  target_key: string;
  cheki: number;
  photo: number;
  video: number;
}

export interface MyRecordCounts {
  cheki: number;
  photo: number;
  video: number;
}

export interface VenueInput {
  name: string;
  kana?: string;
  prefecture?: string;
  city?: string;
  address?: string;
  capacity?: number;
  url?: string;
  note?: string;
}

export interface EventInput {
  title: string;
  eventType: EventType;
  eventDate: string;
  venueId: number;
  ticketPrice?: string;
  officialUrl?: string;
  note?: string;
}

export interface AppearanceInput {
  /** Present when editing an existing appearance. */
  id?: number;
  label?: string;
  date: string;
  stageStart?: string;
  stageEnd?: string;
  stageMinutes?: number;
  usesSe?: boolean;
  note?: string;
  /** Set only when the stage is at another venue than the event. */
  venueId?: number;
  /** True for a set that followed on the same stage as the previous appearance. */
  sameStage?: boolean;
  /** Empty = leave the current setlist untouched, unless `clear` is set. */
  items: SetlistItemInput[];
  clear?: boolean;
}

/** Per-event summary used by cards: how many stages (sets on the same stage count once) and songs are registered. */
export interface AppearanceSummary {
  count: number;
  /** Sets in total, several per stage possible. */
  sets: number;
  songs: number;
  hasSetlist: boolean;
}

export function parseItemsJson(json: string): SetlistItemInput[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is SetlistItemInput =>
          x !== null &&
          typeof x === "object" &&
          typeof x.title === "string" &&
          (SECTIONS as readonly string[]).includes(x.section),
      )
      .map((x) => ({
        title: x.title,
        section: x.section,
        note: typeof x.note === "string" && x.note.trim() ? x.note.trim() : null,
      }));
  } catch {
    return [];
  }
}

/** Songs only (MC rows excluded) — used for "全N曲" counts. */
export function countSongs(items: Pick<SetlistItemInput, "section">[]): number {
  return items.filter((i) => i.section !== "mc").length;
}

/** "DAY1", "1回目", … Falls back to the date when an event has several appearances without labels. */
export function appearanceLabel(app: Pick<Appearance, "label" | "event_date">, multiple: boolean): string {
  if (app.label) return app.label;
  return multiple ? app.event_date.slice(5).replace("-", "/") : "";
}
