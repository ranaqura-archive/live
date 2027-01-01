"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { saveEventAction, type EventFormState } from "@/app/admin/events/actions";
import { EVENT_TYPES, EVENT_TYPE_LABELS, type Venue } from "@/lib/types";
import { SetlistRows, type RowValue } from "@/components/ui/SetlistRows";
import { keepFormValues } from "@/components/ui/formReset";
import { FieldError, LABEL, SubmitButton } from "@/components/admin/Form";

export interface AppearanceFormValue {
  /** Existing appearance id, if any. */
  id?: number;
  label: string;
  date: string;
  stageStart: string;
  stageEnd: string;
  stageMinutes: string;
  /** "1" / "0" / "" (= unknown) */
  usesSe: string;
  note: string;
  /** Venue id when the stage is not at the event's venue; "" = same as the event. */
  venueId: string;
  /** Another set on the same stage as the appearance before it. */
  sameStage: boolean;
  items: Pick<RowValue, "title" | "section" | "note">[];
}

export interface EventFormProps {
  /** Omitted for a new event. */
  event?: {
    id: number;
    title: string;
    eventType: (typeof EVENT_TYPES)[number];
    venueId: number;
    ticketPrice: string;
    officialUrl: string;
    note: string;
  };
  appearances: AppearanceFormValue[];
  venues: Venue[];
  songs: string[];
}

interface Editor extends AppearanceFormValue {
  /** Stable React key so SetlistRows keeps its state while rows are reordered. */
  key: string;
}

const newKey = () => Math.random().toString(36).slice(2);

const blankAppearance = (date = ""): Editor => ({
  key: newKey(),
  label: "",
  date,
  stageStart: "",
  stageEnd: "",
  stageMinutes: "",
  usesSe: "",
  note: "",
  venueId: "",
  sameStage: false,
  items: [],
});

export function EventForm({ event, appearances, venues, songs }: EventFormProps) {
  const [state, formAction, pending] = useActionState<EventFormState, FormData>(saveEventAction, {});
  const [apps, setApps] = useState<Editor[]>(() => appearances.map((a) => ({ ...a, key: newKey() })));
  const firstDate = apps[0]?.date ?? "";

  const update = (key: string, patch: Partial<Editor>) =>
    setApps((list) => list.map((a) => (a.key === key ? { ...a, ...patch } : a)));
  const move = (index: number, delta: number) =>
    setApps((list) => {
      const to = index + delta;
      if (to < 0 || to >= list.length) return list;
      const next = [...list];
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  const remove = (key: string) => setApps((list) => (list.length === 1 ? list : list.filter((a) => a.key !== key)));

  // Row-level problems are listed above the stages; field problems right under the field they concern.
  const appErrors = Object.entries(state.errors ?? {})
    .filter(([k]) => k.startsWith("appearances") && k.split(".").length < 3)
    .map(([k, m]) => {
      const i = Number(k.split(".")[1]);
      return Number.isInteger(i) ? `STAGE ${i + 1}: ${m}` : m;
    });
  const fieldError = (i: number, field: string) => state.errors?.[`appearances.${i}.${field}`];
  const INLINE_FIELDS = ["date", "label", "stageMinutes"];
  const stageError = (i: number) =>
    Object.entries(state.errors ?? {})
      .filter(([k]) => k.startsWith(`appearances.${i}.`) && !INLINE_FIELDS.includes(k.split(".")[2]))
      .map(([, m]) => m)
      .join(" / ");
  const invalid = (i: number, field: string) => (fieldError(i, field) ? { "aria-invalid": true as const } : {});

  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state.errors) return;
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (!first) return;
    first.scrollIntoView({ block: "center", behavior: "smooth" });
    first.focus({ preventScroll: true });
  }, [state]);

  return (
    <form ref={formRef} action={formAction} onReset={keepFormValues} className="space-y-6" noValidate>
      {event && <input type="hidden" name="id" value={event.id} />}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-black">基本情報</legend>
        <div className="sm:col-span-2">
          <label className={LABEL} htmlFor="title">
            イベント名 <span className="text-candy-deep">*</span>
          </label>
          <input id="title" name="title" defaultValue={event?.title} required maxLength={120} className="field" />
          <FieldError message={state.errors?.title} />
        </div>
        <div>
          <label className={LABEL} htmlFor="eventType">
            種別
          </label>
          <select id="eventType" name="eventType" defaultValue={event?.eventType ?? "one_man"} className="field cursor-pointer font-bold">
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EVENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL} htmlFor="venueId">
            会場 <span className="text-candy-deep">*</span>
          </label>
          <select id="venueId" name="venueId" defaultValue={event?.venueId ?? ""} required className="field cursor-pointer font-bold">
            <option value="" disabled>
              選択してください
            </option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
                {v.prefecture ? `（${v.prefecture}）` : ""}
              </option>
            ))}
          </select>
          <FieldError message={state.errors?.venueId} />
          {venues.length === 0 && (
            <p className="mt-1 text-xs font-bold text-candy-deep">会場が未登録です。先に会場を登録してください。</p>
          )}
        </div>
        <div>
          <label className={LABEL} htmlFor="ticketPrice">
            チケット
          </label>
          <input
            id="ticketPrice"
            name="ticketPrice"
            defaultValue={event?.ticketPrice}
            maxLength={80}
            className="field"
            placeholder="前売 3,000円 / 当日 3,500円"
          />
        </div>
        <div>
          <label className={LABEL} htmlFor="officialUrl">
            公式ページURL
          </label>
          <input id="officialUrl" name="officialUrl" type="url" defaultValue={event?.officialUrl} maxLength={300} className="field" placeholder="https://" />
          <FieldError message={state.errors?.officialUrl} />
        </div>
        <div className="sm:col-span-2">
          <label className={LABEL} htmlFor="note">
            備考
          </label>
          <textarea id="note" name="note" rows={2} defaultValue={event?.note} maxLength={1000} className="field resize-y" />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-base font-black">
          出演（ステージ）<span className="pixel ml-2 text-xs font-normal text-ink-muted">STAGES</span>
        </legend>
        <p className="mb-3 text-xs font-semibold text-ink-muted">
          同じ日に複数回ステージに立った場合は、ステージごとに追加してください。持ち時間・SE・セットリストは各ステージに紐づきます。日付が違う場合は別のイベントとして登録してください。ステージごとに会場を変えることもできます。同じステージで複数回出演しただけの場合は、2本目以降に「同じステージ」にチェックを入れてください。公開ページでは同じステージのライブごとに別の枠で表示され、ステージ数には数えられません。
        </p>
        {appErrors.length > 0 && (
          <p role="alert" className="rounded-2xl border-2 border-candy-deep bg-candy px-4 py-2 text-sm font-bold">
            {appErrors.join(" / ")}
          </p>
        )}

        {apps.map((app, i) => {
          const prefix = `apps[${i}]`;
          const stageNo = apps.slice(0, i + 1).filter((x) => !x.sameStage).length;
          return (
            <div key={app.key} className="rounded-3xl border-4 border-aqua bg-white/80 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black">
                  <span className="pixel mr-2 text-aqua-deep">{app.sameStage ? "SAME STAGE" : `STAGE ${stageNo}`}</span>
                  {app.label || <span className="text-xs font-semibold text-ink-muted">{app.date || "日付未入力"}</span>}
                </h3>
                <div className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`STAGE ${i + 1} を上へ`} className={CTRL}>
                    ▲
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === apps.length - 1} aria-label={`STAGE ${i + 1} を下へ`} className={CTRL}>
                    ▼
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(app.key)}
                    disabled={apps.length === 1}
                    aria-label={`STAGE ${i + 1} を削除`}
                    className={`${CTRL} text-candy-deep disabled:opacity-30`}
                  >
                    ✕
                  </button>
                </div>
              </div>
              {stageError(i) && (
                <p role="alert" className="mb-3 rounded-xl border-2 border-candy-deep bg-candy px-3 py-2 text-xs font-bold">
                  {stageError(i)}
                </p>
              )}

              <input type="hidden" name={`${prefix}[id]`} value={app.id ?? ""} />
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-date`}>
                    日付 <span className="text-candy-deep">*</span>
                  </label>
                  <input
                    id={`${prefix}-date`}
                    name={`${prefix}[date]`}
                    type="date"
                    value={app.date}
                    onChange={(e) => update(app.key, { date: e.target.value })}
                    required
                    className="field"
                    {...invalid(i, "date")}
                  />
                  <FieldError message={fieldError(i, "date")} />
                </div>
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-label`}>
                    ステージ名（任意）
                  </label>
                  <input
                    id={`${prefix}-label`}
                    name={`${prefix}[label]`}
                    value={app.label}
                    onChange={(e) => update(app.key, { label: e.target.value })}
                    maxLength={40}
                    className="field"
                    placeholder="DAY1 / 1回目 / 昼の部"
                  />
                  <FieldError message={fieldError(i, "label")} />
                </div>
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-se`}>
                    SE
                  </label>
                  <select
                    id={`${prefix}-se`}
                    name={`${prefix}[usesSe]`}
                    value={app.usesSe}
                    onChange={(e) => update(app.key, { usesSe: e.target.value })}
                    className="field cursor-pointer font-bold"
                  >
                    <option value="">未設定</option>
                    <option value="1">あり</option>
                    <option value="0">なし</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-start`}>
                    持ち時間・開始
                  </label>
                  <input
                    id={`${prefix}-start`}
                    name={`${prefix}[stageStart]`}
                    type="time"
                    value={app.stageStart}
                    onChange={(e) => update(app.key, { stageStart: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-end`}>
                    持ち時間・終了
                  </label>
                  <input
                    id={`${prefix}-end`}
                    name={`${prefix}[stageEnd]`}
                    type="time"
                    value={app.stageEnd}
                    onChange={(e) => update(app.key, { stageEnd: e.target.value })}
                    className="field"
                  />
                </div>
                <div>
                  <label className={LABEL} htmlFor={`${prefix}-minutes`}>
                    持ち時間（分）※時刻が不明な場合
                  </label>
                  <input
                    id={`${prefix}-minutes`}
                    name={`${prefix}[stageMinutes]`}
                    type="number"
                    min={1}
                    max={600}
                    value={app.stageMinutes}
                    onChange={(e) => update(app.key, { stageMinutes: e.target.value })}
                    className="field"
                    placeholder="例: 25（未入力でも保存できます）"
                    {...invalid(i, "stageMinutes")}
                  />
                  <FieldError message={fieldError(i, "stageMinutes")} />
              </div>
              {i > 0 && (
                <div className="sm:col-span-3">
                  <label className="flex items-center gap-2 text-xs font-bold text-ink-soft">
                    <input
                      type="checkbox"
                      name={`${prefix}[sameStage]`}
                      checked={app.sameStage}
                      onChange={(e) => update(app.key, { sameStage: e.target.checked })}
                      className="h-4 w-4 accent-[var(--color-aqua-deep)]"
                    />
                    同じステージ（直前のライブと同じステージで出演した 2本目以降）
                  </label>
                </div>
              )}
              <div className="sm:col-span-3">
                <label className={LABEL} htmlFor={`${prefix}-venue`}>
                  このステージの会場 <span className="text-xs font-semibold text-ink-muted">イベントと違う会場の場合のみ</span>
                </label>
                <select
                  id={`${prefix}-venue`}
                  name={`${prefix}[venueId]`}
                  value={app.venueId}
                  onChange={(e) => update(app.key, { venueId: e.target.value })}
                  className="field cursor-pointer font-bold"
                >
                  <option value="">イベントと同じ会場</option>
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                      {v.prefecture ? `（${v.prefecture}）` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                  <label className={LABEL} htmlFor={`${prefix}-note`}>
                    備考
                  </label>
                  <input
                    id={`${prefix}-note`}
                    name={`${prefix}[note]`}
                    value={app.note}
                    onChange={(e) => update(app.key, { note: e.target.value })}
                    maxLength={300}
                    className="field"
                  />
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-1 text-xs font-black">
                  セットリスト <span className="pixel text-[10px] font-normal text-ink-muted">TRACKS</span>
                </p>
                <SetlistRows initial={app.items} songs={songs} namePrefix={`${prefix}[items]`} />
                {app.items.length > 0 && (
                  <label className="mt-3 flex items-center gap-2 text-xs font-bold text-candy-deep">
                    <input type="checkbox" name={`${prefix}[clear]`} className="h-4 w-4 accent-[var(--color-candy-deep)]" />
                    このステージのセットリストを削除する
                  </label>
                )}
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setApps((list) => [...list, blankAppearance(list[list.length - 1]?.date ?? firstDate)])}
          className="btn-game bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-lav-deep)]"
        >
          ＋ ステージを追加
        </button>
        <FieldError message={state.errors?.appearances} />
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
          {state.error}
        </p>
      )}

      <SubmitButton className="disabled:opacity-60">{pending ? "保存中…" : event ? "保存する" : "登録する"}</SubmitButton>
    </form>
  );
}

const CTRL =
  "h-8 w-8 rounded-full border-2 border-aqua bg-white text-xs font-bold text-ink-soft transition hover:bg-aqua disabled:opacity-30";
