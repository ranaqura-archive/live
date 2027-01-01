import { z } from "zod";
import { isRecordTargetKey, RECORD_TARGET_KEYS } from "./members";
import { EVENT_TYPES, REQUEST_CATEGORIES, SECTIONS, type SetlistItemInput } from "./types";

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const optionalText = (max: number) => z.string().trim().max(max).optional();

// "" (empty form field) must become undefined *before* further checks or coercion,
// otherwise Number("") === 0 and z.string().url() on "" slip through as errors.
const emptyable = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), schema.optional());

const timeField = () => emptyable(z.string().regex(TIME_RE, "HH:MM形式で入力してください"));

const urlField = (max = 300) =>
  emptyable(z.string().trim().max(max, `${max}文字以内で入力してください`).url("正しいURLを入力してください"));

export const setlistItemSchema = z.object({
  title: z.string().trim().max(100, "曲名は100文字以内で"),
  section: z.enum(SECTIONS),
  note: z.string().trim().max(100, "メモは100文字以内で").nullish().transform((v) => v ?? null),
});

export const proposalSchema = z.object({
  appearanceId: z.coerce.number().int().positive("ステージを選択してください"),
  submitterName: optionalText(40),
  sourceUrl: urlField(),
  comment: z.string().trim().max(500, "コメントは500文字以内で").optional(),
  items: z
    .array(setlistItemSchema)
    .min(1, "曲を1曲以上追加してください")
    .max(80, "1申請につき80行までです"),
});

export const venueSchema = z.object({
  name: z.string().trim().min(1, "会場名を入力してください").max(80, "80文字以内で"),
  kana: optionalText(80),
  prefecture: optionalText(20),
  city: optionalText(40),
  address: optionalText(120),
  capacity: emptyable(z.coerce.number().int().min(0).max(1000000)),
  url: urlField(),
  note: z.string().trim().max(500, "500文字以内で").optional(),
});

export const appearanceSchema = z.object({
  id: emptyable(z.coerce.number().int().positive()),
  label: optionalText(40),
  date: z.string().regex(DATE_RE, "日付を入力してください"),
  stageStart: timeField(),
  stageEnd: timeField(),
  stageMinutes: emptyable(z.coerce.number().int().min(1).max(600)),
  usesSe: z.boolean().optional(),
  note: optionalText(300),
  venueId: emptyable(z.coerce.number().int().positive()),
  sameStage: z.boolean().optional(),
  items: z.array(setlistItemSchema).max(120, "セットリストは120行までです").optional(),
  clear: z.boolean().optional(),
});

export const eventSchema = z.object({
  title: z.string().trim().min(1, "イベント名を入力してください").max(120, "120文字以内で"),
  eventType: z.enum(EVENT_TYPES),
  venueId: z.coerce.number().int().positive("会場を選択してください"),
  ticketPrice: optionalText(80),
  officialUrl: urlField(),
  note: z.string().trim().max(1000, "1000文字以内で").optional(),
  appearances: z.array(appearanceSchema).min(1, "出演を1つ以上登録してください").max(30, "出演は30件までです"),
});

export const reviewNoteSchema = z.string().trim().max(300, "300文字以内で").optional();

/** A visitor's request / error report from /propose/request. */
export const requestSchema = z.object({
  category: z.enum(REQUEST_CATEGORIES),
  body: z.string().trim().min(1, "内容を入力してください").max(2000, "2000文字以内で"),
  pageUrl: optionalText(300),
  submitterName: optionalText(40),
});

const countField = z
  .number({ error: "0以上の整数で入力してください" })
  .int("0以上の整数で入力してください")
  .min(0, "0以上で入力してください")
  .max(999, "999以下で入力してください");

/** Display name of a MY RECORD account. Optional: "" means none. */
export const displayNameSchema = z
  .string()
  .trim()
  .max(20, "名前は20文字以内で入力してください")
  .regex(/^[^\u0000-\u001f\u007f]*$/, "名前に改行や制御文字は使えません");

/** What the MY RECORD panel of an event page submits: a cheki / photo / video count per target. */
export const myRecordSchema = z.object({
  eventId: z.coerce.number().int().positive("イベントを指定してください"),
  targets: z
    .array(
      z.object({
        key: z.string().refine(isRecordTargetKey, "記録できない対象です"),
        cheki: countField,
        photo: countField,
        video: countField,
      }),
    )
    .max(RECORD_TARGET_KEYS.length),
});

/** Reads `cheki[<key>]` / `photo[<key>]` / `video[<key>]` of the MY RECORD panel for every known target (other keys
 *  are ignored). Values stay raw here; myRecordSchema turns and checks them. */
export function myRecordFromForm(
  formData: FormData,
): { eventId: unknown; targets: { key: string; cheki: unknown; photo: unknown; video: unknown }[] } {
  const count = (field: string, key: string) => {
    const raw = String(formData.get(`${field}[${key}]`) ?? "").trim();
    return raw === "" ? 0 : Number(raw);
  };
  return {
    eventId: formData.get("eventId"),
    targets: RECORD_TARGET_KEYS.map((key) => ({ key, cheki: count("cheki", key), photo: count("photo", key), video: count("video", key) })),
  };
}

/** One appearance of a proposed event; the form sends usesSe as "1" / "0" / "" (unknown). */
export const eventProposalStageSchema = z.object({
  label: optionalText(40),
  date: z.string().regex(DATE_RE, "日付を入力してください"),
  start: timeField(),
  end: timeField(),
  minutes: emptyable(z.coerce.number().int().min(1).max(600)),
  usesSe: z
    .enum(["1", "0", ""])
    .optional()
    .transform((v) => (v === "1" ? true : v === "0" ? false : null)),
  note: optionalText(300),
});

export const eventProposalSchema = z.object({
  title: z.string().trim().min(1, "イベント名を入力してください").max(120, "120文字以内で"),
  eventType: z.enum(EVENT_TYPES),
  venueName: z.string().trim().min(1, "会場名を入力してください").max(80, "80文字以内で"),
  venuePrefecture: optionalText(20),
  venueCity: optionalText(40),
  officialUrl: urlField(),
  note: z.string().trim().max(1000, "1000文字以内で").optional(),
  stages: z.array(eventProposalStageSchema).min(1, "出演を1つ以上入力してください").max(30, "出演は30件までです"),
  submitterName: optionalText(40),
  sourceUrl: urlField(),
  comment: z.string().trim().max(500, "500文字以内で").optional(),
});

export type ProposalFormValues = z.infer<typeof proposalSchema>;
export type VenueFormValues = z.infer<typeof venueSchema>;
export type EventFormValues = z.infer<typeof eventSchema>;
export type EventProposalFormValues = z.infer<typeof eventProposalSchema>;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Turns `items[i][title|section|note]` fields into rows, dropping rows with no title
 * (MC rows may be title-less). `prefix` may be nested, e.g. "apps[2][items]".
 */
export function rowsFromForm(formData: FormData, prefix = "items"): SetlistItemInput[] {
  const re = new RegExp(`^${escapeRe(prefix)}\\[(\\d+)\\]\\[title\\]$`);
  const indices = new Set<number>();
  for (const key of formData.keys()) {
    const m = re.exec(key);
    if (m) indices.add(Number(m[1]));
  }
  const rows = [...indices]
    .sort((a, b) => a - b)
    .map((i) => ({
      title: String(formData.get(`${prefix}[${i}][title]`) ?? "").trim(),
      section: String(formData.get(`${prefix}[${i}][section]`) ?? "main"),
      note: String(formData.get(`${prefix}[${i}][note]`) ?? "").trim(),
    }));
  return rows
    .filter((r) => r.title || r.section === "mc")
    .map((r) => ({
      title: r.title,
      section: (SECTIONS as readonly string[]).includes(r.section) ? (r.section as SetlistItemInput["section"]) : "main",
      note: r.note || null,
    }));
}

/** zod issues → { fieldPath: message } for inline error display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

export const STAGE_FIELDS = ["label", "date", "start", "end", "minutes", "usesSe", "note"] as const;

/**
 * Turns `stages[i][label|date|start|end|minutes|usesSe|note]` fields into one object per row
 * (raw strings; eventProposalSchema normalises them).
 */
export function stagesFromForm(formData: FormData, prefix = "stages"): Record<(typeof STAGE_FIELDS)[number], string>[] {
  const indices = new Set<number>();
  for (const key of formData.keys()) {
    const m = new RegExp(`^${escapeRe(prefix)}\\[(\\d+)\\]\\[date\\]$`).exec(key);
    if (m) indices.add(Number(m[1]));
  }
  return [...indices].sort((a, b) => a - b).map((i) => {
    const row = {} as Record<(typeof STAGE_FIELDS)[number], string>;
    for (const field of STAGE_FIELDS) row[field] = String(formData.get(`${prefix}[${i}][${field}]`) ?? "").trim();
    return row;
  });
}
