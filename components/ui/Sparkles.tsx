const SPARKLES = [
  { top: "6%", left: "4%", char: "✦", size: 18, delay: 0, color: "var(--color-mc-pink)" },
  { top: "14%", left: "12%", char: "❄", size: 22, delay: 1.2, color: "var(--color-mc-sky)" },
  { top: "28%", left: "6%", char: "✧", size: 14, delay: 0.6, color: "var(--color-mc-purple)" },
  { top: "52%", left: "3%", char: "✿", size: 16, delay: 2.1, color: "var(--color-mc-red)" },
  { top: "74%", left: "9%", char: "✦", size: 20, delay: 1.7, color: "var(--color-mc-yellow)" },
  { top: "92%", left: "5%", char: "✧", size: 14, delay: 0.3, color: "var(--color-mc-orange)" },
  { top: "9%", left: "88%", char: "❄", size: 20, delay: 0.9, color: "var(--color-mc-sky)" },
  { top: "22%", left: "95%", char: "✦", size: 16, delay: 2.4, color: "var(--color-mc-purple)" },
  { top: "46%", left: "92%", char: "✧", size: 18, delay: 1.5, color: "var(--color-mc-pink)" },
  { top: "66%", left: "97%", char: "✦", size: 14, delay: 0.2, color: "var(--color-mc-orange)" },
  { top: "84%", left: "90%", char: "❄", size: 18, delay: 2.8, color: "var(--color-mc-red)" },
  { top: "36%", left: "1%", char: "♪", size: 15, delay: 2.0, color: "var(--color-mc-sky)" },
  { top: "60%", left: "98%", char: "♪", size: 15, delay: 0.7, color: "var(--color-mc-yellow)" },
  { top: "98%", left: "60%", char: "✦", size: 16, delay: 1.1, color: "var(--color-mc-pink)" },
];

/** Decorative twinkling background. Pure CSS animation, hidden from screen readers. */
export function Sparkles() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className="sparkle absolute select-none leading-none"
          style={{
            top: s.top,
            left: s.left,
            fontSize: s.size,
            color: s.color,
            animationDelay: `${s.delay}s`,
            opacity: 0.6,
          }}
        >
          {s.char}
        </span>
      ))}
    </div>
  );
}
