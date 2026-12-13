// Balance card from Jiro "AI Budget Tracker Hero – Velara": the big portfolio value
// with its delta chip, range buttons and the wave of bars with one glowing peak.
// The bars are the person's real monthly totals; the glowing one is the selected
// month, and tapping a bar opens that month.
import { motion } from 'framer-motion';
import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { fmt0, fmtMonthLong, MONTH_NAMES } from '@/lib/format';
import { Delta, useCount, useRun } from './kit';

const RANGES = [{ k: 6, l: '6ח׳' }, { k: 12, l: '12ח׳' }, { k: 24, l: '24ח׳' }] as const;

export function BalanceCard({ total, kicker, deltaPct, deltaLabel, series, month, onMonth, onAdd, onExport, note }: {
  total: number; kicker: string; deltaPct: number | null; deltaLabel: string; note?: React.ReactNode;
  series: { month: string; total: number }[]; month: string; onMonth: (m: string) => void; onAdd: () => void; onExport: () => void;
}) {
  const [ref, run] = useRun<HTMLDivElement>();
  const [range, setRange] = useState<6 | 12 | 24>(12);
  const [hover, setHover] = useState<string | null>(null);
  const v = useCount(total, run);
  const end = month ? Math.max(0, series.findIndex(d => d.month === month)) : series.length - 1;
  const data = series.slice(Math.max(0, end - range + 1), Math.max(end + 1, Math.min(series.length, range)));
  const max = Math.max(1, ...data.map(d => d.total));
  const shown = data.find(d => d.month === hover);

  return (
    <div ref={ref} className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.01] p-6 shadow-2xl md:p-9">
      <div aria-hidden className="absolute -end-32 -top-32 h-full w-[400px] rounded-full bg-violet-glow/10 blur-[100px]" />

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">{kicker}</h2>
          <div className="flex flex-wrap items-center gap-3 md:gap-4">
            <span data-testid="total" className="tabular text-[44px] font-bold leading-none tracking-tighter text-white md:text-6xl">
              ₪{Math.round(v).toLocaleString('he-IL')}
            </span>
            <motion.span initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .3 }}>
              <Delta pct={deltaPct} label={deltaLabel} className="shadow-[0_0_15px_rgba(52,211,153,0.1)]" />
            </motion.span>
          </div>
          {note && <p className="mt-3 max-w-[52ch] text-[13.5px] leading-relaxed text-white/55">{note}</p>}
        </div>
        <div className="flex gap-2" role="group" aria-label="טווח">
          {RANGES.map(r => (
            <button key={r.k} onClick={() => setRange(r.k)} aria-pressed={range === r.k}
              className={`h-11 min-w-[44px] rounded-xl border px-2 text-[11px] font-bold transition-all ${range === r.k ? 'border-white bg-white text-black shadow-lg' : 'border-white/5 text-white/40 hover:border-white/10 hover:bg-white/5'}`}>
              {r.l}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-8">
        <div className="relative flex h-32 items-end gap-1.5 px-1 md:h-36 md:gap-2.5" onPointerLeave={() => setHover(null)}>
          {data.map((d, i) => {
            const on = d.month === month;
            return (
              <button key={d.month} data-m={d.month} onClick={() => onMonth(d.month)} onPointerEnter={() => setHover(d.month)} onFocus={() => setHover(d.month)}
                aria-label={`${fmtMonthLong(d.month)} ₪${fmt0(d.total)}`} aria-pressed={on} className="group/bar relative flex h-full flex-1 items-end">
                <motion.span
                  initial={{ height: '0%' }} animate={{ height: run ? `${Math.max(4, (d.total / max) * 100)}%` : '0%' }}
                  transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.03 * i }}
                  className={`relative block w-full rounded-t-xl transition-colors duration-300 ${on ? 'bg-gradient-to-t from-violet-glow to-violet-soft shadow-[0_0_40px_rgba(168,85,247,0.5)]' : hover === d.month ? 'bg-white/[0.2]' : 'bg-white/[0.08] group-hover/bar:bg-white/[0.15]'}`}
                />
              </button>
            );
          })}
          {shown && (
            <div className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-md bg-white px-2 py-1 text-[11px] font-black text-black shadow-xl"
              style={{ right: `${Math.min(88, Math.max(12, ((data.indexOf(shown) + 0.5) / data.length) * 100))}%`, transform: 'translateX(50%)' }}>
              {fmtMonthLong(shown.month)} · ₪{fmt0(shown.total)}
            </div>
          )}
        </div>
        <div className="mt-2 flex gap-1.5 px-1 text-[10px] md:gap-2.5">
          {data.map((d, i) => {
            const mo = parseInt(d.month.slice(5), 10);
            const show = data.length <= 12 || i % 2 === (data.length - 1) % 2;
            return <span key={d.month} className={`flex-1 text-center ${d.month === month ? 'font-bold text-white' : 'text-white/30'}`}>{show ? MONTH_NAMES[mo] : ''}</span>;
          })}
        </div>
      </div>

      <div className="relative z-10 mt-6 flex flex-wrap gap-3">
        <button onClick={onAdd} className="flex items-center gap-2 rounded-xl bg-violet-glow px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_0_20px_rgba(168,85,247,0.2)] transition-all hover:brightness-110">
          <Plus size={16} /> הוספת הוצאה
        </button>
        <button onClick={onExport} className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-5 py-2.5 text-[13px] font-semibold text-white/60 transition-all hover:bg-white/5 hover:text-white">
          <Download size={16} /> ייצוא CSV
        </button>
      </div>
    </div>
  );
}
