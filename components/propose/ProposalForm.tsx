"use client";

import { useActionState, useState } from "react";
import { submitProposal, type ProposalState } from "@/app/propose/actions";
import { SetlistRows } from "@/components/ui/SetlistRows";
import { keepFormValues } from "@/components/ui/formReset";
import type { EventWithVenue } from "@/lib/types";

/** One selectable stage in the picker. */
export interface PickerEntry {
  appearanceId: number;
  eventId: number;
  eventTitle: string;
  venue: string;
  date: string;
  label: string | null;
  multiple: boolean;
  minutes: number | null;
  /** Venue of the stage when it is not the event's venue (e.g. DAY2 of a touring festival). */
  stageVenue?: string | null;
}

interface ProposalFormProps {
  entries: PickerEntry[];
  songs: string[];
  defaultAppearanceId?: number;
  defaultEventId?: number;
}

export function ProposalForm({ entries, songs, defaultAppearanceId, defaultEventId }: ProposalFormProps) {
  const [state, formAction, pending] = useActionState<ProposalState, FormData>(submitProposal, {});
  const [filter, setFilter] = useState("");
  const initial =
    entries.find((e) => e.appearanceId === defaultAppearanceId) ??
    entries.find((e) => e.eventId === defaultEventId) ??
    entries[0];
  const [selectedId, setSelectedId] = useState<string>(initial ? String(initial.appearanceId) : "");
  // Controlled so the values stay in React state and reappear after a failed action (see keepFormValues).
  const [submitterName, setSubmitterName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [comment, setComment] = useState("");

  const needle = filter.trim().toLowerCase();
  const matches = (e: PickerEntry) =>
    !needle ||
    [e.eventTitle, e.venue, e.stageVenue ?? "", e.date.replaceAll("-", "/"), e.date.replaceAll("-", "."), e.label ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  // keep the current choice selectable even when it is filtered out
  const options = entries.filter((e) => matches(e) || String(e.appearanceId) === selectedId);

  const groupByEvent = new Map<number, PickerEntry[]>();
  for (const e of options) groupByEvent.set(e.eventId, [...(groupByEvent.get(e.eventId) ?? []), e]);

  return (
    <form action={formAction} onReset={keepFormValues} className="space-y-6" noValidate>
      <div>
        <label className="field-label" htmlFor="event-filter">
          ライブ / ステージ <span className="pixel text-[10px] text-ink-muted">QUEST</span>
        </label>
        <input
          id="event-filter"
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="イベント名・会場・日付で絞り込み"
          className="field mb-2"
          autoComplete="off"
        />
        <select
          name="appearanceId"
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="field cursor-pointer font-bold"
          aria-label="ライブとステージ"
          required
        >
          {entries.length === 0 && <option value="">選択できるライブがありません</option>}
          {[...groupByEvent.values()].map((list) => (
            <optgroup key={list[0].eventId} label={`${list[0].date.replaceAll("-", "/")} ${list[0].eventTitle}`}>
              {list.map((e) => (
                <option key={e.appearanceId} value={e.appearanceId}>
                  {e.label ? `${e.label} — ` : ""}
                  {e.stageVenue ? `${e.venue} → ${e.stageVenue}` : e.venue}
                  {e.minutes ? `（持ち時間 ${e.minutes}分）` : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="mt-1 text-xs font-semibold text-ink-muted">
          複数ステージに立ったライブや、同一ステージで複数回出演したライブ（1本目・2本目）は、出演ごとに選択できます。
        </p>
        <FieldError message={state.errors?.appearanceId} />
      </div>

      <fieldset>
        <legend className="field-label">
          セットリスト <span className="pixel text-[10px] text-ink-muted">TRACKS</span>
        </legend>
        <p className="mb-2 text-xs font-semibold text-ink-muted">
          曲順どおりに追加してください。「区分」でMC・アンコールを切り替えられます。
        </p>
        <SetlistRows songs={songs} error={state.errors?.items} />
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="submitterName">
            お名前（任意）
          </label>
          <input
            id="submitterName"
            name="submitterName"
            value={submitterName}
            onChange={(e) => setSubmitterName(e.target.value)}
            maxLength={40}
            className="field"
            placeholder="匿名OK"
          />
        </div>
        <div>
          <label className="field-label" htmlFor="sourceUrl">
            出典URL（任意）
          </label>
          <input
            id="sourceUrl"
            name="sourceUrl"
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            maxLength={300}
            className="field"
            placeholder="https://"
          />
          <FieldError message={state.errors?.sourceUrl} />
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="comment">
          コメント（任意）
        </label>
        <textarea
          id="comment"
          name="comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          className="field resize-y"
          placeholder="「2曲目は物販で買ったCDの表題曲でした」など、判断の助けになる情報があると嬉しいです"
        />
      </div>

      {/* honeypot: hidden from humans, tempting for bots */}
      <div className="hidden" aria-hidden>
        <label>
          website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending || entries.length === 0}
          className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-7 py-3 text-base text-white [--btn-ring:var(--color-candy-deep)] disabled:opacity-60"
        >
          {pending ? "送信中…" : "申請する"}
        </button>
        <p className="text-xs font-semibold text-ink-muted">
          申請内容は管理者の確認・承認後に公開されます。それまではイベントページには表示されません。
        </p>
      </div>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-bold text-candy-deep">
      {message}
    </p>
  );
}
