import type { Appearance } from "./types";

const JST = "Asia/Tokyo";
const WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

/** Date-only strings are treated as UTC midnight so weekday math never depends on the server TZ. */
function toDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** "2027-01-12" → "2027.01.12" (poster style) */
export function formatDotDate(dateStr: string): string {
  return dateStr.replaceAll("-", ".");
}

export function weekdayEn(dateStr: string): string {
  return WEEKDAYS_EN[toDate(dateStr).getUTCDay()];
}

export function weekdayJa(dateStr: string): string {
  return WEEKDAYS_JA[toDate(dateStr).getUTCDay()];
}

/** Today's date in JST as "YYYY-MM-DD". */
export function todayJST(): string {
  return dateOfJST(new Date().toISOString());
}

/** ISO timestamp → the JST calendar date as "YYYY-MM-DD". */
export function dateOfJST(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: JST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function isUpcoming(dateStr: string): boolean {
  return dateStr >= todayJST();
}

/** "2027/01/12(火)" */
export function formatDateJa(dateStr: string): string {
  return `${dateStr.replaceAll("-", "/")}(${weekdayJa(dateStr)})`;
}

/** ISO timestamp → "2027/01/12 18:30" in JST */
export function formatDateTimeJST(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone: JST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} ${get("hour")}:${get("minute")}`;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Minutes between two HH:MM strings; an end before the start is treated as past midnight. */
export function diffMinutes(start: string, end: string): number {
  const d = toMinutes(end) - toMinutes(start);
  return d < 0 ? d + 1440 : d;
}

export interface StageTime {
  /** "15:10–15:35" / "15:10〜" / "" */
  label: string;
  minutes: number | null;
}

export function stageTimeOf(a: Pick<Appearance, "stage_start" | "stage_end" | "stage_minutes">): StageTime {
  if (a.stage_start && a.stage_end) {
    return { label: `${a.stage_start}–${a.stage_end}`, minutes: diffMinutes(a.stage_start, a.stage_end) };
  }
  if (a.stage_start) return { label: `${a.stage_start}〜`, minutes: a.stage_minutes };
  if (a.stage_minutes) return { label: "", minutes: a.stage_minutes };
  return { label: "", minutes: null };
}

/** "2027-01-12" → "1/12" (sheet style) */
export function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split("-").map(Number);
  return `${m}/${d}`;
}

/** Short venue label like "Spotify O-EAST（東京）" */
export function prefectureShort(prefecture: string | null): string {
  if (!prefecture) return "";
  return prefecture.replace(/^(東京都|北海道)$/, (m) => (m === "東京都" ? "東京" : "北海道")).replace(/府$|県$/, "");
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
