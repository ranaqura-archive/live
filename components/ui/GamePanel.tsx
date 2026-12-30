import type { HTMLAttributes, ReactNode } from "react";

export type PanelTone =
  | "aqua"
  | "mint"
  | "lav"
  | "candy"
  | "cream"
  | "red"
  | "yellow"
  | "pink"
  | "sky"
  | "purple"
  | "orange"
  | "ink";

const TONES: Record<PanelTone, string> = {
  aqua: "border-aqua-deep",
  mint: "border-mint-deep",
  lav: "border-lav-deep",
  candy: "border-candy-deep",
  cream: "border-cream-deep",
  red: "border-mc-red",
  yellow: "border-mc-yellow",
  pink: "border-mc-pink",
  sky: "border-mc-sky",
  purple: "border-mc-purple",
  orange: "border-mc-orange",
  ink: "border-ink",
};

interface GamePanelProps extends HTMLAttributes<HTMLDivElement> {
  tone?: PanelTone;
  children: ReactNode;
}

/** A game-dialog style card: white, thick pastel border, inner white line, soft shadow. */
export function GamePanel({ tone = "aqua", className = "", children, ...rest }: GamePanelProps) {
  return (
    <div className={`game-panel ${TONES[tone]} ${className}`} {...rest}>
      {children}
    </div>
  );
}
