import { motion } from 'framer-motion';
import { Download, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { GlowColor } from '@/jiro/GlowColor';
import { useStore } from '@/state/store';
import { exportCSV, monthlyTotals, sum } from '@/lib/data';
import { deltaTone, fmtMonthLong, pctText } from '@/lib/format';
import { AnimatedNumber } from './AnimatedNumber';
import { MonthBars } from './MonthBars';

/** The headline panel — Jiro Velara's balance card, driven by the real ledger. */
export function HeroPanel({ visible }: { visible: () => import('@/api/types').Txn[] }) {
  const s = useStore();
  const total = sum(s.base);
  const series = useMemo(() => monthlyTotals(s.personAll).slice(-12), [s.personAll]);

  const idx = series.findIndex(d => d.month === s.month);
  const prev = idx > 0 ? series[idx - 1] : null;
  const mom = s.month && prev && prev.total ? ((total - prev.total) / prev.total) * 100 : null;

  return (
    <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5 }}
      className="relative overflow-hidden rounded-[32px] border border-white/10 bg-gradient-to-br from-white/[0.09] to-white/[0.015] p-5 shadow-2xl md:p-8">
      <div className="pointer-events-none absolute -end-24 -top-32 h-[340px] w-[420px] rounded-full bg-violet-glow/20 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-24 -start-16 h-[220px] w-[300px] rounded-full bg-cyan-glow/10 blur-[90px]" />

      <div className="relative grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-end">
        <div>
          <h2 className="section-title mb-3">{s.month ? `הוצאות · ${fmtMonthLong(s.month)}` : 'הוצאות · כל הזמן'}{s.person && ` · ${s.person}`}</h2>
          <div className="flex flex-wrap items-baseline gap-3">
            <AnimatedNumber value={total} prefix="₪" className="text-[44px] font-bold leading-none tracking-tight md:text-6xl" />
            {mom !== null && (
              <motion.span initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${mom > 0 ? 'border-rose-glow/30 bg-rose-glow/10' : 'border-emerald-300/30 bg-emerald-300/10'} ${deltaTone(mom)}`}
                title={prev ? `מול ${fmtMonthLong(prev.month)}` : undefined}>
                {pctText(mom)} מהחודש הקודם
              </motion.span>
            )}
          </div>
          <p className="mt-3 text-sm text-white/45">{s.base.length.toLocaleString('he-IL')} עסקאות{s.catFilter && <> · מסונן: <b className="text-white/70">{s.catFilter}</b></>}</p>
          <div className="mt-6 hidden flex-wrap gap-3 md:flex">
            <GlowColor onClick={() => s.openSheet('add')} className="!py-2.5 !px-5 !text-sm">
              <span className="flex items-center gap-2 font-sans"><Plus size={16} /> הוספת הוצאה</span>
            </GlowColor>
            <GlowColor glowColor="#06B6D4" onClick={() => exportCSV(visible())} className="!py-2.5 !px-5 !text-sm">
              <span className="flex items-center gap-2 font-sans"><Download size={16} /> ייצוא CSV</span>
            </GlowColor>
          </div>
        </div>
        <MonthBars data={series} selected={s.month} onSelect={s.setMonth} />
      </div>
    </motion.section>
  );
}
