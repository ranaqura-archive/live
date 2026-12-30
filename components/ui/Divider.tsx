import type { Section } from "@/lib/types";

/** Poster-style divider: ─── ✦ ─ ✦ ─ ✦ ─── */
export function Divider({ label }: { label?: string }) {
  return (
    <div aria-hidden className="my-10 flex items-center gap-3">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-aqua-deep/50" />
      {label ? (
        <span className="pixel text-xs text-ink-soft">{label}</span>
      ) : (
        <span className="rainbow-text text-lg leading-none">✦ ✧ ✦</span>
      )}
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-aqua-deep/50" />
    </div>
  );
}

const SECTION_HEADINGS: Record<Section, string> = {
  main: "",
  mc: "MC",
  encore: "ENCORE STAGE",
  double_encore: "W ENCORE",
};

/** Divider inserted inside a setlist row whenever the section changes (本編 → ENCORE etc.). */
export function SectionDivider({ section }: { section: Section }) {
  const label = SECTION_HEADINGS[section];
  if (!label) return null;
  return (
    <div className="mb-3 flex items-center gap-3" role="separator">
      <span className="rainbow-line h-1 flex-1 rounded-full" />
      <span className="pixel text-sm font-bold text-ink">{label}</span>
      <span className="rainbow-line h-1 flex-1 rounded-full" />
    </div>
  );
}
