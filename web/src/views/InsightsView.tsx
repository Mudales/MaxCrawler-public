import { motion } from 'framer-motion';
import { Activity, Gauge as GaugeIcon, Hourglass, LineChart, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { useStore } from '@/state/store';
import { monthlyTotals } from '@/lib/data';
import { fmt0, fmtMonth, fmtMonthLong, relDay } from '@/lib/format';
import { Card, CardHead, Delta, Pill, SparkPath, useCount, useRun, V } from '@/jiro/fintech/kit';
import { AreaChart, Gauge } from '@/jiro/fintech/Instruments';
import { MiniStat, SmartAlerts, type Alert } from '@/jiro/fintech/Velara';

const sevColor = (v: number) => (v >= 60 ? V.rose : v >= 30 ? V.amber : V.blue);

export function InsightsView({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const ins = s.insights;
  const series = useMemo(() => monthlyTotals(s.personAll), [s.personAll]);
  const partial = useMemo(() => new Set(Object.keys(ins?.overview.completeness.partial || {})), [ins]);

  if (!ins) {
    return <div className="grid min-h-[300px] place-items-center text-sm text-white/45">
      {s.insightsError ? <span className="text-rose-glow">שגיאה: {s.insightsError}</span> : <Loader />}
    </div>;
  }

  const L = ins.overview.latest;
  const material = ins.trends.filter(t => t.material);
  const notes: React.ReactNode[] = [];
  if (L?.is_partial) notes.push(<><b>{fmtMonth(L.month)}</b> עדיין לא הושלם — ממתין ל{L.awaiting.length ? L.awaiting.join(', ') : 'חיובים נוספים'}. המספרים חלקיים וההשוואות אינן אמינות.</>);
  for (const [m, owners] of Object.entries(ins.overview.completeness.partial || {})) {
    if (L && m === L.month) continue;
    notes.push(<><b>{fmtMonth(m)}</b> טרם הושלם (ממתין ל{owners.length ? owners.join(', ') : 'חיובים נוספים'}) ולכן אינו משמש בהשוואות.</>);
  }
  const tail = (m: string | null | undefined, k = 8) => {
    const i = m ? series.findIndex(d => d.month === m) : series.length - 1;
    return series.slice(Math.max(0, i - k + 1), i + 1).map(d => d.total);
  };
  const alerts: Alert[] = ins.anomalies.map((a, i) => ({
    id: `${i}`, label: a.message, time: relDay(a.date), color: sevColor(a.severity), strong: a.severity >= 60,
    onClick: () => { if (a.merchant) { s.setQuery(a.merchant); s.setTab('main'); setTimeout(() => document.getElementById('txn-title')?.scrollIntoView({ behavior: 'smooth' }), 350); } },
  }));

  return (
    <div className={`space-y-4 transition-opacity md:space-y-6 ${s.insightsLoading ? 'opacity-60' : ''}`}>
      <div>
        <Pill icon={<Sparkles />}>תובנות</Pill>
        <h1 className="mt-3 text-[26px] font-semibold tracking-tight md:text-[34px]">{L ? fmtMonthLong(L.month) : 'תובנות'} <span className="text-white/35">· במבט אחד</span></h1>
      </div>

      {notes.map((n, i) => (
        <p key={i} className="flex items-start gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-4 text-sm leading-relaxed text-amber-100/85">
          <Hourglass size={16} className="mt-0.5 shrink-0 text-amber-300" /><span>{n}</span>
        </p>
      ))}

      {L && (
        <div className="grid gap-4 md:gap-6 lg:grid-cols-[1.1fr_1fr_1fr]">
          <Card className="flex flex-col items-center text-center">
            <div className="self-stretch text-start"><Pill icon={<GaugeIcon />}>מד החודש</Pill></div>
            <div className="my-4"><Gauge pct={L.vs_median_pct} size={190} /></div>
            <GaugeValue pct={L.vs_median_pct} />
            <p className="mt-1 text-[13px] text-mute-1">{L.median_12m !== null ? <>מול חציון 12 חודשים · ₪{fmt0(L.median_12m)}</> : 'אין עדיין חציון'}</p>
          </Card>
          <MiniStat label={`${fmtMonthLong(L.month)}${L.is_partial ? ' · חלקי' : ''}`} value={<CountTo value={L.total} />}
            delta={L.mom_pct} deltaLabel={L.prev_month ? `מ${fmtMonth(L.prev_month)}` : ''} series={tail(L.month)}>
            <p className="mt-3 text-[12px] text-mute-2">{L.count} עסקאות{L.prev_total !== null ? ` · ₪${fmt0(L.prev_total)} בחודש הקודם` : ''}</p>
          </MiniStat>
          <MiniStat label="מול אותו חודש אשתקד" value={L.year_ago_total !== null ? <CountTo value={L.year_ago_total} /> : '—'}
            delta={L.yoy_pct} deltaLabel={L.year_ago_month ? `מ${fmtMonth(L.year_ago_month)}` : ''} series={tail(L.year_ago_month)} color={V.purple2}
            more="לחודש" onMore={L.year_ago_month ? () => s.setMonth(L.year_ago_month!) : undefined}>
            <p className="mt-3 text-[12px] text-mute-2">{L.year_ago_month ? fmtMonthLong(L.year_ago_month) : 'אין חודש מקביל'}</p>
          </MiniStat>
        </div>
      )}

      <Card>
        <CardHead pill={<Pill icon={<LineChart />}>ציר זמן</Pill>} title="ההוצאה לאורך זמן"
          sub="הצביעו על הגרף כדי לקרוא חודש · לחיצה פותחת אותו · נקודה חלולה = חודש שעדיין לא הושלם" />
        <AreaChart data={series} selected={s.month} partial={partial} onPick={s.setMonth} />
      </Card>

      <div className="grid gap-4 md:gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHead pill={<Pill icon={<Activity />}>מגמות</Pill>} title="מה זז החודש" sub="כל קטגוריה מול החציון שלה" />
          {material.length ? (
            <ul className="space-y-2.5">
              {material.map((t, i) => {
                const color = colorOf(t.category_name);
                return (
                  <motion.li key={t.category_id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .05, ease: [0.25, 1, 0.5, 1] }}>
                    <button onClick={() => { s.setCatFilter(t.category_name); s.setTab('main'); }}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 rounded-[14px] border border-[#232322] bg-[#161717] px-4 py-3 text-start transition-colors hover:border-[#333233]">
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 truncate text-[14.5px] font-medium"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />{t.category_name}</span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-mute-2">₪{fmt0(t.total)} · חציון ₪{fmt0(t.baseline_median)} · {t.months_of_history} ח׳</span>
                      </span>
                      <SparkPath values={t.history} color={color} width={72} height={28} strokeWidth={2} />
                      <Delta pct={t.pct} />
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          ) : <Empty>אין שינוי מהותי בקטגוריות החודש</Empty>}
        </Card>
        <Card className="flex flex-col">
          <CardHead pill={<Pill icon={<Sparkles />}>חריגות</Pill>} title={`חריגות${ins.anomalies.length ? ` · ${ins.anomalies.length}` : ''}`} sub="סוחר חדש, חיוב גבוה מהרגיל, מנוי שהתייקר" />
          <SmartAlerts alerts={alerts} empty="לא נמצאו חריגות בחודש הזה" />
        </Card>
      </div>
    </div>
  );
}

function CountTo({ value }: { value: number }) {
  const [ref, run] = useRun<HTMLSpanElement>();
  const v = useCount(value, run);
  return <span ref={ref}>₪{Math.round(v).toLocaleString('he-IL')}</span>;
}

function GaugeValue({ pct }: { pct: number | null }) {
  const [ref, run] = useRun<HTMLParagraphElement>();
  const v = useCount(pct ?? 0, run);
  if (pct === null) return <p className="text-[34px] font-bold text-mute-1">—</p>;
  return (
    <p ref={ref} className="text-[40px] font-bold leading-none tracking-tight tabular" style={{ color: pct > 0 ? V.rose : V.green }}>
      {pct > 0 ? '+' : '−'}{Math.abs(v).toFixed(0)}%
    </p>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="py-10 text-center text-sm text-white/40">{children}</div>;

export function Loader() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-violet-glow" />
      <span className="text-xs text-white/40">טוען…</span>
    </div>
  );
}
