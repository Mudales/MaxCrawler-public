import { AnimatePresence, motion } from 'framer-motion';
import { Download, Plus } from 'lucide-react';
import { ClearChip, SectionHead } from '@/components/SectionHead';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, aggregateByMerchant, categoryHistory, dailyTotals, exportCSV, monthlyTotals, monthsOf, paceOf, sum, topMerchant } from '@/lib/data';
import { fmt, fmt0, fmtMonth, fmtMonthLong, MONTH_NAMES, todayISO } from '@/lib/format';
import { KnockoutNumber } from '@/components/KnockoutNumber';
import { PaceChart } from '@/components/PaceChart';
import { DayCalendar } from '@/components/DayCalendar';
import { CategoryRibbon } from '@/components/CategoryRibbon';
import { MonthBars } from '@/components/MonthBars';
import { Transactions, useVisibleTxns } from '@/components/Transactions';

export function Overview({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const [hoverCat, setHoverCat] = useState('');
  const [day, setDay] = useState<number | null>(null);
  const v = useVisibleTxns(day);
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const pick = (n: string) => { s.setCatFilter(s.catFilter === n ? '' : n); setDay(null); };

  // The focus category — hovered, else filtered — tints the calendar and the merchants.
  const focus = hoverCat || s.catFilter;
  const focusTx = useMemo(() => (focus ? s.base.filter(t => t.category_name === focus) : s.base), [s.base, focus]);
  const accent = focus ? colorOf(focus) : '#9277ff';

  return (
    <div className="space-y-12 md:space-y-16">
      <Hero day={day} />
      <section aria-labelledby="cat-h">
        <SectionHead id="cat-h" title="לאן הלך הכסף" note={s.catFilter ? <ClearChip label={s.catFilter} onClear={() => pick(s.catFilter)} /> : 'רחפו על קטגוריה כדי לראות אותה בכל הדף · לחיצה מסננת'} />
        <CategoryRibbon cats={cats} colorOf={colorOf} hover={hoverCat} setHover={setHoverCat} active={s.catFilter} onPick={pick} />
        <CategoryRows cats={cats} colorOf={colorOf} hover={hoverCat} setHover={setHoverCat} active={s.catFilter} onPick={pick} />
      </section>

      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
        {s.month ? (
          <section aria-labelledby="cal-h">
            <SectionHead id="cal-h" title={focus ? `ימי ${focus}` : 'יום אחר יום'}
              note={day ? <ClearChip label={`${day} ב${MONTH_NAMES[parseInt(s.month.slice(5), 10)]}`} onClear={() => setDay(null)} /> : 'הקישו על יום כדי לראות את העסקאות שלו'} />
            <DayCalendar month={s.month} values={dailyTotals(focusTx, s.month)} color={accent} selected={day} onSelect={setDay}
              today={todayISO().startsWith(s.month) ? parseInt(todayISO().slice(8), 10) : null} />
          </section>
        ) : (
          <section aria-labelledby="mb-h">
            <SectionHead id="mb-h" title="חודש אחר חודש" note="הקישו על חודש כדי לפתוח אותו" />
            <MonthBars data={monthlyTotals(focusTx).slice(-18)} selected="" onSelect={s.setMonth} color={accent} />
          </section>
        )}
        <Merchants txns={focusTx} accent={accent} title={focus ? `בתי עסק · ${focus}` : 'בתי העסק המובילים'} />
      </div>

      <Transactions v={v} colorOf={colorOf} day={day} onClearDay={() => setDay(null)} />
    </div>
  );
}

function Hero({ day }: { day: number | null }) {
  const s = useStore();
  const total = sum(s.base);
  const series = useMemo(() => monthlyTotals(s.personAll), [s.personAll]);
  const idx = series.findIndex(d => d.month === s.month);
  const prev = idx > 0 ? series[idx - 1] : null;
  const mom = s.month && prev?.total ? ((total - prev.total) / prev.total) * 100 : null;

  const pace = useMemo(() => (s.month ? paceOf(s.personAll, s.month, s.months) : null), [s.personAll, s.month, s.months]);
  const isCurrent = !!s.month && todayISO().startsWith(s.month);
  const lastDay = pace ? (isCurrent ? Math.min(pace.n, parseInt(todayISO().slice(8), 10)) : pace.n) : 0;
  const projected = pace && isCurrent && pace.typical && pace.typical[lastDay - 1] > 0
    ? (pace.cur[lastDay - 1] / pace.typical[lastDay - 1]) * pace.typical[pace.n - 1] : null;

  const months = monthsOf(s.personAll);
  const avgM = months.length ? sum(s.personAll) / months.length : 0;
  const biggest = s.base.reduce<typeof s.base[number] | null>((m, t) => (!m || (t.amount || 0) > (m.amount || 0) ? t : m), null);
  const top = topMerchant(s.base);

  const facts = [
    { k: 'ממוצע לחודש', v: `₪${fmt0(avgM)}`, sub: `${months.length} חודשים` },
    { k: 'ממוצע לעסקה', v: `₪${fmt0(total / (s.base.length || 1))}`, sub: `${s.base.length} עסקאות` },
    { k: 'החיוב הגדול', v: biggest ? `₪${fmt0(biggest.amount)}` : '—', sub: biggest?.merchant_name || '' },
    { k: 'בית העסק המוביל', v: top?.[0] || '—', sub: top ? `₪${fmt0(top[1])}` : '', text: true },
  ];

  return (
    <section className="grid gap-10 pt-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pt-6">
      <div className="flex flex-col">
        <p className="kicker">{s.month ? fmtMonthLong(s.month) : 'כל הזמן'} · {s.person || 'כל בני הבית'}{s.catFilter && ` · ${s.catFilter}`}</p>
        <KnockoutNumber value={total} className="h-display -ms-1 mt-2 text-[clamp(64px,13vw,148px)] leading-[0.95]" />
        <p className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-white/70 md:text-lg">
          {mom !== null && prev ? (
            <><b className={mom > 0 ? 'text-rose-glow' : 'text-moss'}>{mom > 0 ? `${Math.abs(mom).toFixed(0)}% יותר` : `${Math.abs(mom).toFixed(0)}% פחות`}</b> מאשר ב{fmtMonthLong(prev.month)}</>
          ) : s.month ? 'החודש הראשון בהיסטוריה' : `על פני ${months.length} חודשים`}
          {projected !== null && <>. בקצב הזה החודש ייסגר סביב <b className="text-white">₪{fmt0(projected)}</b></>}
          {day !== null && <>. מוצג יום {day} בלבד ברשימה למטה</>}
        </p>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
          <button onClick={() => s.openSheet('add')} className="btn-text"><Plus size={16} /> הוספת הוצאה</button>
          <button onClick={() => exportCSV(s.base)} className="btn-text"><Download size={16} /> ייצוא CSV</button>
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 pt-px sm:grid-cols-4 lg:mt-10">
          {facts.map(f => (
            <div key={f.k} className="bg-ink px-0 py-3 pe-3 sm:px-3 sm:first:ps-0">
              <dt className="text-xs text-white/45">{f.k}</dt>
              <dd className={`mt-1 truncate font-display font-bold ${f.text ? 'text-lg' : 'text-[22px]'}`}>{f.v}</dd>
              <dd className="truncate text-xs text-white/40">{f.sub}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0 self-center">
        {pace ? (
          <>
            <h2 className="mb-3 text-sm font-semibold text-white/70">קצב ההוצאה {isCurrent ? 'החודש' : `ב${fmtMonthLong(s.month)}`}</h2>
            <PaceChart cur={pace.cur} typical={pace.typical} lo={pace.lo} hi={pace.hi} lastDay={lastDay} />
          </>
        ) : (
          <>
            <h2 className="mb-3 text-sm font-semibold text-white/70">כל החודשים</h2>
            <MonthBars data={series.slice(-18)} selected="" onSelect={s.setMonth} />
          </>
        )}
      </div>
    </section>
  );
}

function CategoryRows({ cats, colorOf, hover, setHover, active, onPick }: {
  cats: ReturnType<typeof aggregateByCategory>; colorOf: (n: string) => string; hover: string; setHover: (n: string) => void; active: string; onPick: (n: string) => void;
}) {
  const s = useStore();
  const hist = useMemo(() => categoryHistory(s.personAll), [s.personAll]);
  const end = s.month ? s.months.indexOf(s.month) : s.months.length - 1;
  const strip = s.months.slice(Math.max(0, end - 5), end + 1);
  const total = cats.reduce((a, c) => a + c.total, 0) || 1;
  const lit = hover || active;
  return (
    <ul className="mt-6 grid gap-x-12 md:grid-cols-2" onPointerLeave={() => setHover('')}>
      {cats.map(c => {
        const color = colorOf(c.name);
        const vals = strip.map(m => hist[c.name]?.[m] || 0);
        const mx = Math.max(1, ...vals);
        const dim = lit && lit !== c.name;
        return (
          <li key={c.name}>
            <button onClick={() => onPick(c.name)} onPointerEnter={() => setHover(c.name)} aria-pressed={active === c.name}
              className={`grid min-h-[52px] w-full grid-cols-[14px_minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-white/[0.07] py-2 text-start transition-opacity ${dim ? 'opacity-35' : ''}`}>
              <i className="h-3.5 w-3.5 rounded-sm" style={{ background: color }} />
              <span className="truncate text-[15px]"><span className="me-1.5">{c.icon}</span>{c.name}<span className="ms-2 text-xs text-white/35">{c.count}</span></span>
              <span className="flex h-6 items-end gap-[3px]" aria-hidden title={strip.map((m, i) => `${fmtMonth(m)}: ₪${fmt0(vals[i])}`).join('\n')}>
                {vals.map((v, i) => <i key={i} className="w-[5px] rounded-[1px]" style={{ height: `${Math.max(v > 0 ? 12 : 4, (v / mx) * 100)}%`, background: i === vals.length - 1 ? color : 'rgba(239,233,223,.18)' }} />)}
              </span>
              <span className="w-[92px] text-end">
                <span className="block font-display text-[17px] font-bold leading-tight">₪{fmt(Math.round(c.total))}</span>
                <span className="block text-[11px] text-white/40">{((c.total / total) * 100).toFixed(1)}%</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Merchants({ txns, accent, title }: { txns: ReturnType<typeof useStore>['base']; accent: string; title: string }) {
  const s = useStore();
  const list = useMemo(() => aggregateByMerchant(txns).slice(0, 9), [txns]);
  const max = Math.max(1, ...list.map(m => m.total));
  return (
    <section aria-labelledby="mer-h">
      <SectionHead id="mer-h" title={title} note="לחיצה מחפשת את כל ההיסטוריה של בית העסק" />
      <ol className="space-y-1">
        <AnimatePresence initial={false}>
          {list.map((m, i) => (
            <motion.li key={m.name} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
              <button onClick={() => { s.setQuery(m.name); document.getElementById('txn-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                className="group relative grid min-h-[46px] w-full grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-md px-2 text-start">
                <motion.i className="absolute inset-y-1 start-0 rounded-md" style={{ background: accent, opacity: .16 }}
                  initial={false} animate={{ width: `${(m.total / max) * 100}%` }} transition={{ duration: .5, ease: [0.25, 1, 0.5, 1] }} />
                <span className="relative font-display text-sm text-white/40">{i + 1}</span>
                <span className="relative truncate text-[15px] group-hover:underline group-hover:decoration-white/30 group-hover:underline-offset-4">{m.name}<span className="ms-2 text-xs text-white/35">×{m.count}</span></span>
                <span className="relative font-display text-[16px] font-bold">₪{fmt0(m.total)}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {!list.length && <li className="py-10 text-center text-sm text-white/40">אין עסקאות</li>}
      </ol>
    </section>
  );
}
