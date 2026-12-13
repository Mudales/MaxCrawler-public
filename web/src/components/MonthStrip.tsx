import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useStore } from '@/state/store';
import { MONTH_NAMES } from '@/lib/format';

/** Horizontal month timeline. The selected month scrolls itself into view. */
export function MonthStrip() {
  const { months, month, setMonth } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const list = [...months].reverse();

  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>('[data-on="true"]');
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [month, months.length]);

  let lastYear = '';
  return (
    <div ref={ref} className="no-scrollbar -mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 py-1 md:mx-0 md:px-0" aria-label="בחירת חודש">
      <Pill on={month === ''} onClick={() => setMonth('')}>כל הזמן</Pill>
      {list.map(m => {
        const y = m.slice(0, 4);
        const showYear = y !== lastYear;
        lastYear = y;
        return (
          <div key={m} className="flex items-center gap-1.5">
            {showYear && <span className="ps-1 text-[10px] font-semibold text-white/30">{y}</span>}
            <Pill on={month === m} onClick={() => setMonth(m)}>{MONTH_NAMES[parseInt(m.slice(5), 10)]}</Pill>
          </div>
        );
      })}
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button data-on={on} onClick={onClick} aria-pressed={on}
      className={`relative min-h-[36px] shrink-0 snap-center rounded-full px-3.5 text-xs font-medium transition-colors ${on ? 'text-white' : 'text-white/50 hover:text-white/80'}`}>
      {on && <motion.span layoutId="month-pill" className="absolute inset-0 -z-10 rounded-full border border-violet-glow/50 bg-violet-glow/20 shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
      {children}
    </button>
  );
}
