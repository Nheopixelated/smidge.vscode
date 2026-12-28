// A number that counts to its new value. Only for the eye: screen readers get the final value from its place on the page.
import { useEffect, useRef, useState } from 'react';

export const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// `now`: no counting (any more), show the real number at once
export function useCount(to: number, ms: number, { from = to, wait = 0, now = false }: { from?: number; wait?: number; now?: boolean } = {}) {
  const [n, setN] = useState(from);
  const shown = useRef(from);
  const still = now || calm.matches;
  useEffect(() => {
    const show = (x: number) => { shown.current = x; setN(x); };
    if (still || shown.current === to) return show(to);
    const first = shown.current, start = performance.now() + wait;
    let frame = 0;
    const step = () => {
      const part = Math.min(1, Math.max(0, (performance.now() - start) / ms));
      show(Math.round(first + (to - first) * (1 - (1 - part) ** 2)));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, ms, wait, still]);
  return still ? to : n;
}
