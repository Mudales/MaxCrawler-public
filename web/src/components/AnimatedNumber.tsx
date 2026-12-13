import { animate, useInView } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/hooks';

/** Counts to `value` with an ease-out-quart — the counter from Jiro's "Stats &
 *  Metrics 01 Kelo", re-targeting smoothly whenever the value changes. */
export function AnimatedNumber({ value, prefix = '', suffix = '', decimals = 0, className = '' }:
  { value: number; prefix?: string; suffix?: string; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const reduced = useReducedMotion();
  const fmt = (n: number) => prefix + n.toLocaleString('he-IL', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced || !inView) { el.textContent = fmt(inView || reduced ? value : from.current); if (inView || reduced) from.current = value; return; }
    const c = animate(from.current, value, {
      duration: 1.2, ease: [0.25, 1, 0.5, 1],
      onUpdate: v => { el.textContent = fmt(v); },
    });
    from.current = value;
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, inView, reduced]);

  return <span ref={ref} className={`tabular ${className}`}>{fmt(0)}</span>;
}
