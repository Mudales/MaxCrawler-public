import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, categoryHistory } from '@/lib/data';
import { fmt0, fmtMonthLong, MONTH_NAMES } from '@/lib/format';
import { SectionHead } from '@/components/SectionHead';

const SPAN = 12;

/**
 * Small multiples: a year of bars per category on a shared clock. Point at a month
 * in any one of them and every category shows that month. Tap to filter the overview.
 */
export function CategoriesView({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const hist = useMemo(() => categoryHistory(s.personAll), [s.personAll]);
  const end = s.month ? s.months.indexOf(s.month) : s.months.length - 1;
  const strip = s.months.slice(Math.max(0, end - SPAN + 1), end + 1);
  const [hm, setHm] = useState<string | null>(null);
  const shown = hm || strip[strip.length - 1];

  const pick = (name: string) => {
    s.setCatFilter(name);
    s.setTab('main');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <SectionHead title={hm ? `קטגוריות · ${fmtMonthLong(hm)}` : 'קטגוריות'}
        note={hm ? 'הזיזו את הסמן בין החודשים · כל הקטגוריות זזות יחד' : `${cats.length} קטגוריות · שנה אחורה · הצביעו על חודש כדי להשוות`} />
      <div className="grid gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-2 xl:grid-cols-3" onPointerLeave={() => setHm(null)}>
        {cats.map((c, i) => {
          const color = colorOf(c.name);
          const h = hist[c.name] || {};
          const vals = strip.map(m => h[m] || 0);
          const maxV = Math.max(...vals, 1);
          const v = h[shown] || 0;
          const prevM = strip[strip.indexOf(shown) - 1];
          const pv = prevM ? h[prevM] || 0 : 0;
          const pct = pv ? ((v - pv) / pv) * 100 : null;
          const avg = vals.reduce((a, b) => a + b, 0) / (vals.filter(Boolean).length || 1);
          return (
            <motion.div key={c.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.03, .4) }}
              className="group bg-ink p-5 md:p-6">
              <button onClick={() => pick(c.name)} className="flex w-full items-start justify-between gap-3 text-start">
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-[15px]"><i className="h-3 w-3 shrink-0 rounded-sm" style={{ background: color }} /><span className="truncate">{c.icon} {c.name}</span></span>
                  <span className="mt-2 block font-display text-[34px] font-bold leading-none">₪{fmt0(v)}</span>
                  <span className="mt-1.5 block text-xs text-white/45">
                    {pct === null ? (v ? 'חדש בחודש הזה' : 'ללא הוצאה') : <><b className={pct > 0 ? 'text-rose-glow' : 'text-moss'}>{pct > 0 ? '↑' : '↓'} {Math.abs(pct).toFixed(0)}%</b> מהחודש הקודם</>}
                    <span className="text-white/30"> · ממוצע ₪{fmt0(avg)}</span>
                  </span>
                </span>
                <span className="shrink-0 pt-1 text-xs text-white/30 opacity-0 transition group-hover:opacity-100">לסקירה ←</span>
              </button>
              <div className="relative mt-5 flex h-[72px] items-end gap-[3px]" role="group" aria-label={`${c.name} לפי חודש`}>
                <i className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/20" style={{ bottom: `${(avg / maxV) * 100}%` }} />
                {strip.map((m, mi) => {
                  const val = vals[mi];
                  const lit = m === shown;
                  return (
                    <button key={m} onPointerEnter={() => setHm(m)} onFocus={() => setHm(m)} onClick={() => s.setMonth(m)}
                      aria-label={`${fmtMonthLong(m)} ₪${fmt0(val)}`} className="flex h-full flex-1 items-end">
                      <motion.i className="block w-full rounded-t-[2px]" initial={{ height: 0 }} animate={{ height: `${val > 0 ? Math.max(4, (val / maxV) * 100) : 2}%` }}
                        transition={{ duration: .5, delay: mi * .02 }} style={{ background: lit ? color : 'rgba(239,233,223,.16)' }} />
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 flex gap-[3px] text-[9px] text-white/30">
                {strip.map((m, mi) => <span key={m} className={`flex-1 text-center ${m === shown ? 'font-bold text-white' : ''}`}>{mi % 3 === 0 || m === shown ? MONTH_NAMES[parseInt(m.slice(5), 10)] : ''}</span>)}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
