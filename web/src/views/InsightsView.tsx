import { motion } from 'framer-motion';
import { CalendarClock, Hourglass, Scale, TrendingUp } from 'lucide-react';
import { SectionHead } from '@/components/SectionHead';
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
    return <div className="grid min-h-[300px] place-items-center text-sm text-white/45">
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

  const sev = (v: number) => (v >= 60 ? { c: '#ff7a6b', l: 'חריג מאוד' } : v >= 30 ? { c: '#f2b25c', l: 'חריג' } : { c: '#67c6bb', l: 'לתשומת לב' });

  return (
    <div className={`space-y-14 transition-opacity ${s.insightsLoading ? 'opacity-60' : ''}`}>
      <section>
        <SectionHead title="שנתיים במבט אחד" note="גררו לקריאה · הקישו על נקודה כדי לפתוח את החודש" />
        <Timeline data={series} selected={s.month} partial={partial} onSelect={s.setMonth} />
        {notes.map((n, i) => (
          <p key={i} className="mt-4 flex items-start gap-3 border-s-2 border-[#f2b25c] ps-4 text-sm leading-relaxed text-white/75">
            <Hourglass size={16} className="mt-0.5 shrink-0 text-[#f2b25c]" /><span>{n}</span>
          </p>
        ))}
        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/10 lg:grid-cols-4">
          {stats.map(st => (
            <div key={st.label} className="bg-ink py-4 pe-4 lg:px-5 lg:first:ps-0">
              <dt className="text-xs text-white/45">{st.label}</dt>
              <dd className={`mt-1 font-display text-[30px] font-bold leading-tight md:text-[36px] ${st.tone}`}>{st.big}</dd>
              <dd className="truncate text-xs text-white/40">{st.sub}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid gap-14 xl:grid-cols-2">
        <section>
          <SectionHead title="מה זז החודש" note="כל קטגוריה מול החציון שלה" />
          {material.length ? (
            <ul>
              {material.map((t, i) => {
                const color = colorOf(t.category_name);
                const p = t.pct ?? 0;
                const w = Math.min(100, Math.abs(p) / 3);   // 300% fills the half
                return (
                  <motion.li key={t.category_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * .04 }}
                    className="grid grid-cols-[minmax(0,1fr)_120px_76px] items-center gap-4 border-b border-white/[0.07] py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 truncate text-[15px]"><i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />{t.category_name}</div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-white/40">
                        <Sparkline values={t.history} color={color} width={64} height={18} />
                        <span className="truncate">חציון ₪{fmt0(t.baseline_median)} · {t.months_of_history} ח׳</span>
                      </div>
                    </div>
                    <div className="relative h-2.5" aria-hidden>
                      <i className="absolute inset-y-[-4px] start-1/2 w-px bg-white/25" />
                      <motion.i className={`absolute inset-y-0 rounded-sm ${p > 0 ? 'end-1/2' : 'start-1/2'}`} style={{ background: p > 0 ? '#ff7a6b' : '#9fd18b' }}
                        initial={{ width: 0 }} animate={{ width: `${w / 2}%` }} transition={{ duration: .6, delay: i * .04 }} />
                    </div>
                    <div className="text-end">
                      <div className="font-display text-[17px] font-bold">₪{fmt0(t.total)}</div>
                      <div className={`text-xs font-semibold ${deltaTone(t.pct)}`}>{pctText(t.pct)}</div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          ) : <Empty>אין שינוי מהותי בקטגוריות החודש</Empty>}
        </section>

        <section>
          <SectionHead title={`חריגות${ins.anomalies.length ? ` · ${ins.anomalies.length}` : ''}`} note="סוחר חדש, חיוב גבוה מהרגיל, מנוי שהתייקר" />
          {ins.anomalies.length ? (
            <ol>
              {ins.anomalies.map((a, i) => {
                const v = sev(a.severity);
                return (
                  <motion.li key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * .03 }}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-b border-white/[0.07] py-3.5">
                    <span className="mt-1.5 h-3 w-3 rounded-sm" style={{ background: v.c }} title={v.l} />
                    <div>
                      <p className="text-[15px] leading-relaxed text-white/90">{a.message}</p>
                      <p className="mt-1 text-xs text-white/40"><span style={{ color: v.c }}>{v.l}</span> · {a.date}{a.category_name ? ` · ${a.category_name}` : ''}</p>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          ) : <Empty>לא נמצאו חריגות בחודש הזה</Empty>}
        </section>
      </div>
    </div>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="py-10 text-center text-sm text-white/40">{children}</div>;

export function Loader() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-white" />
      <span className="text-xs text-white/40">טוען…</span>
    </div>
  );
}
