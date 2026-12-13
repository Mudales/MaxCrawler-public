import { motion } from 'framer-motion';
import { ChevronLeft, PieChart } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, categoryHistory } from '@/lib/data';
import { fmt0, fmtMonthLong, MONTH_NAMES } from '@/lib/format';
import { Delta, Pill, SparkPath, useCount, useRun } from '@/jiro/fintech/kit';
import { CountPct, GlowBars, LiquidBar } from '@/jiro/fintech/Instruments';

const SPAN = 12;

/**
 * One Velara mini card per category: the amount counting up, its delta chip and a
 * drawn-in sparkline, a Veynx liquid bar for its share of the month, and Strova
 * glow bars for the year — tap a bar to open that month. Tap the card to filter
 * the overview by it.
 */
export function CategoriesView({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const hist = useMemo(() => categoryHistory(s.personAll), [s.personAll]);
  const end = s.month ? s.months.indexOf(s.month) : s.months.length - 1;
  const strip = s.months.slice(Math.max(0, end - SPAN + 1), end + 1);
  const total = cats.reduce((a, c) => a + c.total, 0) || 1;

  const pick = (name: string) => {
    s.setCatFilter(name);
    s.setTab('main');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Pill icon={<PieChart />}>{cats.length} קטגוריות</Pill>
          <h1 className="mt-3 text-[26px] font-semibold tracking-tight md:text-[34px]">קטגוריות <span className="text-white/35">· {s.month ? fmtMonthLong(s.month) : 'כל הזמן'}</span></h1>
          <p className="mt-1 text-[13px] text-mute-2">שנה אחורה לכל קטגוריה · לחיצה על עמודה פותחת את החודש · לחיצה על הכרטיס מסננת את הסקירה</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cats.map((c, i) => (
          <CatCard key={c.name} i={i} name={c.name} icon={c.icon} count={c.count} value={c.total} share={(c.total / total) * 100}
            color={colorOf(c.name)} strip={strip} hist={hist[c.name] || {}} month={s.month} onPick={() => pick(c.name)} onMonth={s.setMonth} />
        ))}
      </div>
    </div>
  );
}

function CatCard({ i, name, icon, count, value, share, color, strip, hist, month, onPick, onMonth }: {
  i: number; name: string; icon: string; count: number; value: number; share: number; color: string;
  strip: string[]; hist: Record<string, number>; month: string; onPick: () => void; onMonth: (m: string) => void;
}) {
  const [ref, run] = useRun<HTMLDivElement>();
  const v = useCount(value, run);
  const [hm, setHm] = useState<number | null>(null);
  const vals = strip.map(m => hist[m] || 0);
  const sel = month ? strip.indexOf(month) : strip.length - 1;
  const prevV = sel > 0 ? vals[sel - 1] : 0;
  const pct = month && prevV ? ((value - prevV) / prevV) * 100 : null;
  const avg = vals.reduce((a, b) => a + b, 0) / (vals.filter(Boolean).length || 1);
  const shownI = hm ?? sel;

  return (
    <motion.div ref={ref} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .6, delay: Math.min(i * 0.05, .5), ease: [0.21, 0.45, 0.32, 0.9] }}
      className="group relative overflow-hidden rounded-[28px] border border-line bg-ink-800 p-6 shadow-xl transition-colors hover:border-[#333233]">
      <div aria-hidden className="absolute -bottom-20 -end-20 h-56 w-56 rounded-full opacity-0 blur-[100px] transition-opacity duration-700 group-hover:opacity-25" style={{ background: color }} />
      <button onClick={onPick} className="relative block w-full text-start" data-cat-card={name}>
        <div className="flex items-start justify-between gap-3">
          <span className="pill !text-white/80"><i className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />{icon} {name}</span>
          <span className="flex items-center gap-1 pt-1.5 text-[12px] font-medium text-mute-2 transition-colors group-hover:text-white">לסקירה <ChevronLeft size={14} /></span>
        </div>
        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-mute-1">{month ? 'החודש' : 'סה״כ'} · {count} עסקאות</p>
            <p className="mt-1 text-[38px] font-normal leading-none tracking-tight tabular">₪{Math.round(v).toLocaleString('he-IL')}</p>
          </div>
          <SparkPath values={vals} color={color} width={96} height={40} strokeWidth={3} />
        </div>
        <div className="mt-4"><Delta pct={pct} label={pct !== null ? 'מהחודש הקודם' : ''} /></div>
        <div className="mt-5">
          <LiquidBar pct={share} color={color} height={30} index={i % 6}>
            <span className="text-[11px] font-semibold text-white drop-shadow">נתח מההוצאה</span>
            <span className="text-[12px] font-bold tabular text-white drop-shadow"><CountPct value={share} run={run} /></span>
          </LiquidBar>
        </div>
      </button>
      <div className="relative mt-6" onPointerLeave={() => setHm(null)}>
        <div className="mb-2 flex justify-between text-[11px] text-mute-2">
          <span>{strip[shownI] ? fmtMonthLong(strip[shownI]) : ''}</span>
          <span className="tabular text-white/70">₪{fmt0(vals[shownI])} <span className="text-mute-2">· ממוצע ₪{fmt0(avg)}</span></span>
        </div>
        <div>
          <GlowBars onHover={setHm} values={vals} labels={strip.map((m, k) => (k % 3 === (strip.length - 1) % 3 ? MONTH_NAMES[parseInt(m.slice(5), 10)] : ''))}
            selected={sel} onPick={k => onMonth(strip[k])} color={color} height={84} />
        </div>
      </div>
    </motion.div>
  );
}
