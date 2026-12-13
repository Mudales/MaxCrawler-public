import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/state/store';
import { monthlyTotals } from '@/lib/data';
import { fmtMonthLong, MONTH_NAMES } from '@/lib/format';

/**
 * Month picker as a tiny histogram: one bar per month, its height that month's
 * spend. Tap or drag across it, or use ← → (newer is to the left). The chosen month
 * scrolls to the middle on a phone.
 */
export function MonthDial() {
  const s = useStore();
  const data = useMemo(() => monthlyTotals(s.personAll), [s.personAll]);
  const max = Math.max(1, ...data.map(d => d.total));
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const drag = useRef(false);
  const i = s.months.indexOf(s.month);
  const step = (d: number) => { if (i >= 0) { const m = s.months[i + d]; if (m) s.setMonth(m); } else if (s.months.length) s.setMonth(s.months[s.months.length - 1]); };

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-on="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [s.month, data.length]);

  const at = (x: number, y: number) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-m]')?.dataset.m;

  return (
    <div className="flex min-w-0 items-end gap-2">
      <button onClick={() => step(-1)} disabled={i <= 0} aria-label="חודש קודם" className="hidden h-11 w-9 shrink-0 place-items-center rounded-md text-white/60 hover:text-white disabled:opacity-25 md:grid"><ChevronRight size={18} /></button>
      <div ref={ref} className="no-scrollbar relative min-w-0 flex-1 touch-pan-x overflow-x-auto"
        onPointerDown={e => { if (e.pointerType === 'mouse') drag.current = true; }}
        onPointerMove={e => { if (!drag.current) return; const m = at(e.clientX, e.clientY); if (m && m !== s.month) s.setMonth(m); }}
        onPointerUp={() => { drag.current = false; }} onPointerLeave={() => { drag.current = false; setHover(null); }}>
        <div className="flex w-max items-end gap-[3px] px-1" role="listbox" aria-label="בחירת חודש">
          {data.map((d, k) => {
            const on = d.month === s.month;
            const mo = parseInt(d.month.slice(5), 10);
            return (
              <button key={d.month} data-m={d.month} data-on={on} role="option" aria-selected={on} aria-label={fmtMonthLong(d.month)}
                onClick={() => s.setMonth(d.month)} onPointerEnter={() => setHover(d.month)}
                className="group relative flex w-[30px] shrink-0 flex-col items-center gap-1 pt-1">
                {mo === 1 && k > 0 && <span className="absolute -top-0.5 start-0 text-[9px] font-semibold text-white/35">{d.month.slice(0, 4)}</span>}
                <span className="flex h-7 w-full items-end justify-center">
                  <motion.i initial={false} animate={{ height: `${Math.max(10, (d.total / max) * 100)}%` }}
                    className={`w-[14px] rounded-t-[4px] ${on ? 'bg-gradient-to-t from-violet-glow to-violet-soft shadow-[0_0_14px_rgba(168,85,247,.6)]' : hover === d.month ? 'bg-white/40' : 'bg-white/[0.1] group-hover:bg-white/30'}`} />
                </span>
                <span className={`text-[11px] leading-none ${on ? 'font-bold text-white' : 'text-white/45'}`}>{MONTH_NAMES[mo]}</span>
                {on && <motion.span layoutId="dial-on" className="absolute -bottom-[6px] h-[3px] w-4 rounded-full bg-violet-glow shadow-glow" />}
              </button>
            );
          })}
          <button onClick={() => s.setMonth('')} data-on={s.month === ''} aria-pressed={s.month === ''}
            className={`ms-2 min-h-[44px] shrink-0 border-s border-white/10 ps-3 text-[12px] ${s.month === '' ? 'font-bold text-white' : 'text-white/50 hover:text-white'}`}>
            כל הזמן
          </button>
        </div>
      </div>
      <button onClick={() => step(1)} disabled={i < 0 || i >= s.months.length - 1} aria-label="חודש הבא" className="hidden h-11 w-9 shrink-0 place-items-center rounded-md text-white/60 hover:text-white disabled:opacity-25 md:grid"><ChevronLeft size={18} /></button>
    </div>
  );
}
