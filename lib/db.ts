import { env } from "cloudflare:workers";
import type {
  Appearance,
  AppearanceInput,
  AppearanceSummary,
  EventInput,
  EventProposal,
  EventProposalStage,
  EventType,
  EventWithVenue,
  MyRecordCounts,
  MyRecordEntry,
  Proposal,
  ProposalStatus,
  ProposalWithEvent,
  RequestCategory,
  RequestStatus,
  SetlistItem,
  SetlistItemInput,
  SiteRequest,
  Song,
  UserRow,
  Venue,
  VenueInput,
} from "./types";
import { parseItemsJson, parseStagesJson } from "./types";
import { todayJST } from "./format";

export function db() {
  return env.DB;
}

const EVENT_SELECT = `
  SELECT e.*,
         v.name AS venue_name, v.prefecture AS venue_prefecture, v.city AS venue_city,
         v.address AS venue_address, v.capacity AS venue_capacity, v.url AS venue_url
  FROM events e
  JOIN venues v ON v.id = e.venue_id`;

/** Appearances with the name of their own venue, when the stage is not at the event's venue. */
const APPEARANCE_SELECT = `
  SELECT a.*, sv.name AS stage_venue_name
  FROM appearances a
  LEFT JOIN venues sv ON sv.id = a.venue_id`;

/** Events that took place at a venue: as the event's venue or as the venue of one of its stages. */
const AT_VENUE = "(e.venue_id = ? OR EXISTS (SELECT 1 FROM appearances a WHERE a.event_id = e.id AND a.venue_id = ?))";

const now = () => new Date().toISOString();
const placeholders = (n: number) => Array.from({ length: n }, () => "?").join(",");

/** D1 allows at most 100 bound parameters per statement, so large id lists are queried in chunks. */
const IN_CHUNK = 90;
function chunks<T>(list: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += IN_CHUNK) out.push(list.slice(i, i + IN_CHUNK));
  return out;
}

/* ---------------- public reads: events ---------------- */

export async function listUpcomingEvents(limit = 4): Promise<EventWithVenue[]> {
  const { results } = await db()
    .prepare(`${EVENT_SELECT} WHERE e.event_date >= ? ORDER BY e.event_date ASC, e.id ASC LIMIT ?`)
    .bind(todayJST(), limit)
    .all<EventWithVenue>();
  return results;
}

export interface EventFilters {
  tab: "upcoming" | "past";
  year?: number;
  type?: EventType;
  venueId?: number;
  page: number;
  perPage: number;
}

export async function listEvents(f: EventFilters): Promise<{ items: EventWithVenue[]; total: number }> {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (f.tab === "upcoming") {
    where.push("e.event_date >= ?");
    args.push(todayJST());
  } else {
    where.push("e.event_date < ?");
    args.push(todayJST());
  }
  if (f.year) {
    where.push("substr(e.event_date, 1, 4) = ?");
    args.push(String(f.year));
  }
  if (f.type) {
    where.push("e.event_type = ?");
    args.push(f.type);
  }
  if (f.venueId) {
    where.push(AT_VENUE);
    args.push(f.venueId, f.venueId);
  }
  const clause = `WHERE ${where.join(" AND ")}`;
  const order = f.tab === "upcoming" ? "ASC" : "DESC";
  const total = (
    await db().prepare(`SELECT COUNT(*) AS n FROM events e ${clause}`).bind(...args).first<{ n: number }>()
  )?.n;
  const { results } = await db()
    .prepare(`${EVENT_SELECT} ${clause} ORDER BY e.event_date ${order}, e.id ${order} LIMIT ? OFFSET ?`)
    .bind(...args, f.perPage, (f.page - 1) * f.perPage)
    .all<EventWithVenue>();
  return { items: results, total: total ?? 0 };
}

export async function listEventYears(): Promise<number[]> {
  const { results } = await db()
    .prepare("SELECT DISTINCT substr(event_date, 1, 4) AS y FROM events ORDER BY y DESC")
    .all<{ y: string }>();
  return results.map((r) => Number(r.y));
}

export async function getEvent(id: number): Promise<EventWithVenue | null> {
  const row = await db().prepare(`${EVENT_SELECT} WHERE e.id = ?`).bind(id).first<EventWithVenue>();
  return row ?? null;
}

/** Every event, newest first — for <select> pickers and admin lists. */
export async function listAllEvents(limit = 2000): Promise<EventWithVenue[]> {
  const { results } = await db()
    .prepare(`${EVENT_SELECT} ORDER BY e.event_date DESC, e.id DESC LIMIT ?`)
    .bind(limit)
    .all<EventWithVenue>();
  return results;
}

export type EventAtVenue = EventWithVenue & {
  /** Label of the stage held at this venue when the event itself is based elsewhere (e.g. "DAY2"). */
  stage_here: string | null;
};

export async function listEventsByVenue(venueId: number, limit = 200): Promise<EventAtVenue[]> {
  const { results } = await db()
    .prepare(
      `SELECT e.*, v.name AS venue_name, v.prefecture AS venue_prefecture, v.city AS venue_city,
              v.address AS venue_address, v.capacity AS venue_capacity, v.url AS venue_url,
              (SELECT a.label FROM appearances a WHERE a.event_id = e.id AND a.venue_id = ?
                ORDER BY a.position LIMIT 1) AS stage_here
       FROM events e
       JOIN venues v ON v.id = e.venue_id
       WHERE ${AT_VENUE} ORDER BY e.event_date DESC, e.id DESC LIMIT ?`,
    )
    .bind(venueId, venueId, venueId, limit)
    .all<EventAtVenue>();
  return results;
}

export interface SiteStats {
  events: number;
  venues: number;
  setlists: number;
  /** Setlist proposals waiting for review. */
  pending: number;
  /** Event information proposals waiting for review. */
  pendingEvents: number;
  /** Visitor requests / error reports not marked as done yet. */
  openRequests: number;
}

export async function getStats(): Promise<SiteStats> {
  const row = await db()
    .prepare(
      `SELECT (SELECT COUNT(*) FROM events) AS events,
              (SELECT COUNT(*) FROM venues) AS venues,
              (SELECT COUNT(*) FROM appearances a
                WHERE EXISTS (SELECT 1 FROM setlist_items s WHERE s.appearance_id = a.id)) AS setlists,
              (SELECT COUNT(*) FROM setlist_proposals WHERE status = 'pending') AS pending,
              (SELECT COUNT(*) FROM event_proposals WHERE status = 'pending') AS pendingEvents,
              (SELECT COUNT(*) FROM requests WHERE status = 'open') AS openRequests`,
    )
    .first<SiteStats>();
  return row ?? { events: 0, venues: 0, setlists: 0, pending: 0, pendingEvents: 0, openRequests: 0 };
}

/* ---------------- public reads: appearances + setlists ---------------- */

export async function listAppearancesForEvents(eventIds: number[]): Promise<Appearance[]> {
  if (eventIds.length === 0) return [];
  const results: Appearance[] = [];
  for (const part of chunks(eventIds)) {
    const { results: rows } = await db()
      .prepare(
        `${APPEARANCE_SELECT} WHERE a.event_id IN (${placeholders(part.length)}) ORDER BY a.event_date ASC, a.position ASC, a.id ASC`,
      )
      .bind(...part)
      .all<Appearance>();
    results.push(...rows);
  }
  return results;
}

export const listAppearancesForEvent = async (eventId: number) => listAppearancesForEvents([eventId]);

export type AppearanceWithEvent = Appearance & { event: EventWithVenue };

export async function getAppearance(id: number): Promise<AppearanceWithEvent | null> {
  const a = await db().prepare("SELECT * FROM appearances WHERE id = ?").bind(id).first<Appearance>();
  if (!a) return null;
  const event = await getEvent(a.event_id);
  return event ? { ...a, event } : null;
}

/** eventId → number of stages (sets on the same stage count once), sets, songs (MC excluded) and whether any setlist exists. */
export async function appearanceSummaries(eventIds: number[]): Promise<Map<number, AppearanceSummary>> {
  const map = new Map<number, AppearanceSummary>();
  for (const part of chunks(eventIds)) {
    const { results } = await db()
      .prepare(
        `SELECT a.event_id,
                COUNT(DISTINCT CASE WHEN a.same_stage = 0 THEN a.id END) AS count,
                COUNT(DISTINCT a.id) AS sets,
                COUNT(CASE WHEN s.section != 'mc' THEN s.id END) AS songs
         FROM appearances a
         LEFT JOIN setlist_items s ON s.appearance_id = a.id
         WHERE a.event_id IN (${placeholders(part.length)})
         GROUP BY a.event_id`,
      )
      .bind(...part)
      .all<{ event_id: number; count: number; sets: number; songs: number }>();
    for (const r of results)
      map.set(r.event_id, { count: r.count, sets: r.sets, songs: r.songs, hasSetlist: r.songs > 0 });
  }
  return map;
}

/** Every appearance with its event, newest first — for the proposal form's pickers. */
export async function listAllAppearances(limit = 3000): Promise<AppearanceWithEvent[]> {
  const [events, { results }] = await Promise.all([
    listAllEvents(limit),
    db()
      .prepare(`${APPEARANCE_SELECT} ORDER BY a.event_date DESC, a.event_id DESC, a.position ASC LIMIT ?`)
      .bind(limit)
      .all<Appearance>(),
  ]);
  const byId = new Map(events.map((e) => [e.id, e] as const));
  return results.flatMap((a) => {
    const event = byId.get(a.event_id);
    return event ? [{ ...a, event }] : [];
  });
}

export async function getSetlist(appearanceId: number): Promise<SetlistItem[]> {
  const { results } = await db()
    .prepare("SELECT * FROM setlist_items WHERE appearance_id = ? ORDER BY position ASC")
    .bind(appearanceId)
    .all<SetlistItem>();
  return results;
}

/** Setlists for many appearances in one query, grouped by appearance id. */
export async function getSetlists(appearanceIds: number[]): Promise<Map<number, SetlistItem[]>> {
  const map = new Map<number, SetlistItem[]>();
  for (const part of chunks(appearanceIds)) {
    const { results } = await db()
      .prepare(
        `SELECT * FROM setlist_items WHERE appearance_id IN (${placeholders(part.length)}) ORDER BY position ASC`,
      )
      .bind(...part)
      .all<SetlistItem>();
    for (const item of results) map.set(item.appearance_id, [...(map.get(item.appearance_id) ?? []), item]);
  }
  return map;
}

export type RecentSetlist = AppearanceWithEvent & { items: SetlistItem[] };

export async function listRecentSetlists(limit = 5): Promise<RecentSetlist[]> {
  const { results: appearances } = await db()
    .prepare(
      `${APPEARANCE_SELECT}
       WHERE a.event_date < ? AND EXISTS (SELECT 1 FROM setlist_items s WHERE s.appearance_id = a.id)
       ORDER BY a.event_date DESC, a.event_id DESC, a.position ASC LIMIT ?`,
    )
    .bind(todayJST(), limit)
    .all<Appearance>();
  if (appearances.length === 0) return [];
  const items = await getSetlists(appearances.map((a) => a.id));
  const out: RecentSetlist[] = [];
  for (const a of appearances) {
    const event = await getEvent(a.event_id);
    if (event) out.push({ ...a, event, items: items.get(a.id) ?? [] });
  }
  return out;
}

/* ---------------- public reads: venues, songs ---------------- */

export type VenueWithCount = Venue & { event_count: number };

/**
 * Events per venue in one pass (the event's own venue + the venue of any of its stages). A correlated
 * COUNT (…) OR EXISTS (…) per venue would scan the events table once per venue, which on D1's free tier
 * (5 million rows read a day) used up the daily quota after about 150 list views.
 */
export async function listVenues(): Promise<VenueWithCount[]> {
  const { results } = await db()
    .prepare(
      `SELECT v.*, COUNT(av.event_id) AS event_count
       FROM venues v
       LEFT JOIN (SELECT e.id AS event_id, e.venue_id AS venue_id FROM events e
                  UNION
                  SELECT e.id, a.venue_id FROM appearances a JOIN events e ON e.id = a.event_id
                  WHERE a.venue_id IS NOT NULL) av ON av.venue_id = v.id
       GROUP BY v.id
       ORDER BY v.prefecture ASC, v.kana ASC, v.name ASC`,
    )
    .all<VenueWithCount>();
  return results;
}

export async function getVenue(id: number): Promise<Venue | null> {
  const row = await db().prepare("SELECT * FROM venues WHERE id = ?").bind(id).first<Venue>();
  return row ?? null;
}

export async function listSongs(): Promise<Song[]> {
  const { results } = await db().prepare("SELECT * FROM songs ORDER BY title ASC").all<Song>();
  return results;
}

/* ---------------- public reads: rankings (per year) ---------------- */

// Rankings count stages that have already taken place (event_date <= today in JST).

/** Years with at least one appearance, newest first. */
export async function listAppearanceYears(): Promise<number[]> {
  const { results } = await db()
    .prepare("SELECT DISTINCT substr(event_date, 1, 4) AS y FROM appearances ORDER BY y DESC")
    .all<{ y: string }>();
  return results.map((r) => Number(r.y));
}

export interface YearSummary {
  /** Live events (その他 — オフ会, 特典会, … — is left out of the rankings). */
  events: number;
  /** Stages; sets on the same stage count once. */
  stages: number;
  /** Different songs performed. */
  songs: number;
  /** Song performances in total (MC rows excluded). */
  performances: number;
}

export async function getYearSummary(year: number): Promise<YearSummary> {
  const row = await db()
    .prepare(
      `SELECT COUNT(DISTINCT a.event_id) AS events,
              COUNT(DISTINCT CASE WHEN a.same_stage = 0 THEN a.id END) AS stages,
              COUNT(DISTINCT CASE WHEN s.section != 'mc' THEN s.title END) AS songs,
              COUNT(CASE WHEN s.section != 'mc' THEN s.id END) AS performances
       FROM appearances a
       JOIN events e ON e.id = a.event_id
       LEFT JOIN setlist_items s ON s.appearance_id = a.id
       WHERE substr(a.event_date, 1, 4) = ? AND a.event_date <= ? AND e.event_type != 'other'`,
    )
    .bind(String(year), todayJST())
    .first<YearSummary>();
  return row ?? { events: 0, stages: 0, songs: 0, performances: 0 };
}

export interface VenueRankingRow {
  venue_id: number;
  name: string;
  prefecture: string | null;
  city: string | null;
  /** Stages performed at this venue (sets on the same stage count once). */
  stages: number;
  /** Distinct events; an event with several stages here counts once. */
  events: number;
}

/** Venues by the number of stages performed there in the year (a stage at another venue than its event counts
 *  there; その他 events are left out). */
export async function venueRanking(year: number): Promise<VenueRankingRow[]> {
  const { results } = await db()
    .prepare(
      `SELECT v.id AS venue_id, v.name, v.prefecture, v.city,
              COUNT(DISTINCT CASE WHEN a.same_stage = 0 THEN a.id END) AS stages, COUNT(DISTINCT a.event_id) AS events
       FROM appearances a
       JOIN events e ON e.id = a.event_id
       JOIN venues v ON v.id = COALESCE(a.venue_id, e.venue_id)
       WHERE substr(a.event_date, 1, 4) = ? AND a.event_date <= ? AND e.event_type != 'other'
       GROUP BY v.id
       ORDER BY stages DESC, events DESC, v.name ASC`,
    )
    .bind(String(year), todayJST())
    .all<VenueRankingRow>();
  return results;
}

export interface SongRankingRow {
  title: string;
  /** Times performed in the year. */
  count: number;
  first_date: string;
  last_date: string;
}

/** Songs by the number of performances in the year. MC rows are excluded; encores count. */
export async function songRanking(year: number): Promise<SongRankingRow[]> {
  const { results } = await db()
    .prepare(
      `SELECT s.title, COUNT(*) AS count, MIN(a.event_date) AS first_date, MAX(a.event_date) AS last_date
       FROM setlist_items s
       JOIN appearances a ON a.id = s.appearance_id
       WHERE s.section != 'mc' AND substr(a.event_date, 1, 4) = ? AND a.event_date <= ?
       GROUP BY s.title
       ORDER BY count DESC, first_date ASC, s.title ASC`,
    )
    .bind(String(year), todayJST())
    .all<SongRankingRow>();
  return results;
}

/* ---------------- proposals ---------------- */

export interface CreateProposalInput {
  appearanceId: number;
  eventId: number;
  submitterName: string | null;
  sourceUrl: string | null;
  comment: string | null;
  items: SetlistItemInput[];
  ipHash: string | null;
}

export async function createProposal(input: CreateProposalInput): Promise<number> {
  const result = await db()
    .prepare(
      `INSERT INTO setlist_proposals
         (appearance_id, event_id, submitter_name, source_url, comment, items_json, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.appearanceId,
      input.eventId,
      input.submitterName,
      input.sourceUrl,
      input.comment,
      JSON.stringify(input.items),
      input.ipHash,
    )
    .run();
  return result.meta.last_row_id;
}

/** Submissions of the last hour (setlist proposals, event proposals and requests share the limit). */
export async function proposalCountSince(ipHash: string, isoSince: string): Promise<number> {
  const row = await db()
    .prepare(
      `SELECT (SELECT COUNT(*) FROM setlist_proposals WHERE ip_hash = ? AND created_at > ?)
            + (SELECT COUNT(*) FROM event_proposals WHERE ip_hash = ? AND created_at > ?)
            + (SELECT COUNT(*) FROM requests WHERE ip_hash = ? AND created_at > ?) AS n`,
    )
    .bind(ipHash, isoSince, ipHash, isoSince, ipHash, isoSince)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export type ProposalCounts = Record<ProposalStatus | "all", number>;

/** status → count, with a zero for every status that has no rows. */
export async function proposalStatusCounts(): Promise<ProposalCounts> {
  const { results } = await db()
    .prepare("SELECT status, COUNT(*) AS n FROM setlist_proposals GROUP BY status")
    .all<{ status: ProposalStatus; n: number }>();
  const counts: ProposalCounts = { all: 0, pending: 0, approved: 0, rejected: 0 };
  for (const r of results) {
    counts[r.status] = r.n;
    counts.all += r.n;
  }
  return counts;
}

const PROPOSAL_SELECT = `
  SELECT p.*, e.title AS event_title, e.event_date, v.name AS venue_name,
         a.label AS appearance_label, a.event_date AS appearance_date
  FROM setlist_proposals p
  JOIN appearances a ON a.id = p.appearance_id
  JOIN events e ON e.id = p.event_id
  JOIN venues v ON v.id = e.venue_id`;

export type ProposalListItem = ProposalWithEvent & { item_count: number };

export async function listProposals(status: ProposalStatus | undefined): Promise<ProposalListItem[]> {
  const where = status ? "WHERE p.status = ?" : "";
  const stmt = db().prepare(
    `${PROPOSAL_SELECT} ${where}
     ORDER BY CASE p.status WHEN 'pending' THEN 0 ELSE 1 END, p.created_at DESC, p.id DESC
     LIMIT 300`,
  );
  const { results } = await (status ? stmt.bind(status) : stmt).all<ProposalWithEvent>();
  return results.map(countItems);
}

export async function listProposalsForEvent(eventId: number): Promise<ProposalListItem[]> {
  const { results } = await db()
    .prepare(`${PROPOSAL_SELECT} WHERE p.event_id = ? ORDER BY p.created_at DESC`)
    .bind(eventId)
    .all<ProposalWithEvent>();
  return results.map(countItems);
}

function countItems(p: ProposalWithEvent): ProposalListItem {
  return { ...p, item_count: parseItemsJson(p.items_json).length };
}

export type ProposalDetail = ProposalWithEvent & { appearance: AppearanceWithEvent; items: SetlistItemInput[] };

export async function getProposal(id: number): Promise<ProposalDetail | null> {
  const p = await db().prepare(`${PROPOSAL_SELECT} WHERE p.id = ?`).bind(id).first<ProposalWithEvent>();
  if (!p) return null;
  const appearance = await getAppearance(p.appearance_id);
  if (!appearance) return null;
  return { ...p, appearance, items: parseItemsJson(p.items_json) };
}

export async function setProposalStatus(
  id: number,
  status: ProposalStatus,
  reviewerNote: string | null,
  reviewedBy: string,
): Promise<void> {
  await db()
    .prepare(
      "UPDATE setlist_proposals SET status = ?, reviewer_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?",
    )
    .bind(status, reviewerNote, now(), reviewedBy, id)
    .run();
}

/** Makes the proposal the appearance's official setlist. Runs as a single D1 transaction. */
export async function approveProposal(id: number, reviewedBy: string): Promise<boolean> {
  const proposal = await db()
    .prepare("SELECT * FROM setlist_proposals WHERE id = ? AND status != 'approved'")
    .bind(id)
    .first<Proposal>();
  if (!proposal) return false;
  const items = parseItemsJson(proposal.items_json);
  if (items.length === 0) return false;

  await db().batch([
    ...replaceSetlistStatements(proposal.appearance_id, items),
    db()
      .prepare(
        "UPDATE setlist_proposals SET status = 'approved', reviewed_at = ?, reviewed_by = ? WHERE id = ?",
      )
      .bind(now(), reviewedBy, id),
  ]);
  return true;
}

/* ---------------- event proposals ---------------- */

export interface CreateEventProposalInput {
  title: string;
  eventType: EventType;
  venueName: string;
  venuePrefecture: string | null;
  venueCity: string | null;
  officialUrl: string | null;
  note: string | null;
  stages: EventProposalStage[];
  submitterName: string | null;
  sourceUrl: string | null;
  comment: string | null;
  ipHash: string | null;
}

export async function createEventProposal(input: CreateEventProposalInput): Promise<number> {
  const result = await db()
    .prepare(
      `INSERT INTO event_proposals
         (title, event_type, venue_name, venue_prefecture, venue_city, official_url, note, stages_json,
          submitter_name, source_url, comment, ip_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      input.title,
      input.eventType,
      input.venueName,
      input.venuePrefecture,
      input.venueCity,
      input.officialUrl,
      input.note,
      JSON.stringify(input.stages),
      input.submitterName,
      input.sourceUrl,
      input.comment,
      input.ipHash,
    )
    .run();
  return result.meta.last_row_id;
}

export async function eventProposalStatusCounts(): Promise<ProposalCounts> {
  const { results } = await db()
    .prepare("SELECT status, COUNT(*) AS n FROM event_proposals GROUP BY status")
    .all<{ status: ProposalStatus; n: number }>();
  const counts: ProposalCounts = { all: 0, pending: 0, approved: 0, rejected: 0 };
  for (const r of results) {
    counts[r.status] = r.n;
    counts.all += r.n;
  }
  return counts;
}

/** Newest first, pending ones before the rest. */
export async function listEventProposals(status: ProposalStatus | undefined): Promise<EventProposal[]> {
  const where = status ? "WHERE status = ?" : "";
  const stmt = db().prepare(
    `SELECT * FROM event_proposals ${where}
     ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC, id DESC
     LIMIT 300`,
  );
  const { results } = await (status ? stmt.bind(status) : stmt).all<EventProposal>();
  return results;
}

export type EventProposalDetail = EventProposal & { stages: EventProposalStage[] };

export async function getEventProposal(id: number): Promise<EventProposalDetail | null> {
  const p = await db().prepare("SELECT * FROM event_proposals WHERE id = ?").bind(id).first<EventProposal>();
  return p ? { ...p, stages: parseStagesJson(p.stages_json) } : null;
}

export async function setEventProposalStatus(
  id: number,
  status: ProposalStatus,
  reviewerNote: string | null,
  reviewedBy: string,
): Promise<void> {
  await db()
    .prepare("UPDATE event_proposals SET status = ?, reviewer_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?")
    .bind(status, reviewerNote, now(), reviewedBy, id)
    .run();
}

/**
 * Approve: creates the venue when its name is unknown, the event and one appearance per stage, and marks
 * the proposal approved — as one D1 transaction. The event id travels through the proposal row so every
 * statement resolves it without relying on last_insert_rowid() after later inserts. Returns the event id.
 */
export async function approveEventProposal(id: number, reviewedBy: string): Promise<number | null> {
  const proposal = await db()
    .prepare("SELECT * FROM event_proposals WHERE id = ? AND status != 'approved'")
    .bind(id)
    .first<EventProposal>();
  if (!proposal) return null;
  const stages = parseStagesJson(proposal.stages_json);
  if (stages.length === 0) return null;
  const eventDate = stages.map((s) => s.date).sort()[0];

  await db().batch([
    db()
      .prepare(`INSERT INTO venues (name, prefecture, city)
                SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM venues WHERE name = ?)`)
      .bind(proposal.venue_name, proposal.venue_prefecture, proposal.venue_city, proposal.venue_name),
    db()
      .prepare(
        `INSERT INTO events (title, event_type, event_date, venue_id, official_url, note)
         SELECT ?, ?, ?, (SELECT id FROM venues WHERE name = ?), ?, ?`,
      )
      .bind(proposal.title, proposal.event_type, eventDate, proposal.venue_name, proposal.official_url, proposal.note),
    db()
      .prepare("UPDATE event_proposals SET status = 'approved', reviewed_at = ?, reviewed_by = ?, created_event_id = last_insert_rowid() WHERE id = ?")
      .bind(now(), reviewedBy, id),
    ...stages.map((s, i) =>
      db()
        .prepare(
          `INSERT INTO appearances (event_id, position, label, event_date, stage_start, stage_end, stage_minutes, uses_se, note, same_stage)
           SELECT created_event_id, ?, ?, ?, ?, ?, ?, ?, ?, 0 FROM event_proposals WHERE id = ?`,
        )
        .bind(i, s.label, s.date, s.start, s.end, s.minutes, s.usesSe === null ? null : s.usesSe ? 1 : 0, s.note, id),
    ),
  ]);
  const row = await db().prepare("SELECT created_event_id FROM event_proposals WHERE id = ?").bind(id).first<{ created_event_id: number | null }>();
  return row?.created_event_id ?? null;
}

/* ---------------- requests (ご要望・誤りの報告) ---------------- */

export interface CreateRequestInput {
  category: RequestCategory;
  body: string;
  pageUrl: string | null;
  submitterName: string | null;
  ipHash: string | null;
}

export async function createRequest(input: CreateRequestInput): Promise<number> {
  const result = await db()
    .prepare("INSERT INTO requests (category, body, page_url, submitter_name, ip_hash) VALUES (?, ?, ?, ?, ?)")
    .bind(input.category, input.body, input.pageUrl, input.submitterName, input.ipHash)
    .run();
  return result.meta.last_row_id;
}

export type RequestCounts = Record<RequestStatus | "all", number>;

export async function requestStatusCounts(): Promise<RequestCounts> {
  const { results } = await db()
    .prepare("SELECT status, COUNT(*) AS n FROM requests GROUP BY status")
    .all<{ status: RequestStatus; n: number }>();
  const counts: RequestCounts = { all: 0, open: 0, done: 0 };
  for (const r of results) {
    counts[r.status] = r.n;
    counts.all += r.n;
  }
  return counts;
}

/** Newest first; `undefined` lists everything. */
export async function listRequests(status: RequestStatus | undefined): Promise<SiteRequest[]> {
  const where = status ? "WHERE status = ?" : "";
  const stmt = db().prepare(`SELECT * FROM requests ${where} ORDER BY created_at DESC, id DESC LIMIT 300`);
  const { results } = await (status ? stmt.bind(status) : stmt).all<SiteRequest>();
  return results;
}

export async function setRequestStatus(id: number, status: RequestStatus): Promise<void> {
  await db().prepare("UPDATE requests SET status = ?, updated_at = ? WHERE id = ?").bind(status, now(), id).run();
}

/* ---------------- visitor accounts + MY RECORD ---------------- */

/** Creates an account for the hash of a recovery code. Returns users.id. */
export async function createAccount(codeHash: string): Promise<number> {
  const result = await db().prepare("INSERT INTO users (code_hash) VALUES (?)").bind(codeHash).run();
  return result.meta.last_row_id;
}

/** The account a recovery code belongs to, looked up by the hash of the code. */
export async function findAccountByCodeHash(codeHash: string): Promise<UserRow | null> {
  const row = await db().prepare("SELECT * FROM users WHERE code_hash = ?").bind(codeHash).first<UserRow>();
  return row ?? null;
}

/** Issues a new recovery code (its hash) for an account; the previous code stops working. */
export async function replaceAccountCode(id: number, codeHash: string): Promise<void> {
  await db().prepare("UPDATE users SET code_hash = ?, updated_at = ? WHERE id = ?").bind(codeHash, now(), id).run();
}

export async function renameAccount(id: number, name: string): Promise<void> {
  await db().prepare("UPDATE users SET name = ?, updated_at = ? WHERE id = ?").bind(name, now(), id).run();
}

export type AccountAttemptKind = "create" | "restore";

/** Counts an account creation / restore attempt and prunes those older than a day: the table only feeds the rate limit. */
export async function recordAccountAttempt(ipHash: string, kind: AccountAttemptKind): Promise<void> {
  await db().batch([
    db().prepare("INSERT INTO account_attempts (ip_hash, kind, created_at) VALUES (?, ?, ?)").bind(ipHash, kind, now()),
    db()
      .prepare("DELETE FROM account_attempts WHERE created_at < ?")
      .bind(new Date(Date.now() - 24 * 3600 * 1000).toISOString()),
  ]);
}

export async function accountAttemptsSince(ipHash: string, kind: AccountAttemptKind, isoSince: string): Promise<number> {
  const row = await db()
    .prepare("SELECT COUNT(*) AS n FROM account_attempts WHERE ip_hash = ? AND kind = ? AND created_at > ?")
    .bind(ipHash, kind, isoSince)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

export async function getUserById(id: number): Promise<UserRow | null> {
  const row = await db().prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
  return row ?? null;
}

/** Counts per target a visitor recorded for one event; only targets that have a row are present. */
export async function getMyRecordForEvent(userId: number, eventId: number): Promise<Record<string, MyRecordCounts>> {
  const { results } = await db()
    .prepare("SELECT target_key, cheki, photo, video FROM my_records WHERE user_id = ? AND event_id = ?")
    .bind(userId, eventId)
    .all<MyRecordCounts & { target_key: string }>();
  return Object.fromEntries(results.map((r) => [r.target_key, { cheki: r.cheki, photo: r.photo, video: r.video }]));
}

/** Every record of one visitor, newest event first. /me derives the totals from this list. */
export async function listMyRecords(userId: number): Promise<MyRecordEntry[]> {
  const { results } = await db()
    .prepare(
      `SELECT r.event_id, r.target_key, r.cheki, r.photo, r.video,
              e.title AS event_title, e.event_type, e.event_date,
              v.name AS venue_name, v.prefecture AS venue_prefecture
       FROM my_records r
       JOIN events e ON e.id = r.event_id
       JOIN venues v ON v.id = e.venue_id
       WHERE r.user_id = ?
       ORDER BY e.event_date DESC, r.event_id DESC, r.target_key`,
    )
    .bind(userId)
    .all<MyRecordEntry>();
  return results;
}

export interface MyRecordInput {
  key: string;
  cheki: number;
  photo: number;
  video: number;
}

/** Saves one event in a single transaction: targets with a count are upserted, the others lose their row. */
export async function saveMyRecord(userId: number, eventId: number, targets: MyRecordInput[]): Promise<void> {
  const statements = targets.map((t) =>
    t.cheki || t.photo || t.video
      ? db()
          .prepare(
            `INSERT INTO my_records (user_id, event_id, target_key, cheki, photo, video, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT (user_id, event_id, target_key) DO UPDATE SET
               cheki = excluded.cheki, photo = excluded.photo, video = excluded.video, updated_at = excluded.updated_at`,
          )
          .bind(userId, eventId, t.key, t.cheki, t.photo, t.video, now())
      : db().prepare("DELETE FROM my_records WHERE user_id = ? AND event_id = ? AND target_key = ?").bind(userId, eventId, t.key),
  );
  if (statements.length > 0) await db().batch(statements);
}

/** Removes the account and, by cascade, all of its records. */
export async function deleteUser(id: number): Promise<void> {
  await db().prepare("DELETE FROM users WHERE id = ?").bind(id).run();
}

/** Dashboard figure only: what visitors recorded is never shown to the admin. */
export async function countUsers(): Promise<number> {
  const row = await db().prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>();
  return row?.n ?? 0;
}

/* ---------------- admin: venues ---------------- */

export async function saveVenue(input: VenueInput, id?: number): Promise<number> {
  const values = [
    input.name,
    input.kana ?? null,
    input.prefecture ?? null,
    input.city ?? null,
    input.address ?? null,
    input.capacity ?? null,
    input.url ?? null,
    input.note ?? null,
  ];
  if (id) {
    await db()
      .prepare(
        `UPDATE venues SET name = ?, kana = ?, prefecture = ?, city = ?, address = ?, capacity = ?, url = ?, note = ?, updated_at = ? WHERE id = ?`,
      )
      .bind(...values, now(), id)
      .run();
    return id;
  }
  const result = await db()
    .prepare(
      `INSERT INTO venues (name, kana, prefecture, city, address, capacity, url, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(...values)
    .run();
  return result.meta.last_row_id;
}

export async function deleteVenue(id: number): Promise<boolean> {
  const used = await db()
    .prepare(
      `SELECT (SELECT COUNT(*) FROM events WHERE venue_id = ?)
            + (SELECT COUNT(*) FROM appearances WHERE venue_id = ?) AS n`,
    )
    .bind(id, id)
    .first<{ n: number }>();
  if ((used?.n ?? 0) > 0) return false;
  await db().prepare("DELETE FROM venues WHERE id = ?").bind(id).run();
  return true;
}

/* ---------------- admin: events + appearances + setlists ---------------- */

export async function saveEvent(input: EventInput, id?: number): Promise<number> {
  const values = [input.title, input.eventType, input.eventDate, input.venueId, input.ticketPrice ?? null, input.officialUrl ?? null, input.note ?? null];
  if (id) {
    await db()
      .prepare(
        `UPDATE events SET title = ?, event_type = ?, event_date = ?, venue_id = ?,
           ticket_price = ?, official_url = ?, note = ?, updated_at = ? WHERE id = ?`,
      )
      .bind(...values, now(), id)
      .run();
    return id;
  }
  const result = await db()
    .prepare(
      `INSERT INTO events (title, event_type, event_date, venue_id, ticket_price, official_url, note)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(...values)
    .run();
  return result.meta.last_row_id;
}

export async function deleteEvent(id: number): Promise<void> {
  // appearances (and their setlists / proposals) reference events with ON DELETE CASCADE
  await db().prepare("DELETE FROM events WHERE id = ?").bind(id).run();
}

function replaceSetlistStatements(appearanceId: number, items: SetlistItemInput[]) {
  const insert = db().prepare(
    "INSERT INTO setlist_items (appearance_id, position, title, section, note) VALUES (?, ?, ?, ?, ?)",
  );
  const upsert = db().prepare("INSERT INTO songs (title) VALUES (?) ON CONFLICT(title) DO NOTHING");
  return [
    db().prepare("DELETE FROM setlist_items WHERE appearance_id = ?").bind(appearanceId),
    ...items.map((item, i) => insert.bind(appearanceId, i, item.title, item.section, item.note)),
    ...items.filter((i) => i.section !== "mc" && i.title).map((i) => upsert.bind(i.title)),
  ];
}

/** Replaces the official setlist of an appearance in one transaction. */
export async function replaceSetlist(appearanceId: number, items: SetlistItemInput[]): Promise<void> {
  await db().batch(replaceSetlistStatements(appearanceId, items));
}

/**
 * Rewrites the appearance list of an event in one transaction:
 * updates / inserts the submitted appearances (position = order), deletes the ones
 * that were removed (cascading to their setlists and proposals), and keeps
 * events.event_date in sync with the earliest appearance.
 */
export async function saveAppearances(eventId: number, appearances: AppearanceInput[]): Promise<void> {
  const statements: D1PreparedStatement[] = [];
  const dates: string[] = [];

  // Park existing positions on negative values so reordering never trips UNIQUE(event_id, position) mid-batch.
  statements.push(db().prepare("UPDATE appearances SET position = -id - 1 WHERE event_id = ?").bind(eventId));

  // Remove the appearances that are not part of the submission (cascading to their setlists and proposals)
  // before the new ones are inserted — done afterwards it would delete the rows just inserted.
  const keepIds = appearances.map((a) => a.id).filter((id): id is number => typeof id === "number");
  statements.push(
    keepIds.length > 0
      ? db().prepare(`DELETE FROM appearances WHERE event_id = ? AND id NOT IN (${placeholders(keepIds.length)})`).bind(eventId, ...keepIds)
      : db().prepare("DELETE FROM appearances WHERE event_id = ?").bind(eventId),
  );

  for (const [position, app] of appearances.entries()) {
    dates.push(app.date);
    const values = [
      position,
      app.label ?? null,
      app.date,
      app.stageStart ?? null,
      app.stageEnd ?? null,
      app.stageMinutes ?? null,
      app.usesSe === undefined ? null : app.usesSe ? 1 : 0,
      app.note ?? null,
      app.venueId ?? null,
      app.sameStage ? 1 : 0,
      now(),
    ];
    if (app.id) {
      statements.push(
        db()
          .prepare(
            `UPDATE appearances SET position = ?, label = ?, event_date = ?, stage_start = ?, stage_end = ?,
               stage_minutes = ?, uses_se = ?, note = ?, venue_id = ?, same_stage = ?, updated_at = ?
             WHERE id = ? AND event_id = ?`,
          )
          .bind(...values, app.id, eventId),
      );
    } else {
      statements.push(
        db()
          .prepare(
            `INSERT INTO appearances (event_id, position, label, event_date, stage_start, stage_end, stage_minutes,
                                      uses_se, note, venue_id, same_stage, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(eventId, ...values),
      );
    }
    if (app.items.length > 0 || app.clear) {
      // The appearance row is resolved by (event_id, position) so new rows work inside the same batch.
      statements.push(
        db()
          .prepare(
            "DELETE FROM setlist_items WHERE appearance_id = (SELECT id FROM appearances WHERE event_id = ? AND position = ?)",
          )
          .bind(eventId, position),
      );
      const insert = db().prepare(
        `INSERT INTO setlist_items (appearance_id, position, title, section, note)
         SELECT id, ?, ?, ?, ? FROM appearances WHERE event_id = ? AND position = ?`,
      );
      for (const [i, item] of app.items.entries()) {
        statements.push(insert.bind(i, item.title, item.section, item.note, eventId, position));
      }
      const upsert = db().prepare("INSERT INTO songs (title) VALUES (?) ON CONFLICT(title) DO NOTHING");
      for (const item of app.items.filter((x) => x.section !== "mc" && x.title)) {
        statements.push(upsert.bind(item.title));
      }
    }
  }

  statements.push(
    db().prepare("UPDATE events SET event_date = ?, updated_at = ? WHERE id = ?").bind(
      dates.sort()[0],
      now(),
      eventId,
    ),
  );
  await db().batch(statements);
}

export { countSongs } from "./types";
