// From Jiro "Features 02 – Velara": the Monthly Budget bar of 42 pills that light up
// in three purples, the Smart Alert System list, and the mini stat cards with a
// drawn-in sparkline. Fed by the real budget (the 12-month median), the insights
// anomalies and real monthly series.
import { motion } from 'framer-motion';
import { Bell, ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { fmt0 } from '@/lib/format';
import { Delta, SparkPath, V } from './kit';

const PILLS = 42;

export function BudgetPills({ spent, budget, label = 'תקציב חודשי', caption }: { spent: number; budget: number | null; label?: string; caption?: ReactNode }) {
  const ratio = budget ? spent / budget : 0;
  const lit = Math.min(PILLS, Math.round(Math.min(1, ratio) * PILLS));
  const over = ratio > 1;
  const left = budget ? Math.round((1 - ratio) * 100) : null;
  return (
    <div className="flex flex-col justify-center overflow-hidden rounded-[20px] border border-[#242424] bg-[#1b1a1b]/40 p-5 md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <motion.span initial={{ opacity: 0, x: 15 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6, ease: 'easeOut' }}
          className="text-[13px] font-medium uppercase tracking-wider text-mute-1">{label}</motion.span>
        <motion.span initial={{ opacity: 0, x: -15 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: .6, ease: 'easeOut', delay: .1 }}
          className="text-[13px] font-medium tracking-wide text-white/60 tabular">{budget ? `₪${fmt0(budget)}` : 'אין היסטוריה'}</motion.span>
      </div>
      <div className="mb-5 flex h-[36px] gap-[3px] md:gap-[4px]" role="meter" aria-valuemin={0} aria-valuemax={budget || 0} aria-valuenow={Math.round(spent)} aria-label={label}>
        {Array.from({ length: PILLS }).map((_, i) => {
          let color = '#353534';
          if (i < lit) {
            const f = i / PILLS;
            color = over ? (f < .5 ? V.rose : f < .75 ? '#ff8fa3' : '#ffc2cd') : f < .3 ? V.purple : f < .45 ? V.purple2 : V.purple3;
          }
          return (
            <motion.div key={i} initial={{ opacity: 0, x: 20, scaleY: 0.2 }} whileInView={{ opacity: 1, x: 0, scaleY: 1 }} viewport={{ once: true }}
              transition={{ delay: i * 0.025, duration: 0.6, ease: [0.215, 0.61, 0.355, 1.0] }}
              className="relative flex-1 origin-bottom rounded-full transition-colors duration-500" style={{ backgroundColor: color }}>
              <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: [0, 1, 0] }} viewport={{ once: true }} transition={{ delay: i * 0.025, duration: 0.8 }}
                className="absolute inset-0 rounded-full bg-white/40 blur-[4px]" />
            </motion.div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] font-medium text-mute-1 tabular">₪{fmt0(spent)} הוצאו{caption && <> · {caption}</>}</span>
        <span className="text-[12px] font-semibold uppercase tracking-wider" style={{ color: over ? V.rose : V.purple }}>
          {left === null ? '' : over ? `חריגה של ${Math.abs(left)}%` : `${left}% נותרו`}
        </span>
      </div>
    </div>
  );
}

export interface Alert { id: string; label: string; time: string; color: string; strong?: boolean; onClick?: () => void }

export function SmartAlerts({ alerts, title = 'התראות חכמות', sub = 'חיובים חריגים, סוחרים חדשים ומנויים שהתייקרו', empty = 'הכול נראה תקין החודש', max }: { alerts: Alert[]; title?: string; sub?: string; empty?: string; max?: number }) {
  const list = max ? alerts.slice(0, max) : alerts;
  return (
    <div className="flex flex-1 flex-col rounded-[20px] border border-[#1b1a1b] bg-[#0e0e0e] p-5 shadow-inner md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#242424] bg-[#1b1a1b]">
          <Bell size={18} className="text-mute-1" />
          {alerts.length > 0 && <span className="absolute -end-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-violet-glow px-1 text-[10px] font-bold text-white">{alerts.length}</span>}
        </div>
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium text-white">{title}</h3>
          <p className="truncate text-[12px] text-mute-3">{sub}</p>
        </div>
      </div>
      <div className="space-y-2.5">
        {list.map((a, i) => (
          <button key={a.id} onClick={a.onClick}
            className="group/alert flex w-full items-center justify-between gap-3 rounded-[12px] border border-[#232322] bg-[#161717] p-3.5 px-4 text-start transition-all hover:border-[#333233] md:px-5">
            <span className="flex min-w-0 items-center gap-3">
              <span className="h-2 w-2 shrink-0 rounded-full transition-transform group-hover/alert:scale-125" style={{ backgroundColor: a.color, boxShadow: `0 0 10px ${a.color}` }} />
              <span className={`line-clamp-2 text-[14px] font-medium leading-snug transition-colors group-hover/alert:text-white ${i === 0 || a.strong ? 'text-white' : 'text-[#999899]'}`}>{a.label}</span>
            </span>
            <span className="shrink-0 text-[12px] text-mute-3">{a.time}</span>
          </button>
        ))}
        {!list.length && (
          <div className="flex items-center gap-3 rounded-[12px] border border-[#232322] bg-[#161717] p-3.5 px-5 text-[14px] text-[#999899]">
            <span className="h-2 w-2 rounded-full" style={{ background: V.green, boxShadow: `0 0 10px ${V.green}` }} />{empty}
          </div>
        )}
      </div>
    </div>
  );
}

/** Velara "This month / Portfolio Value" mini card. */
export function MiniStat({ label, value, delta, deltaLabel, series, color = V.purple, more, onMore, children }: {
  label: string; value: ReactNode; delta?: number | null; deltaLabel?: string; series?: number[]; color?: string; more?: string; onMore?: () => void; children?: ReactNode;
}) {
  return (
    <div className="group relative flex min-h-[170px] flex-col justify-center overflow-hidden rounded-[28px] border border-line bg-ink-800 p-6 shadow-xl md:p-8">
      {more && (
        <button onClick={onMore} className="absolute end-6 top-5 flex items-center gap-1 text-[12px] font-medium text-mute-2 transition-colors hover:text-white">
          {more} <ChevronLeft size={14} />
        </button>
      )}
      <p className="mb-2 text-[12px] font-medium text-mute-1">{label}</p>
      <div className="text-[34px] font-normal leading-none tracking-tight text-white tabular md:text-[42px]">{value}</div>
      {delta !== undefined && <div className="mt-5 flex"><Delta pct={delta} label={deltaLabel} /></div>}
      {children}
      {series && series.length > 1 && (
        <div className="absolute bottom-7 end-6 opacity-90 transition-opacity group-hover:opacity-100 md:end-8">
          <SparkPath values={series} color={color} width={110} height={45} strokeWidth={3} />
        </div>
      )}
    </div>
  );
}
