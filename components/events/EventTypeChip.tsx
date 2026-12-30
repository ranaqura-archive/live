import { EVENT_TYPE_LABELS, type EventType } from "@/lib/types";

const CHIP_STYLES: Record<EventType, string> = {
  one_man: "bg-mc-red text-white",
  fes: "bg-mc-orange text-white",
  tour: "bg-mc-purple text-white",
  joint: "bg-mc-sky text-ink",
  other: "bg-white text-ink-soft",
};

export function EventTypeChip({ type }: { type: EventType }) {
  return (
    <span className={`pixel inline-flex rounded-full border-2 border-white px-2.5 py-0.5 text-xs ${CHIP_STYLES[type]}`}>
      {EVENT_TYPE_LABELS[type]}
    </span>
  );
}
