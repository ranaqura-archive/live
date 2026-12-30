import type { StageTime } from "@/lib/format";

/** Game-HUD style timer badge for 持ち時間. Renders nothing when no time is registered. */
export function StageTimeBadge({ time, className = "" }: { time: StageTime; className?: string }) {
  if (!time.label && !time.minutes) return null;
  const text = [time.label, time.minutes ? `${time.minutes}分` : ""].filter(Boolean).join("／");
  return (
    <span className={`pixel inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1 text-xs text-white ${className}`}>
      <span className="text-mc-yellow">PLAY TIME</span>
      <span>{text}</span>
    </span>
  );
}
