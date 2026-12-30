"use client";

import { useEffect, useState } from "react";

interface TypewriterProps {
  text: string;
  className?: string;
  msPerChar?: number;
}

/** Types `text` one character at a time with a blinking `_` caret. Shows instantly with reduced motion. */
export function Typewriter({ text, className = "", msPerChar = 90 }: TypewriterProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setCount(text.length);
      return;
    }
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= text.length) window.clearInterval(id);
    }, msPerChar);
    return () => window.clearInterval(id);
  }, [text, msPerChar]);

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden>{text.slice(0, count)}</span>
      <span className="caret" aria-hidden>
        _
      </span>
    </span>
  );
}
