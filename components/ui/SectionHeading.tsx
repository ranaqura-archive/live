import type { ReactNode } from "react";
import { ACCENTS } from "@/lib/site";

interface SectionHeadingProps {
  title: ReactNode;
  /** Small pixel-font sub label, e.g. "QUEST LOG" */
  en?: string;
  /** Picks a member colour for the ▶ marker. */
  accent?: number;
  className?: string;
}

export function SectionHeading({ title, en, accent = 0, className = "" }: SectionHeadingProps) {
  const color = ACCENTS[Math.abs(accent) % ACCENTS.length];
  return (
    <div className={`mb-4 flex items-center gap-3 ${className}`}>
      <span className="pixel text-lg leading-none" style={{ color }} aria-hidden>
        ▶
      </span>
      <h2 className="text-xl font-black leading-tight sm:text-2xl">{title}</h2>
      {en && <span className="pixel mt-1 text-xs text-ink-soft">{en}</span>}
    </div>
  );
}
