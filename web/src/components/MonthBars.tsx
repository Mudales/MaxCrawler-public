import { motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { fmtMonth, ils } from '@/lib/format';

/**
 * One bar per month, the selected one lit. Tap a bar — or drag across them on touch — to change month.
 */
export function MonthBars({ data, selected, onSelect, height = 180, color = '#9277ff' }: {
  data: { month: string; total: number }[]; selected: string; onSelect: (m: string) => void; height?: number; color?: string;
}) {
  const max = Math.max(1, ...data.map(d => d.total));
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const scrubbing = useRef(false);

  const monthAt = (clientX: number) => {
    const el = wrap.current;
    if (!el || !data.length) return null;
    const r = el.getBoundingClientRect();
    // RTL: the first (oldest) bar sits at the right edge.
    const frac = (r.right - clientX) / r.width;
    const i = Math.min(data.length - 1, Math.max(0, Math.floor(frac * data.length)));
    return data[i].month;
  };

  const shown = hover || selected;
  const shownRow = data.find(d => d.month === shown);

  return (
    <div>
      <div className="mb-2 flex h-5 items-center justify-between text-xs text-white/50">
        <span>{shownRow ? fmtMonth(shownRow.month) : 'כל הזמן'}</span>
        <span className="font-display text-base font-bold text-white">{shownRow ? ils(shownRow.total) : ''}</span>
      </div>
      <div ref={wrap} className="flex touch-pan-y items-end gap-[5px]" style={{ height }}
        onPointerDown={e => { scrubbing.current = e.pointerType !== 'mouse'; const m = monthAt(e.clientX); if (m) onSelect(m); }}
        onPointerMove={e => { const m = monthAt(e.clientX); setHover(m); if (scrubbing.current && m && m !== selected) onSelect(m); }}
        onPointerUp={() => { scrubbing.current = false; }}
        onPointerLeave={() => { setHover(null); scrubbing.current = false; }}
        role="listbox" aria-label="סה״כ חודשי">
        {data.map((d, i) => {
          const on = d.month === selected;
          const pct = Math.max(4, (d.total / max) * 100);
          return (
            <motion.div key={d.month} role="option" aria-selected={on} aria-label={`${fmtMonth(d.month)} ${ils(d.total)}`}
              initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ duration: .7, delay: i * 0.025, ease: [0.25, 1, 0.5, 1] }}
              className="relative flex-1 cursor-pointer rounded-t-[3px] transition-colors"
              style={{ background: on || hover === d.month ? color : 'rgba(239,233,223,.14)' }} />
          );
        })}
      </div>
      <div className="mt-2 flex gap-[5px] text-[9px] text-white/30">
        {data.map((d, i) => (
          <span key={d.month} className={`flex-1 text-center ${d.month === selected ? 'font-semibold text-white' : ''}`}>
            {(data.length <= 12 || i % 2 === 0) ? fmtMonth(d.month).split(' ')[0] : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
