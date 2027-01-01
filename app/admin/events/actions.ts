"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { deleteEvent, getAppearance, getVenue, saveAppearances, saveEvent } from "@/lib/db";
import { eventSchema, fieldErrors, rowsFromForm } from "@/lib/validation";

export interface EventFormState {
  errors?: Record<string, string>;
  error?: string;
}

/** Collects `apps[i][…]` fields (including nested `apps[i][items][j][…]` rows) into appearance objects.
 *  New stages (no id) added with "＋ ステージを追加" but left completely empty at the end of the list are
 *  dropped instead of failing the save; an empty stage in the middle still gets its inline error. */
function appearancesFromForm(formData: FormData) {
  const indices = new Set<number>();
  for (const key of formData.keys()) {
    const m = /^apps\[(\d+)\]\[date\]$/.exec(key);
    if (m) indices.add(Number(m[1]));
  }
  const get = (i: number, field: string) => String(formData.get(`apps[${i}][${field}]`) ?? "").trim();
  const blank = (i: number) =>
    !get(i, "id") &&
    ["date", "label", "stageStart", "stageEnd", "stageMinutes", "note", "venueId"].every((f) => !get(i, f)) &&
    get(i, "usesSe") === "" &&
    formData.get(`apps[${i}][sameStage]`) !== "on" &&
    rowsFromForm(formData, `apps[${i}][items]`).length === 0;
  const sorted = [...indices].sort((a, b) => a - b);
  const lastFilled = sorted.findLastIndex((i) => !blank(i));
  // (a list of nothing but empty stages keeps its first row so validation can ask for a date)
  return sorted
    .slice(0, Math.max(lastFilled + 1, 1))
    .map((i) => ({
    id: get(i, "id") || undefined,
    label: get(i, "label") || undefined,
    date: get(i, "date"),
    stageStart: get(i, "stageStart"),
    stageEnd: get(i, "stageEnd"),
    stageMinutes: get(i, "stageMinutes"),
    usesSe: get(i, "usesSe") === "" ? undefined : get(i, "usesSe") === "1",
    note: get(i, "note") || undefined,
    venueId: get(i, "venueId"),
    sameStage: formData.get(`apps[${i}][sameStage]`) === "on",
    items: rowsFromForm(formData, `apps[${i}][items]`),
    clear: formData.get(`apps[${i}][clear]`) === "on",
  }));
}

/** Creates or updates an event with its appearances (admin only), then replaces submitted setlists. */
export async function saveEventAction(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  await requireAdmin();

  const idRaw = formData.get("id");
  const id = idRaw ? Number(idRaw) : undefined;

  const parsed = eventSchema.safeParse({
    title: formData.get("title"),
    eventType: formData.get("eventType"),
    venueId: formData.get("venueId"),
    ticketPrice: formData.get("ticketPrice"),
    officialUrl: formData.get("officialUrl"),
    note: formData.get("note"),
    appearances: appearancesFromForm(formData),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error), error: "入力内容を確認してください" };
  }
  const value = parsed.data;

  if (!(await getVenue(value.venueId))) {
    return { errors: { venueId: "選択した会場が存在しません" }, error: "入力内容を確認してください" };
  }
  for (const app of value.appearances) {
    if (app.id && id) {
      // make sure the id really belongs to this event (owned rows only)
      const owned = await getAppearance(app.id);
      if (owned?.event.id !== id) {
        return { errors: { appearances: "ステージの指定が不正です" }, error: "入力内容を確認してください" };
      }
    }
    if (app.venueId && !(await getVenue(app.venueId))) {
      return { errors: { appearances: "ステージで選択した会場が存在しません" }, error: "入力内容を確認してください" };
    }
  }

  const eventDate = value.appearances.map((a) => a.date).sort()[0];
  const eventId = await saveEvent(
    {
      title: value.title,
      eventType: value.eventType,
      eventDate,
      venueId: value.venueId,
      ticketPrice: value.ticketPrice,
      officialUrl: value.officialUrl,
      note: value.note,
    },
    id,
  );
  await saveAppearances(
    eventId,
    value.appearances.map((a) => ({
      ...a,
      id: a.id && id ? a.id : undefined,
      // a stage set to the event's own venue simply inherits it
      venueId: a.venueId && a.venueId !== value.venueId ? a.venueId : undefined,
      items: a.items ?? [],
    })),
  );

  redirect(`/admin/events?ok=saved`);
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (Number.isInteger(id) && id > 0) await deleteEvent(id);
  redirect(`/admin/events?ok=deleted`);
}
