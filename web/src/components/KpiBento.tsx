import { motion } from 'framer-motion';
import { Activity, CalendarRange, Crown, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { useStore } from '@/state/store';
import { monthsOf, sum, topMerchant } from '@/lib/data';
import { fmt, ils } from '@/lib/format';
import { AnimatedNumber } from './AnimatedNumber';
import { useIsMobile } from '@/lib/hooks';

/** KPI tiles — the same four figures as the classic dashboard, computed the same way. */
export function KpiBento() {
  const s = useStore();
  const mobile = useIsMobile();
  const total = sum(s.base);
  const allMonths = monthsOf(s.personAll);
  const avgM = allMonths.length ? sum(s.personAll) / allMonths.length : 0;
  const maxTxn = s.base.reduce((m, t) => Math.max(m, t.amount || 0), 0);
  const top = topMerchant(s.base);

  const tiles: { label: string; icon: ReactNode; value: ReactNode; sub: string; edge: string }[] = [
    { label: 'סה״כ הוצאות', icon: <Wallet size={16} />, value: <AnimatedNumber value={total} prefix="₪" />, sub: `${s.base.length} עסקאות`, edge: '#7c5cff' },
    { label: 'ממוצע חודשי', icon: <CalendarRange size={16} />, value: <AnimatedNumber value={avgM} prefix="₪" />, sub: `${allMonths.length} חודשים בהיסטוריה`, edge: '#22d3ee' },
    { label: 'ממוצע לעסקה', icon: <Activity size={16} />, value: <AnimatedNumber value={total / (s.base.length || 1)} prefix="₪" />, sub: `מקסימום: ₪${fmt(maxTxn)}`, edge: '#ffa63e' },
    { label: 'סוחר מוביל', icon: <Crown size={16} />, value: <span className="line-clamp-2 text-lg leading-snug md:text-xl">{top?.[0] || '—'}</span>, sub: top ? ils(top[1]) : ' ', edge: '#ff5c8a' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t, i) => (
        <motion.div key={t.label} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, delay: .05 + i * .07 }}
          tabIndex={0} style={{ ['--edge' as string]: t.edge }}
          className={`glow-edge group rounded-3xl border border-white/[0.06] p-4 md:p-5 ${mobile && i === 0 ? 'is-on' : ''}`}>
          <div className="mb-3 flex items-center gap-2 text-[11px] font-medium text-white/45">
            <span className="grid h-7 w-7 place-items-center rounded-xl" style={{ background: `${t.edge}22`, color: t.edge }}>{t.icon}</span>
            {t.label}
          </div>
          <div className="min-h-[34px] text-[26px] font-bold leading-tight tracking-tight md:text-[30px]">{t.value}</div>
          <div className="mt-1.5 truncate text-[11px] text-white/40">{t.sub}</div>
          <div className="pointer-events-none absolute -bottom-10 -end-10 h-28 w-28 rounded-full opacity-50 blur-[50px] transition-opacity duration-300 group-hover:opacity-100" style={{ background: `${t.edge}26` }} />
        </motion.div>
      ))}
    </div>
  );
}
