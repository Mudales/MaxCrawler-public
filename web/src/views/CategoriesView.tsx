import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, categoryHistory } from '@/lib/data';
import { fmt, fmt0, fmtMonth, MONTH_NAMES } from '@/lib/format';

const STRIP = 6;

/** One card per category with its monthly bars; tapping a card filters the overview. */
export function CategoriesView({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const hist = useMemo(() => categoryHistory(s.personAll), [s.personAll]);
  const end = s.month ? s.months.indexOf(s.month) : s.months.length - 1;
  const strip = s.months.slice(Math.max(0, end - STRIP + 1), end + 1);

  const pick = (name: string) => {
    const was = s.catFilter === name;
    s.setCatFilter(was ? '' : name);
    if (!was) { s.setTab('main'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  };

  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-xl font-semibold">קטגוריות</h2>
        <span className="text-xs text-white/40">{cats.length} קטגוריות · לחיצה מסננת את הסקירה</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cats.map((c, i) => {
          const color = colorOf(c.name);
          const h = hist[c.name] || {};
          const vals = strip.map(m => h[m] || 0);
          const maxV = Math.max(...vals, 1);
          return (
            <motion.button key={c.name} onClick={() => pick(c.name)} aria-pressed={s.catFilter === c.name}
              initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.035, .5) }}
              whileTap={{ scale: .98 }} style={{ ['--edge' as string]: color }}
              className={`glow-edge rounded-3xl border border-white/[0.06] p-4 text-start md:p-5 ${s.catFilter === c.name ? 'is-on' : ''}`}>
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: `${color}22`, boxShadow: `inset 0 0 0 1px ${color}33` }}>{c.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="text-xs text-white/40">{c.count} עסקאות</div>
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between gap-2">
                <span className="tabular text-2xl font-bold" style={{ color }}>₪{fmt0(c.total)}</span>
                <DeltaChip vals={vals} strip={strip} allTime={!s.month} />
              </div>
              <div className="mt-4 flex h-[60px] items-end gap-1.5">
                {strip.map((m, mi) => {
                  const v = vals[mi];
                  const cur = mi === strip.length - 1;
                  const pct = v > 0 ? Math.max((v / maxV) * 100, 6) : 0;
                  return (
                    <div key={m} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${fmtMonth(m)} · ${v > 0 ? '₪' + fmt(v) : 'ללא הוצאה'}`}>
                      <div className="flex w-full flex-1 items-end rounded-md bg-white/[0.03]">
                        <motion.div className="w-full rounded-md" initial={{ height: 0 }} animate={{ height: `${pct}%` }} transition={{ duration: .6, delay: mi * .04 }}
                          style={{ background: cur ? color : 'rgba(255,255,255,.14)', boxShadow: cur ? `0 0 16px ${color}88` : undefined }} />
                      </div>
                      <span className={`text-[9px] ${cur ? 'font-semibold text-white/80' : 'text-white/30'}`}>{MONTH_NAMES[parseInt(m.slice(5), 10)]}</span>
                    </div>
                  );
                })}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/** Month-over-month when one month is in view; a monthly average for all time. */
function DeltaChip({ vals, strip, allTime }: { vals: number[]; strip: string[]; allTime: boolean }) {
  const cls = 'rounded-full px-2.5 py-1 text-[11px] font-semibold';
  if (allTime) {
    const n = strip.length || 1;
    return <span className={`${cls} bg-white/5 text-white/55`}>⌀ ₪{fmt0(vals.reduce((a, b) => a + b, 0) / n)}/חודש</span>;
  }
  if (vals.length < 2) return null;
  const cur = vals[vals.length - 1], prev = vals[vals.length - 2];
  if (prev === 0) return cur > 0 ? <span className={`${cls} bg-rose-glow/15 text-rose-glow`}>חדש החודש</span> : null;
  const pct = ((cur - prev) / prev) * 100;
  if (Math.abs(pct) < 1) return <span className={`${cls} bg-white/5 text-white/55`}>≈ ללא שינוי</span>;
  const up = pct > 0;
  return <span title={`${fmtMonth(strip[strip.length - 2])}: ₪${fmt(prev)} → ₪${fmt(cur)}`}
    className={`${cls} ${up ? 'bg-rose-glow/15 text-rose-glow' : 'bg-emerald-300/15 text-emerald-300'}`}>{up ? '↑' : '↓'} {Math.abs(pct).toFixed(0)}%</span>;
}
