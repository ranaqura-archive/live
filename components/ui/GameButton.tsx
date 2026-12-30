import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Tone = "primary" | "secondary" | "accent" | "danger" | "ghost" | "ink";
type Size = "xs" | "sm" | "md" | "lg";

const TONES: Record<Tone, string> = {
  primary: "bg-linear-to-r from-aqua-deep to-lav-deep text-white [--btn-ring:var(--color-lav-deep)]",
  secondary: "bg-white text-ink [--btn-ring:var(--color-aqua-deep)] hover:bg-aqua",
  accent: "bg-linear-to-r from-candy-deep to-mc-orange text-white [--btn-ring:var(--color-candy-deep)]",
  danger: "bg-white text-candy-deep [--btn-ring:var(--color-candy-deep)] hover:bg-candy",
  ghost: "bg-white/80 text-ink-soft [--btn-ring:var(--color-ink-muted)] hover:bg-white",
  ink: "bg-ink text-white [--btn-ring:var(--color-ink)]",
};

const SIZES: Record<Size, string> = {
  xs: "px-3 py-1 text-xs",
  sm: "px-4 py-1.5 text-sm",
  md: "px-5 py-2.5 text-sm sm:text-base",
  lg: "px-7 py-3.5 text-base sm:text-lg",
};

interface CommonProps {
  tone?: Tone;
  size?: Size;
  className?: string;
  children: ReactNode;
  /** Show the ▶ menu cursor on hover. */
  cursor?: boolean;
}

type AnchorProps = CommonProps & { href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "className" | "children">;
type ButtonProps = CommonProps & { href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

export function GameButton(props: AnchorProps | ButtonProps) {
  const { tone = "primary", size = "md", className = "", children, cursor = true } = props;
  const classes = `btn-game ${TONES[tone]} ${SIZES[size]} ${className}`;
  const inner = (
    <>
      {cursor && <span className="btn-cursor" aria-hidden>
        ▶
      </span>}
      {children}
    </>
  );
  if (props.href !== undefined) {
    const { href, tone: _t, size: _s, className: _c, children: _ch, cursor: _cu, ...rest } = props;
    return (
      <a href={href} className={classes} {...rest}>
        {inner}
      </a>
    );
  }
  const { tone: _t, size: _s, className: _c, children: _ch, cursor: _cu, href: _h, ...rest } = props;
  return (
    <button className={classes} {...rest}>
      {inner}
    </button>
  );
}
