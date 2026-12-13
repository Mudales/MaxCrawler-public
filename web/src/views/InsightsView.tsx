import { motion } from 'framer-motion';
import { AlertTriangle, CalendarClock, Hourglass, Scale, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import { useStore } from '@/state/store';
import { monthlyTotals } from '@/lib/data';
import { deltaTone, fmt0, fmtMonth, pctText } from '@/lib/format';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { Sparkline } from '@/components/Sparkline';
import { Timeline } from '@/components/Timeline';

export function InsightsView({ colorOf }: { colorOf: (n: string) => string }) {
  const s = useStore();
  const ins = s.insights;
  const series = useMemo(() => monthlyTotals(s.personAll).slice(-24), [s.personAll]);
  const partial = useMemo(() => new Set(Object.keys(ins?.overview.completeness.partial || {})), [ins]);

  if (!ins) {
    return <div className="glass grid min-h-[300px] place-items-center text-sm text-white/45">
      {s.insightsError ? <span className="text-rose-glow">שגיאה: {s.insightsError}</span> : <Loader />}
    </div>;
  }

  const L = ins.overview.latest;
  const material = ins.trends.filter(t => t.material);
  const notes: React.ReactNode[] = [];
  if (L?.is_partial) {
    notes.push(<><b>{fmtMonth(L.month)}</b> עדיין לא הושלם — ממתין ל{L.awaiting.length ? L.awaiting.join(', ') : 'חיובים נוספים'}. המספרים חלקיים וההשוואות אינן אמינות.</>);
  }
  for (const [m, owners] of Object.entries(ins.overview.completeness.partial || {})) {
    if (L && m === L.month) continue;
    notes.push(<><b>{fmtMonth(m)}</b> טרם הושלם (ממתין ל{owners.length ? owners.join(', ') : 'חיובים נוספים'}) ולכן אינו משמש בהשוואות.</>);
  }

  const stats = L ? [
    { label: `${fmtMonth(L.month)}${L.is_partial ? ' (חלקי)' : ''}`, icon: CalendarClock, big: <AnimatedNumber value={L.total} prefix="₪" />, sub: `${L.count} עסקאות`, tone: '' },
    { label: 'מול החודש הקודם', icon: TrendingUp, big: pctText(L.mom_pct), sub: L.prev_total !== null ? `${fmtMonth(L.prev_month)} · ₪${fmt0(L.prev_total)}` : 'אין נתון', tone: deltaTone(L.mom_pct) },
    { label: 'מול אותו חודש אשתקד', icon: CalendarClock, big: L.yoy_pct !== null ? pctText(L.yoy_pct) : '—', sub: L.year_ago_total !== null ? `${fmtMonth(L.year_ago_month)} · ₪${fmt0(L.year_ago_total)}` : 'אין חודש מקביל', tone: deltaTone(L.yoy_pct) },
    { label: 'מול חציון 12 חודשים', icon: Scale, big: L.vs_median_pct !== null ? pctText(L.vs_median_pct) : '—', sub: L.median_12m !== null ? `חציון ₪${fmt0(L.median_12m)}` : '', tone: deltaTone(L.vs_median_pct) },
  ] : [];

  const sevColor = (v: number) => (v >= 60 ? '#ff5c8a' : v >= 30 ? '#ffa63e' : '#22d3ee');

  return (
    <div className={`space-y-4 transition-opacity md:space-y-5 ${s.insightsLoading ? 'opacity-60' : ''}`}>
      <section className="glass overflow-hidden p-4 md:p-6">
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">ציר הזמן</h2>
          <span className="text-xs text-white/40">גררו לקריאה · הקישו לבחירת חודש</span>
        </div>
        <Timeline data={series} selected={s.month} partial={partial} onSelect={s.setMonth} />
      </section>

      {notes.map((n, i) => (
        <div key={i} className="flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-100/90">
          <Hourglass size={18} className="mt-0.5 shrink-0 text-amber-300" /><span>{n}</span>
        </div>
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((st, i) => (
          <motion.div key={st.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .06 }} className="glass p-4 md:p-5">
            <div className="mb-2 flex items-center gap-2 text-[11px] text-white/45"><st.icon size={14} />{st.label}</div>
            <div className={`tabular text-[26px] font-bold md:text-3xl ${st.tone}`}>{st.big}</div>
            <div className="mt-1 truncate text-[11px] text-white/40">{st.sub}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-4 md:gap-5 xl:grid-cols-2">
        <section className="glass p-4 md:p-6">
          <h2 className="mb-1 text-lg font-semibold">מגמות בקטגוריות</h2>
          <p className="mb-4 text-xs text-white/40">כל קטגוריה מול החציון שלה</p>
          {material.length ? (
            <ul className="space-y-2">
              {material.map((t, i) => {
                const color = colorOf(t.category_name);
                return (
                  <motion.li key={t.category_id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .04 }}
                    className="grid grid-cols-[1fr_auto_auto] items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{t.category_name}</div>
                      <div className="truncate text-[11px] text-white/40">חציון ₪{fmt0(t.baseline_median)} · {t.months_of_history} חודשי היסטוריה</div>
                    </div>
                    <Sparkline values={t.history} color={color} width={76} />
                    <div className="w-[76px] text-end">
                      <div className="tabular text-sm font-semibold">₪{fmt0(t.total)}</div>
                      <div className={`tabular text-xs font-bold ${deltaTone(t.pct)}`}>{pctText(t.pct)}</div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          ) : <Empty>אין שינוי מהותי בקטגוריות החודש</Empty>}
        </section>

        <section className="glass p-4 md:p-6">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold">
            חריגות {ins.anomalies.length > 0 && <span className="rounded-full bg-rose-glow/90 px-2 text-xs leading-5">{ins.anomalies.length}</span>}
          </h2>
          <p className="mb-4 text-xs text-white/40">סוחר חדש, חיוב גבוה מהרגיל, מנוי שהתייקר</p>
          {ins.anomalies.length ? (
            <ul className="space-y-2">
              {ins.anomalies.map((a, i) => {
                const c = sevColor(a.severity);
                return (
                  <motion.li key={i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .04 }}
                    className="relative overflow-hidden rounded-2xl border bg-white/[0.02] px-4 py-3" style={{ borderColor: `${c}33` }}>
                    <div className="absolute inset-y-0 start-0 w-1" style={{ background: c, boxShadow: `0 0 16px ${c}` }} />
                    <div className="flex items-start gap-3">
                      <AlertTriangle size={16} className="mt-0.5 shrink-0" style={{ color: c }} />
                      <div className="min-w-0">
                        <div className="text-sm leading-relaxed">{a.message}</div>
                        <div className="mt-1 text-[11px] text-white/40">{a.date}{a.category_name ? ` · ${a.category_name}` : ''}</div>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          ) : <Empty>לא נמצאו חריגות בחודש הזה</Empty>}
        </section>
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="rounded-2xl bg-white/[0.02] py-10 text-center text-sm text-white/40">{children}</div>;

export function Loader() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-violet-glow" />
      <span className="text-xs text-white/40">טוען…</span>
    </div>
  );
}
