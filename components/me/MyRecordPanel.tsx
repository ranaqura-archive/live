"use client";

import { useEffect, useActionState, useState } from "react";
import { saveMyRecordAction, type MyRecordState } from "@/app/me/actions";
import { keepFormValues } from "@/components/ui/formReset";
import { RECORD_TARGETS } from "@/lib/members";
import type { MyRecordCounts } from "@/lib/types";

interface MyRecordPanelProps {
  eventId: number;
  /** Saved counts per target key; targets without a row are absent. */
  initial: Record<string, MyRecordCounts>;
}

/** Counts are kept as strings so a field can be cleared while typing; "" counts as 0 when saved. */
type Counts = Record<string, { cheki: string; photo: string }>;

const STEP =
  "h-9 w-9 shrink-0 rounded-full border-2 border-aqua bg-white text-sm font-bold text-ink-soft transition hover:bg-aqua disabled:opacity-30";

/** Private log on an event page: how many cheki / photos the visitor took, per member and 囲み. */
export function MyRecordPanel({ eventId, initial }: MyRecordPanelProps) {
  const [state, formAction, pending] = useActionState<MyRecordState, FormData>(saveMyRecordAction, {});
  const [counts, setCounts] = useState<Counts>(() =>
    Object.fromEntries(RECORD_TARGETS.map((t) => [t.key, { cheki: String(initial[t.key]?.cheki ?? 0), photo: String(initial[t.key]?.photo ?? 0) }])),
  );
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (state.saved) setDirty(false);
  }, [state]);

  const set = (key: string, field: "cheki" | "photo", value: string) => {
    const digits = value.replaceAll(/\D/g, "").slice(0, 3);
    setCounts((c) => ({ ...c, [key]: { ...c[key], [field]: digits } }));
    setDirty(true);
  };
  const bump = (key: string, field: "cheki" | "photo", delta: number) => {
    const next = Math.min(999, Math.max(0, Number(counts[key][field] || 0) + delta));
    set(key, field, String(next));
  };

  return (
    <form action={formAction} onReset={keepFormValues} noValidate>
      <input type="hidden" name="eventId" value={eventId} />
      <ul className="divide-y-2 divide-candy/50">
        {RECORD_TARGETS.map((target) => (
          <li key={target.key} className="grid grid-cols-2 items-center gap-x-3 gap-y-1 py-2.5 sm:grid-cols-[10rem_1fr_1fr]">
            <span className="col-span-2 flex items-center gap-2 font-extrabold sm:col-span-1">
              <span aria-hidden className={`h-3.5 w-3.5 shrink-0 rounded-full border-2 border-ink/15 ${target.dot}`} />
              {target.key}
            </span>
            <Counter
              label="チェキ"
              name={"cheki[" + target.key + "]"}
              value={counts[target.key].cheki}
              onChange={(v) => set(target.key, "cheki", v)}
              onBump={(d) => bump(target.key, "cheki", d)}
            />
            <Counter
              label="写メ"
              name={"photo[" + target.key + "]"}
              value={counts[target.key].photo}
              onChange={(v) => set(target.key, "photo", v)}
              onBump={(d) => bump(target.key, "photo", d)}
            />
          </li>
        ))}
      </ul>

      {state.error && (
        <p role="alert" className="mt-4 rounded-2xl border-2 border-candy-deep bg-candy px-4 py-3 text-sm font-bold">
          {state.error}
          {Object.values(state.errors ?? {}).length > 0 && ` (${Object.values(state.errors ?? {}).join(" / ")})`}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="btn-game bg-linear-to-r from-candy-deep to-mc-orange px-6 py-2.5 text-sm text-white [--btn-ring:var(--color-candy-deep)] disabled:opacity-60"
        >
          {pending ? "保存中…" : "保存する"}
        </button>
        <span role="status" className={`text-xs font-bold ${dirty ? "text-ink-soft" : "text-mint-deep"}`}>
          {pending ? "保存中…" : state.error ? "" : dirty ? "未保存の変更があります" : state.saved ? "保存しました ✦" : ""}
        </span>
      </div>
    </form>
  );
}

function Counter({
  label,
  name,
  value,
  onChange,
  onBump,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBump: (delta: number) => void;
}) {
  const n = Number(value || 0);
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="w-9 shrink-0 text-xs font-extrabold text-ink-soft">{label}</span>
      <button type="button" onClick={() => onBump(-1)} disabled={n <= 0} aria-label={`${label}を1枚減らす`} className={STEP}>
        −
      </button>
      <input
        name={name}
        type="number"
        inputMode="numeric"
        min={0}
        max={999}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label}の枚数`}
        className="field w-14 px-1 py-1 text-center font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button type="button" onClick={() => onBump(1)} disabled={n >= 999} aria-label={`${label}を1枚増やす`} className={STEP}>
        ＋
      </button>
    </div>
  );
}
