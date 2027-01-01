"use client";

import { useActionState, useState } from "react";
import { submitEventProposal, type EventProposalState } from "@/app/propose/event/actions";
import { keepFormValues } from "@/components/ui/formReset";
import { EVENT_TYPES, EVENT_TYPE_LABELS, type EventType } from "@/lib/types";

interface StageRow {
  /** Stable React key so inputs keep their state while rows are reordered. */
  key: string;
  label: string;
  date: string;
  start: string;
  end: string;
  minutes: string;
  /** "1" / "0" / "" (= unknown) */
  usesSe: string;
  note: string;
}

const newKey = () => Math.random().toString(36).slice(2);
const blankStage = (date = ""): StageRow => ({ key: newKey(), label: "", date, start: "", end: "", minutes: "", usesSe: "", note: "" });

interface EventProposalFormProps {
  /** Known venues for the autocomplete list (name + prefecture). */
  venues: { name: string; prefecture: string | null }[];
}

/** Anonymous proposal of an event: title, venue and one row per appearance. Fields are rendered as
 *  `stages[i][…]` so a plain <form action> can collect them with stagesFromForm(). */
export function EventProposalForm({ venues }: EventProposalFormProps) {
  const [state, formAction, pending] = useActionState<EventProposalState, FormData>(submitEventProposal, {});
  // Controlled so the values stay in React state and reappear after a failed action (see keepFormValues).
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState<EventType>("joint");
  const [venueName, setVenueName] = useState("");
  const [prefecture, setPrefecture] = useState("");
  const [city, setCity] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [note, setNote] = useState("");
  const [stages, setStages] = useState<StageRow[]>([blankStage()]);
  const [submitterName, setSubmitterName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [comment, setComment] = useState("");

  const update = (key: string, patch: Partial<StageRow>) =>
    setStages((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, delta: number) =>
    setStages((rows) => {
      const to = i + delta;
      if (to < 0 || to >= rows.length) return rows;
      const next = [...rows];
      [next[i], next[to]] = [next[to], next[i]];
      return next;
    });
  const add = () => setStages((rows) => [...rows, blankStage(rows[rows.length - 1]?.date)]);

  // Row-level problems ("stages.0.date") are listed above the rows with the row number.
  const stageErrors = Object.entries(state.errors ?? {})
    .filter(([k]) => k.startsWith("stages"))
    .map(([k, m]) => {
      const i = Number(k.split(".")[1]);
      return Number.isInteger(i) ? `出演${i + 1}: ${m}` : m;
    });

  return (
    <form action={formAction} onReset={keepFormValues} className="space-y-6" noValidate>
      <div>
        <label className="field-label" htmlFor="title">
          イベント名 <span className="text-candy-deep">*</span>
        </label>
        <input
          id="title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          className="field"
          placeholder="公式の表記そのままにお願いします"
        />
        <FieldError message={state.errors?.title} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="field-label" htmlFor="eventType">
            種別
          </label>
          <select
            id="eventType"
            name="eventType"
            value={eventType}
            onChange={(e) => setEventType(e.target.value as EventType)}
            className="field cursor-pointer font-bold"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {EVENT_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="venueName">
            会場名 <span className="text-candy-deep">*</span>
          </label>
          <input
            id="venueName"
            name="venueName"
            list="venue-names"
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
            maxLength={80}
            required
            autoComplete="off"
            className="field"
            placeholder="入力すると登録済みの会場が候補に出ます"
          />
          <datalist id="venue-names">
            {venues.map((v) => (
              <option key={v.name} value={v.name}>
                {v.prefecture ?? ""}
              </option>
            ))}
          </datalist>
          <FieldError message={state.errors?.venueName} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="venuePrefecture">
            都道府県 <span className="text-xs font-semibold text-ink-muted">新しい会場の場合のみ</span>
          </label>
          <input
            id="venuePrefecture"
            name="venuePrefecture"
            value={prefecture}
            onChange={(e) => setPrefecture(e.target.value)}
            maxLength={20}
            className="field"
            placeholder="例: 東京都"
          />
          <FieldError message={state.errors?.venuePrefecture} />
        </div>
        <div>
          <label className="field-label" htmlFor="venueCity">
            市区 <span className="text-xs font-semibold text-ink-muted">新しい会場の場合のみ</span>
          </label>
          <input
            id="venueCity"
            name="venueCity"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            maxLength={40}
            className="field"
            placeholder="例: 渋谷区"
          />
          <FieldError message={state.errors?.venueCity} />
        </div>
      </div>

      <div>
        <label className="field-label" htmlFor="officialUrl">
          公式ページURL（任意）
        </label>
        <input
          id="officialUrl"
          name="officialUrl"
          type="url"
          value={officialUrl}
          onChange={(e) => setOfficialUrl(e.target.value)}
          maxLength={300}
          className="field"
          placeholder="https://"
        />
        <FieldError message={state.errors?.officialUrl} />
      </div>

      <fieldset>
        <legend className="field-label">
          出演 <span className="pixel text-[10px] text-ink-muted">STAGES</span> <span className="text-candy-deep">*</span>
        </legend>
        <p className="mb-2 text-xs font-semibold text-ink-muted">
          ステージに立った日ごとに1行入力してください。同じ日に複数回出演した場合はその回数だけ追加できます。持ち時間・SEはわかる範囲で構いません。
        </p>
        {stageErrors.length > 0 && (
          <p role="alert" className="mb-2 rounded-xl border-2 border-candy-deep bg-candy px-3 py-2 text-xs font-bold">
            {stageErrors.join(" / ")}
          </p>
        )}
        <ol className="space-y-3">
          {stages.map((row, i) => {
            const name = (field: keyof Omit<StageRow, "key">) => `stages[${i}][${field}]`;
            return (
              <li key={row.key} className="rounded-2xl border-2 border-aqua bg-white/85 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="pixel text-xs text-aqua-deep">STAGE {i + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`出演${i + 1} を上へ`} className={CTRL}>
                      ▲
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === stages.length - 1}
                      aria-label={`出演${i + 1} を下へ`}
                      className={CTRL}
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => setStages((rows) => (rows.length === 1 ? [blankStage()] : rows.filter((r) => r.key !== row.key)))}
                      aria-label={`出演${i + 1} を削除`}
                      className={`${CTRL} text-candy-deep`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-date`}>
                      日付 <span className="text-candy-deep">*</span>
                    </label>
                    <input
                      id={`${row.key}-date`}
                      name={name("date")}
                      type="date"
                      value={row.date}
                      onChange={(e) => update(row.key, { date: e.target.value })}
                      required
                      className="field"
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-label`}>
                      ステージ名（任意）
                    </label>
                    <input
                      id={`${row.key}-label`}
                      name={name("label")}
                      value={row.label}
                      onChange={(e) => update(row.key, { label: e.target.value })}
                      maxLength={40}
                      className="field"
                      placeholder="DAY1 / 昼の部 / 1回目"
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-se`}>
                      SE
                    </label>
                    <select
                      id={`${row.key}-se`}
                      name={name("usesSe")}
                      value={row.usesSe}
                      onChange={(e) => update(row.key, { usesSe: e.target.value })}
                      className="field cursor-pointer font-bold"
                    >
                      <option value="">わからない</option>
                      <option value="1">あり</option>
                      <option value="0">なし</option>
                    </select>
                  </div>
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-start`}>
                      ステージ開始・終了
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id={`${row.key}-start`}
                        name={name("start")}
                        type="time"
                        value={row.start}
                        onChange={(e) => update(row.key, { start: e.target.value })}
                        className="field"
                        aria-label="ステージ開始"
                      />
                      <span className="text-xs font-bold text-ink-muted">–</span>
                      <input
                        name={name("end")}
                        type="time"
                        value={row.end}
                        onChange={(e) => update(row.key, { end: e.target.value })}
                        className="field"
                        aria-label="ステージ終了"
                      />
                    </div>
                  </div>
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-minutes`}>
                      または持ち時間（分）
                    </label>
                    <input
                      id={`${row.key}-minutes`}
                      name={name("minutes")}
                      type="number"
                      min={1}
                      max={600}
                      value={row.minutes}
                      onChange={(e) => update(row.key, { minutes: e.target.value })}
                      className="field"
                      placeholder="例: 25"
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor={`${row.key}-note`}>
                      備考（任意）
                    </label>
                    <input
                      id={`${row.key}-note`}
                      name={name("note")}
                      value={row.note}
                      onChange={(e) => update(row.key, { note: e.target.value })}
                      maxLength={300}
                      className="field"
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={add}
          className="btn-game mt-3 bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-mint-deep)]"
        >
          ＋ 出演を追加
        </button>
      </fieldset>

      <div>
        <label className="field-label" htmlFor="note">
          イベントの備考（任意）
        </label>
        <textarea
          id="note"
          name="note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          className="field resize-y"
          placeholder="チケット情報や公演の補足など"
        />
        <FieldError message={state.errors?.note} />
      </div>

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
          <FieldError message={state.errors?.submitterName} />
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
          placeholder="判断の助けになる情報があると嬉しいです"
        />
        <FieldError message={state.errors?.comment} />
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
          disabled={pending}
          className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-7 py-3 text-base text-white [--btn-ring:var(--color-candy-deep)] disabled:opacity-60"
        >
          {pending ? "送信中…" : "申請する"}
        </button>
        <p className="text-xs font-semibold text-ink-muted">
          申請内容は管理者の確認・承認後にイベントとして登録されます。それまではサイトに表示されません。
        </p>
      </div>
    </form>
  );
}

const LABEL = "mb-1 block text-xs font-extrabold text-ink-soft";
const CTRL =
  "h-9 w-9 rounded-full border-2 border-aqua bg-white text-xs font-bold text-ink-soft transition hover:bg-aqua disabled:opacity-30";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 text-xs font-bold text-candy-deep">
      {message}
    </p>
  );
}
