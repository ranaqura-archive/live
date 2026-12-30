"use client";

import { useState } from "react";
import { SECTION_LABELS, SECTIONS, type Section } from "@/lib/types";
import { pad2 } from "@/lib/format";

export interface RowValue {
  title: string;
  section: Section;
  note: string;
}

const blank = (): RowValue => ({ title: "", section: "main", note: "" });

interface SetlistRowsProps {
  initial?: RowValue[];
  /** Song titles for the autocomplete list. */
  songs: string[];
  /** Inline error for the whole list (shown above the rows). */
  error?: string;
  /** FormData field prefix. Fields are rendered as `${namePrefix}[i][title|section|note]`. */
  namePrefix?: string;
}

/**
 * Editable ordered list of setlist rows. Renders `items[i][title|section|note]` fields
 * so a plain <form action> can collect them with rowsFromForm().
 */
export function SetlistRows({ initial, songs, error, namePrefix = "items" }: SetlistRowsProps) {
  const [rows, setRows] = useState<RowValue[]>(() => (initial && initial.length > 0 ? initial : [blank()]));

  const update = (i: number, patch: Partial<RowValue>) =>
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const move = (i: number, delta: number) =>
    setRows((rs) => {
      const to = i + delta;
      if (to < 0 || to >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[to]] = [next[to], next[i]];
      return next;
    });
  const remove = (i: number) => setRows((rs) => (rs.length === 1 ? [blank()] : rs.filter((_, j) => j !== i)));
  const add = () => setRows((rs) => [...rs, { ...blank(), section: rs[rs.length - 1]?.section ?? "main" }]);

  let songIndex = 0;
  return (
    <div>
      <datalist id="song-titles">
        {songs.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
      {error && (
        <p role="alert" className="mb-2 rounded-xl border-2 border-candy-deep bg-candy px-3 py-2 text-xs font-bold">
          {error}
        </p>
      )}
      <ol className="space-y-2">
        {rows.map((row, i) => {
          const label = row.section === "mc" ? "MC" : pad2(++songIndex);
          const name = (field: string) => `${namePrefix}[${i}][${field}]`;
          return (
            <li key={i} className="rounded-2xl border-2 border-aqua bg-white/85 p-2.5">
              <input type="hidden" name={name("section")} value={row.section} />
              <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <span className="pixel w-8 shrink-0 text-center text-sm text-aqua-deep">{label}</span>
                <input
                  name={name("title")}
                  list="song-titles"
                  value={row.title}
                  onChange={(e) => update(i, { title: e.target.value })}
                  placeholder={row.section === "mc" ? "MC（内容は任意）" : "曲名"}
                  maxLength={100}
                  autoComplete="off"
                  className="field min-w-0 flex-1"
                  aria-label={`${label} 曲名`}
                />
                <input
                  name={name("note")}
                  value={row.note}
                  onChange={(e) => update(i, { note: e.target.value })}
                  placeholder="メモ（任意）"
                  maxLength={100}
                  className="field w-full sm:w-36"
                  aria-label={`${label} メモ`}
                />
                <select
                  value={row.section}
                  onChange={(e) => update(i, { section: e.target.value as Section })}
                  className="field w-24 shrink-0 py-2 text-xs font-bold"
                  aria-label={`${label} 区分`}
                >
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      {SECTION_LABELS[s]}
                    </option>
                  ))}
                </select>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`${label} を上へ`} className={CTRL}>
                    ▲
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`${label} を下へ`} className={CTRL}>
                    ▼
                  </button>
                  <button type="button" onClick={() => remove(i)} aria-label={`${label} を削除`} className={`${CTRL} text-candy-deep`}>
                    ✕
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={add} className="btn-game bg-white px-4 py-2 text-sm text-ink [--btn-ring:var(--color-mint-deep)]">
          ＋ 行を追加
        </button>
        <span className="pixel text-xs text-ink-soft">TOTAL {songIndex} TRACKS</span>
      </div>
    </div>
  );
}

const CTRL =
  "h-9 w-9 rounded-full border-2 border-aqua bg-white text-xs font-bold text-ink-soft transition hover:bg-aqua disabled:opacity-30";
