import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { fmt0 } from '@/lib/format';
import { useWidth } from '@/lib/hooks';

/**
 * Running total for the month against a typical month (median of earlier months,
 * with their range as a band). Days run right to left. Scrub to read any day.
 */
export function PaceChart({ cur, typical, lo, hi, lastDay, accent = '#9277ff' }: {
  cur: number[]; typical: number[] | null; lo: number[] | null; hi: number[] | null; lastDay: number; accent?: string;
}) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = cur.length, H = 220, T = 18, B = 26;
  const max = Math.max(1, ...cur.slice(0, lastDay), ...(hi || []));
  const x = (i: number) => w - 4 - (i / Math.max(1, n - 1)) * (w - 8);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (vals: number[], upto = vals.length) => vals.slice(0, upto).map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const band = useMemo(() => (lo && hi ? `${path(hi)}${lo.map((_, i) => `L${x(n - 1 - i).toFixed(1)},${y(lo[n - 1 - i]).toFixed(1)}`).join('')}Z` : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lo, hi, w, max]);

  const idxAt = (cx: number, r: DOMRect) => Math.min(n - 1, Math.max(0, Math.round(((r.right - 4 - cx) / (r.width - 8)) * (n - 1))));
  const f = hover ?? lastDay - 1;
  const now = cur[f] ?? 0, typ = typical?.[f];
  const ticks = [1, 8, 15, 22, n];

  return (
    <div ref={ref} className="relative touch-pan-y select-none"
      onPointerMove={e => setHover(idxAt(e.clientX, e.currentTarget.getBoundingClientRect()))}
      onPointerDown={e => setHover(idxAt(e.clientX, e.currentTarget.getBoundingClientRect()))}
      onPointerLeave={() => setHover(null)}>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <span className="text-white/50">עד ה־{f + 1} בחודש</span>
        <span className="font-display text-xl font-bold">₪{fmt0(now)}</span>
        {typ !== undefined && typ > 0 && (
          <span className="text-white/50">בחודש רגיל <span className="text-white/80">₪{fmt0(typ)}</span>
            <span className={`ms-2 font-semibold ${now > typ ? 'text-rose-glow' : 'text-moss'}`}>{now > typ ? '+' : '−'}₪{fmt0(Math.abs(now - typ))}</span>
          </span>
        )}
      </div>
      <svg width={w} height={H} className="block overflow-visible" role="img" aria-label="קצב ההוצאה החודש מול חודש רגיל">
        {[0.25, 0.5, 0.75, 1].map(p => <line key={p} x1={0} x2={w} y1={y(max * p)} y2={y(max * p)} stroke="rgba(239,233,223,.06)" />)}
        {band && <path d={band} fill="rgba(239,233,223,.06)" />}
        {typical && <path d={path(typical)} fill="none" stroke="rgba(239,233,223,.45)" strokeWidth={1.5} strokeDasharray="3 5" />}
        <motion.path key={`${n}-${lastDay}-${max}`} d={path(cur, lastDay)} fill="none" stroke={accent} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.25, 1, 0.5, 1] }} />
        <circle cx={x(lastDay - 1)} cy={y(cur[lastDay - 1] || 0)} r={5} fill={accent} />
        <line x1={x(f)} x2={x(f)} y1={T - 6} y2={H - B} stroke="rgba(239,233,223,.3)" />
        <circle cx={x(f)} cy={y(now)} r={4} fill="#0f0e12" stroke={accent} strokeWidth={2} />
        {typ !== undefined && <circle cx={x(f)} cy={y(typ)} r={3} fill="rgba(239,233,223,.7)" />}
        {ticks.map(d => <text key={d} x={x(d - 1)} y={H - 6} textAnchor="middle" fontSize="11" fill="rgba(239,233,223,.4)">{d}</text>)}
      </svg>
      <div className="mt-1 flex gap-5 text-xs text-white/45">
        <span className="flex items-center gap-2"><i className="h-[3px] w-5 rounded" style={{ background: accent }} />החודש</span>
        {typical && <span className="flex items-center gap-2"><i className="w-5 border-t-2 border-dashed border-white/50" />חודש רגיל</span>}
        {band && <span className="flex items-center gap-2"><i className="h-3 w-5 rounded-sm bg-white/10" />טווח 6 חודשים</span>}
      </div>
    </div>
  );
}
