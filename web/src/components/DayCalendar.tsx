import { motion } from 'framer-motion';
import { fmt0 } from '@/lib/format';

const WEEK = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

/** The month as a calendar, each day shaded by spend. Tap a day to list it. */
export function DayCalendar({ month, values, color, selected, onSelect, today }: {
  month: string; values: number[]; color: string; selected: number | null; onSelect: (d: number | null) => void; today: number | null;
}) {
  const [y, m] = month.split('-').map(Number);
  const lead = new Date(y, m - 1, 1).getDay();          // 0 = Sunday, the first column in Hebrew
  const max = Math.max(1, ...values);
  const cells: (number | null)[] = [...Array(lead).fill(null), ...values.map((_, i) => i + 1)];
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 pb-1.5 text-center text-[11px] text-white/35">{WEEK.map(d => <span key={d}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d === null) return <span key={`e${i}`} />;
          const v = values[d - 1];
          const a = v > 0 ? 0.12 + 0.78 * Math.sqrt(v / max) : 0;
          const on = selected === d;
          return (
            <motion.button key={d} layout="position" onClick={() => onSelect(on ? null : d)} aria-pressed={on}
              aria-label={`${d} בחודש · ₪${fmt0(v)}`} title={`${d}/${m} · ₪${fmt0(v)}`}
              className={`relative flex aspect-square min-h-[40px] flex-col justify-between rounded-md p-1 text-start transition-[outline-color] md:p-1.5 ${on ? 'outline outline-2 outline-white' : 'outline outline-1 outline-transparent hover:outline-white/40'}`}
              style={{ background: v > 0 ? `color-mix(in srgb, ${color} ${Math.round(a * 100)}%, #18171d)` : 'rgba(239,233,223,.03)' }}>
              <span className={`text-[11px] leading-none ${a > 0.55 ? 'text-ink font-semibold' : 'text-white/55'} ${today === d ? 'underline decoration-2 underline-offset-2' : ''}`}>{d}</span>
              {v > 0 && <span className={`hidden truncate text-[10px] font-medium leading-none sm:block ${a > 0.55 ? 'text-ink' : 'text-white/75'}`}>{v >= 1000 ? `${(v / 1000).toFixed(1)}k` : fmt0(v)}</span>}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
