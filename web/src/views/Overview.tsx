import { motion } from 'framer-motion';
import { CalendarDays, Flame, MoreHorizontal, Receipt, Store, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, aggregateByMerchant, budgetFor, dailyTotals, exportCSV, monthlyTotals, monthsOf, paceOf, sum, weekBands } from '@/lib/data';
import { fmt, fmt0, fmtMonthLong, MONTH_NAMES, relDay, todayISO } from '@/lib/format';
import { ClearChip } from '@/components/SectionHead';
import { DayCalendar } from '@/components/DayCalendar';
import { Transactions, useVisibleTxns } from '@/components/Transactions';
import { Card, CardHead, LiveDot, Pill, Toggle, V } from '@/jiro/fintech/kit';
import { BalanceCard } from '@/jiro/fintech/BalanceCard';
import { FlowChart, KpiRow, LiveFeed, type FeedItem, type FlowPoint } from '@/jiro/fintech/Tallywise';
import { BudgetPills, SmartAlerts, type Alert } from '@/jiro/fintech/Velara';
import { LiquidBar } from '@/jiro/fintech/Instruments';

const sevColor = (v: number) => (v >= 60 ? V.rose : v >= 30 ? V.amber : V.blue);
const scrollToLedger = () => document.getElementById('txn-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function Overview({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const [hoverCat, setHoverCat] = useState('');
  const [day, setDay] = useState<number | null>(null);
  const v = useVisibleTxns(day);
  const cats = useMemo(() => aggregateByCategory(s.base), [s.base]);
  const pick = (n: string) => { s.setCatFilter(s.catFilter === n ? '' : n); setDay(null); };
  const focus = hoverCat || s.catFilter;
  const focusTx = useMemo(() => (focus ? s.base.filter(t => t.category_name === focus) : s.base), [s.base, focus]);
  const accent = focus ? colorOf(focus) : V.purple;

  const total = sum(s.base);
  const series = useMemo(() => monthlyTotals(s.personAll), [s.personAll]);
  const idx = series.findIndex(d => d.month === s.month);
  const prev = idx > 0 ? series[idx - 1] : null;
  const mom = s.month && prev?.total ? ((total - prev.total) / prev.total) * 100 : null;
  const isCurrent = !!s.month && todayISO().startsWith(s.month);
  const pace = useMemo(() => (s.month ? paceOf(s.personAll, s.month, s.months) : null), [s.personAll, s.month, s.months]);
  const lastDay = pace ? (isCurrent ? Math.min(pace.n, parseInt(todayISO().slice(8), 10)) : pace.n) : 0;
  const typicalEnd = pace?.typical ? pace.typical[pace.n - 1] : null;
  const projected = pace && isCurrent && pace.typical && pace.typical[lastDay - 1] > 0 ? (pace.cur[lastDay - 1] / pace.typical[lastDay - 1]) * pace.typical[pace.n - 1] : null;
  const budget = s.month ? budgetFor(series, s.month) : null;
  const months = monthsOf(s.personAll);

  const note = s.month
    ? <>{prev ? <>לעומת ₪{fmt0(prev.total)} ב{fmtMonthLong(prev.month)}</> : 'החודש הראשון בהיסטוריה'}{projected !== null && <>. בקצב הנוכחי החודש ייסגר סביב <b className="text-white">₪{fmt0(projected)}</b></>}.</>
    : <>על פני {months.length} חודשים · ממוצע ₪{fmt0(months.length ? total / months.length : 0)} לחודש.</>;

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <p className="kicker">{s.person || 'כל בני הבית'}{s.catFilter && ` · ${s.catFilter}`}</p>
        <h1 className="mt-2 text-[26px] font-semibold tracking-tight md:text-[34px]">{s.month ? `${fmtMonthLong(s.month)}` : 'כל הזמן'} <span className="text-white/35">· סקירת הוצאות</span></h1>
      </div>

      {/* ── Velara balance card + "My Assets" ─────────────────────────────── */}
      <div className="grid gap-4 md:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BalanceCard total={total} kicker={s.month ? `סך ההוצאות · ${fmtMonthLong(s.month)}` : 'סך ההוצאות · כל הזמן'}
            deltaPct={mom} deltaLabel={prev ? 'מהחודש הקודם' : ''} note={note}
            series={series} month={s.month} onMonth={m => { s.setMonth(m); setDay(null); }}
            onAdd={() => s.openSheet('add')} onExport={() => { exportCSV(s.base); s.toast(`${s.base.length} עסקאות יוצאו ל-CSV`); }} />
        </div>
        <MyCategories cats={cats} colorOf={colorOf} hover={hoverCat} setHover={setHoverCat} active={s.catFilter} onPick={pick} />
      </div>

      {/* ── Tallywise KPI row ──────────────────────────────────────────────── */}
      <Kpis total={total} prevCount={prev?.count ?? null} prevTotal={prev?.total ?? null} prevMonth={prev?.month ?? null}
        lastDay={lastDay} n={pace?.n ?? 0} typicalEnd={typicalEnd} isCurrent={isCurrent} cur={pace ? pace.cur[lastDay - 1] : total} />

      {/* ── Tallywise chart + live feed ────────────────────────────────────── */}
      <div className="grid gap-4 md:gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Flow series={series} />
        <Feed txns={focusTx} colorOf={colorOf} />
      </div>

      {/* ── Velara budget + smart alerts ───────────────────────────────────── */}
      {s.month && (
        <div className="grid gap-4 md:gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <Card className="flex flex-col gap-6">
            <CardHead pill={<Pill icon={<Wallet />}>תקציב חכם</Pill>} title="התקציב של החודש"
              sub="התקציב הוא חציון ההוצאה של 12 החודשים הקודמים — בלי להגדיר כלום." />
            <BudgetPills spent={total} budget={budget}
              caption={projected !== null && budget ? <>צפי ₪{fmt0(projected)}</> : undefined} />
            <CategoryBudgets colorOf={colorOf} />
          </Card>
          <Card className="flex flex-col gap-6">
            <CardHead pill={<Pill icon={<Flame />}>התראות</Pill>} title="מה כדאי לבדוק"
              sub="חיובים חריגים, סוחרים חדשים ומנויים שהתייקרו — לחיצה מחפשת אותם." />
            <Alerts />
          </Card>
        </div>
      )}

      {/* ── Calendar + merchants ───────────────────────────────────────────── */}
      <div className="grid gap-4 md:gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {s.month ? (
          <Card>
            <CardHead pill={<Pill icon={<CalendarDays />}>יום אחר יום</Pill>} title={focus ? `ימי ${focus}` : 'לוח ההוצאות'}
              sub={day ? undefined : 'הקישו על יום כדי לראות רק אותו ברשימה'}
              action={day ? <ClearChip label={`${day} ב${MONTH_NAMES[parseInt(s.month.slice(5), 10)]}`} onClear={() => setDay(null)} /> : undefined} />
            <DayCalendar month={s.month} values={dailyTotals(focusTx, s.month)} color={accent} selected={day} onSelect={setDay}
              today={isCurrent ? parseInt(todayISO().slice(8), 10) : null} />
          </Card>
        ) : null}
        <Merchants txns={focusTx} accent={accent} title={focus ? `בתי עסק · ${focus}` : 'בתי העסק המובילים'} wide={!s.month} />
      </div>

      <Card className="!px-3 md:!px-7">
        <Transactions v={v} colorOf={colorOf} day={day} onClearDay={() => setDay(null)} />
      </Card>
    </div>
  );
}

/* Velara "My Assets": a colour bar, the name and the share, the amount in black weight. */
function MyCategories({ cats, colorOf, hover, setHover, active, onPick }: {
  cats: ReturnType<typeof aggregateByCategory>; colorOf: (n: string) => string; hover: string; setHover: (n: string) => void; active: string; onPick: (n: string) => void;
}) {
  const [all, setAll] = useState(false);
  const total = cats.reduce((a, c) => a + c.total, 0) || 1;
  const list = all ? cats : cats.slice(0, 6);
  const lit = hover || active;
  return (
    <section aria-labelledby="cat-h" className="flex flex-col gap-6 rounded-[32px] border border-white/5 bg-white/[0.02] p-6 md:p-8">
      <div className="flex items-center justify-between">
        <h2 id="cat-h" className="text-lg font-bold">לאן הלך הכסף</h2>
        {active ? <ClearChip label={active} onClear={() => onPick(active)} /> : <MoreHorizontal size={20} className="text-white/20" />}
      </div>
      <ul className="space-y-1" onPointerLeave={() => setHover('')} data-testid="my-cats">
        {list.map(c => {
          const dim = lit && lit !== c.name;
          return (
            <li key={c.name}>
              <button onClick={() => onPick(c.name)} onPointerEnter={() => setHover(c.name)} aria-pressed={active === c.name} data-cat={c.name}
                className={`group flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-2 text-start transition-all hover:bg-white/[0.03] ${dim ? 'opacity-30' : ''} ${active === c.name ? 'bg-white/[0.05]' : ''}`}>
                <span className="flex min-w-0 items-center gap-4">
                  <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: colorOf(c.name), boxShadow: active === c.name ? `0 0 12px ${colorOf(c.name)}` : undefined }} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium text-white">{c.icon} {c.name}</span>
                    <span className="block text-[11px] font-bold text-white/25">{((c.total / total) * 100).toFixed(1)}% · {c.count} עסקאות</span>
                  </span>
                </span>
                <span className="shrink-0 font-black tabular">₪{fmt0(c.total)}</span>
              </button>
            </li>
          );
        })}
        {!cats.length && <li className="py-8 text-center text-sm text-white/40">אין הוצאות בחודש הזה</li>}
      </ul>
      {cats.length > 6 && (
        <button onClick={() => setAll(a => !a)} className="mt-auto rounded-xl border border-white/5 py-2.5 text-[13px] font-semibold text-white/50 transition hover:bg-white/5 hover:text-white">
          {all ? 'פחות' : `עוד ${cats.length - 6} קטגוריות`}
        </button>
      )}
    </section>
  );
}

function Kpis({ total, prevCount, prevTotal, prevMonth, lastDay, n, typicalEnd, isCurrent, cur }: {
  total: number; prevCount: number | null; prevTotal: number | null; prevMonth: string | null; lastDay: number; n: number; typicalEnd: number | null; isCurrent: boolean; cur: number;
}) {
  const s = useStore();
  const count = s.base.length;
  const perDay = lastDay ? total / lastDay : 0;
  const prevPerDay = prevTotal !== null && prevMonth ? prevTotal / new Date(+prevMonth.slice(0, 4), +prevMonth.slice(5), 0).getDate() : null;
  const biggest = s.base.reduce<typeof s.base[number] | null>((m, t) => (!m || (t.amount || 0) > (m.amount || 0) ? t : m), null);
  const ring = s.month && typicalEnd ? (cur / typicalEnd) * 100 : null;
  return (
    <KpiRow
      ring={ring}
      ringLabel={s.month ? 'מהחודש הטיפוסי' : 'בחרו חודש'}
      ringTag={!s.month ? 'כל הזמן' : isCurrent ? `יום ${lastDay}/${n}` : 'נסגר'}
      ringSub={typicalEnd ? `חודש טיפוסי ≈ ₪${fmt0(typicalEnd)}` : 'אין מספיק היסטוריה'}
      kpis={[
        { label: 'עסקאות', value: count, delta: prevCount ? ((count - prevCount) / prevCount) * 100 : null, icon: Receipt, sub: prevCount !== null ? `${prevCount} בחודש הקודם` : undefined },
        { label: s.month ? 'ממוצע ליום' : 'ממוצע לעסקה', value: s.month ? perDay : total / (count || 1), prefix: '₪', delta: s.month && prevPerDay ? ((perDay - prevPerDay) / prevPerDay) * 100 : null, icon: CalendarDays, sub: s.month ? `על פני ${lastDay} ימים` : undefined },
        { label: 'החיוב הגדול', value: biggest?.amount || 0, prefix: '₪', icon: Flame, sub: biggest?.merchant_name || '' },
      ]}
    />
  );
}

function Flow({ series }: { series: { month: string; total: number }[] }) {
  const s = useStore();
  const [mode, setMode] = useState<'months' | 'weeks'>('months');
  const m = s.month && mode === 'weeks' ? 'weeks' : 'months';
  const { points, initial } = useMemo(() => {
    if (m === 'weeks') {
      const w = weekBands(s.personAll, s.month, s.months);
      const today = todayISO().startsWith(s.month) ? parseInt(todayISO().slice(8), 10) : 99;
      const pts: FlowPoint[] = w.map(b => ({ key: `${b.from}`, label: `${b.from}–${b.to}`, a: b.total, b: b.typical, tip: `ימים ${b.from}–${b.to}`, hint: b.from > today ? 'עוד לא' : b.to >= today && today !== 99 ? 'בעיצומו' : undefined }));
      const cur = w.findIndex(b => b.from <= today && today <= b.to);
      return { points: pts, initial: cur >= 0 ? cur : pts.length - 1 };
    }
    const end = s.month ? series.findIndex(d => d.month === s.month) : series.length - 1;
    const slice = series.slice(Math.max(0, end - 7), end + 1);
    const pts: FlowPoint[] = slice.map(d => {
      const prior = series.filter(x => x.month < d.month && x.total > 0).slice(-6).map(x => x.total).sort((a, b) => a - b);
      const med = prior.length ? (prior.length % 2 ? prior[(prior.length - 1) / 2] : (prior[prior.length / 2 - 1] + prior[prior.length / 2]) / 2) : null;
      return { key: d.month, label: MONTH_NAMES[parseInt(d.month.slice(5), 10)], a: d.total, b: med, tip: fmtMonthLong(d.month), hint: todayISO().startsWith(d.month) ? 'בעיצומו' : undefined };
    });
    return { points: pts, initial: pts.length - 1 };
  }, [m, s.personAll, s.month, s.months, series]);

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold">{m === 'weeks' ? 'שבוע מול שבוע' : 'חודש מול חודש טיפוסי'}</h2>
          <p className="text-[12.5px] text-mute-2">{m === 'weeks' ? 'כל שבוע בחודש מול אותו שבוע בחודש רגיל' : 'כל חודש מול חציון ששת החודשים שלפניו · לחיצה פותחת חודש'}</p>
        </div>
        <Toggle label="תצוגה" value={m} onChange={setMode} options={[{ value: 'months', label: 'חודשים' }, { value: 'weeks', label: 'שבועות', disabled: !s.month }]} />
      </div>
      <FlowChart points={points} initial={initial} aLabel={m === 'weeks' ? 'השבוע' : 'הוצאה'} bLabel="טיפוסי"
        onPick={m === 'months' ? (k => s.setMonth(k)) : undefined} />
    </Card>
  );
}

function Feed({ txns, colorOf }: { txns: ReturnType<typeof useStore>['base']; colorOf: (n: string) => string }) {
  const s = useStore();
  const items: FeedItem[] = useMemo(() => [...txns]
    .sort((a, b) => String(b.purchase_date || b.activity_date).localeCompare(String(a.purchase_date || a.activity_date)))
    .slice(0, 12)
    .map(t => ({
      id: String(t.id),
      icon: t.category_icon || '📦',
      color: colorOf(t.category_name || 'אחר'),
      text: t.merchant_name || '—',
      who: `${t.category_name || 'אחר'} · ${relDay(t.purchase_date || t.activity_date)}${t.account_owner && !s.person ? ` · ${t.account_owner}` : ''}`,
      amount: `₪${fmt(t.amount)}`,
      onClick: () => { s.setQuery(t.merchant_name || ''); scrollToLedger(); },
    })), [txns, colorOf, s]);
  return (
    <Card className="flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-bold">תנועות אחרונות</h2>
        <LiveDot color={V.purple2} label="מתעדכן" />
      </div>
      <div className="mt-4 flex-1">{items.length ? <LiveFeed items={items} /> : <p className="py-10 text-center text-sm text-white/40">אין תנועות</p>}</div>
      <button onClick={() => s.openSheet('sync')} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-violet-glow py-3 text-[13px] font-bold text-white shadow-[0_0_20px_rgba(168,85,247,0.25)] transition hover:brightness-110">
        <Store size={16} /> סנכרון עכשיו מ-MAX
      </button>
    </Card>
  );
}

/* Tallywise "Close" checklist idea: the top categories against their own median. */
function CategoryBudgets({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const ins = s.insights;
  const rows = (ins?.trends || []).filter(t => t.baseline_median > 0).sort((a, b) => b.total - a.total).slice(0, 4);
  if (!rows.length) return null;
  return (
    <ul className="space-y-2.5">
      {rows.map((t, i) => {
        const pct = (t.total / t.baseline_median) * 100;
        const over = pct > 100;
        return (
          <li key={t.category_id}>
            <button onClick={() => s.setCatFilter(t.category_name)} className="block w-full text-start">
              <LiquidBar pct={Math.min(100, pct)} color={over ? V.rose : colorOf(t.category_name)} index={i} height={38}>
                <span className="truncate text-[13px] font-semibold text-white drop-shadow">{t.category_name}</span>
                <span className="shrink-0 text-[12px] font-bold tabular text-white drop-shadow">₪{fmt0(t.total)} / ₪{fmt0(t.baseline_median)}</span>
              </LiquidBar>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Alerts() {
  const s = useStore();
  const ins = s.insights;
  const alerts: Alert[] = (ins?.anomalies || []).map((a, i) => ({
    id: `${i}`, label: a.message, time: relDay(a.date), color: sevColor(a.severity), strong: a.severity >= 60,
    onClick: () => { if (a.merchant) { s.setQuery(a.merchant); scrollToLedger(); } else s.setTab('insights'); },
  }));
  return (
    <>
      <SmartAlerts alerts={alerts} max={4} />
      {alerts.length > 4 && <button onClick={() => s.setTab('insights')} className="text-[13px] font-semibold text-violet-soft hover:text-white">כל {alerts.length} ההתראות ←</button>}
    </>
  );
}

/* Merchants as Veynx liquid bars: the bar fills to the share of the leader. */
function Merchants({ txns, accent, title, wide }: { txns: ReturnType<typeof useStore>['base']; accent: string; title: string; wide?: boolean }) {
  const s = useStore();
  const list = useMemo(() => aggregateByMerchant(txns).slice(0, wide ? 12 : 8), [txns, wide]);
  const max = Math.max(1, ...list.map(m => m.total));
  return (
    <Card className={wide ? 'lg:col-span-2' : ''}>
      <CardHead id="mer-h" pill={<Pill icon={<Store />}>בתי עסק</Pill>} title={title} sub="לחיצה מחפשת את כל ההיסטוריה של בית העסק" />
      <ol className={`grid gap-2 ${wide ? 'md:grid-cols-2 md:gap-x-6' : ''}`}>
        {list.map((m, i) => (
          <motion.li key={m.name} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <button onClick={() => { s.setQuery(m.name); scrollToLedger(); }} className="block w-full text-start">
              <LiquidBar pct={(m.total / max) * 100} color={accent} index={i} height={42}>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="w-4 shrink-0 text-[12px] font-bold text-white/60">{i + 1}</span>
                  <span className="truncate text-[14px] font-semibold text-white drop-shadow">{m.name}</span>
                  <span className="shrink-0 text-[11px] text-white/60">×{m.count}</span>
                </span>
                <span className="shrink-0 text-[14px] font-bold tabular text-white drop-shadow">₪{fmt0(m.total)}</span>
              </LiquidBar>
            </button>
          </motion.li>
        ))}
        {!list.length && <li className="py-10 text-center text-sm text-white/40">אין עסקאות</li>}
      </ol>
    </Card>
  );
}
