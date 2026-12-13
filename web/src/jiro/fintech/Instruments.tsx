// Instruments adapted from three Jiro blocks:
//  · Gauge, GlowBars — "Why Choose Us 01 – Strova" (needle gauge with ticks and a
//    glowing arc; gradient bars with a light sweep), in Velara purple.
//  · LiquidBar — "Capabilities – Veynx" (bar that fills and counts up as it scrolls
//    in, with a liquid wave on its leading edge that ripples on hover).
//  · AreaChart — "Why Choose Us – Crypto" (market-cap card: time-range tabs, value,
//    delta and an area line revealed left-to-right, ending in a dot).
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { useId, useMemo, useRef, useState } from 'react';
import { fmt0, fmtMonthLong, MONTH_NAMES } from '@/lib/format';
import { useCount, V } from './kit';

/* ---------- Strova gauge ---------- */
/** `pct` is a signed % against a baseline; ±60% spans the arc. */
export function Gauge({ pct, size = 200 }: { pct: number | null; size?: number }) {
  const reduce = useReducedMotion();
  const v = pct === null ? 0 : Math.max(-60, Math.min(60, pct));
  const angle = (v / 60) * 129;                      // the 180-unit dash on r=40 sweeps 258°: ±129°, 0 = up
  const color = pct === null ? V.muted : pct > 0 ? V.rose : V.purple;
  const fill = ((angle + 129) / 258) * 180;          // arc filled up to the needle
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} aria-hidden>
      <div className="absolute inset-0 rounded-full blur-[20px]" style={{ background: `${color}14` }} />
      <div className="absolute inset-[10px] rounded-full border border-white/10 bg-gradient-to-br from-white/10 to-transparent shadow-inner backdrop-blur-[2px]" />
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-[219deg]">
        <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeOpacity="0.12" strokeWidth="4" strokeDasharray="180 360" strokeLinecap="round" />
        <motion.circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="5" strokeDasharray="180 360" strokeLinecap="round"
          initial={reduce ? false : { strokeDashoffset: 180 }} animate={{ strokeDashoffset: 180 - fill }} transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        <circle cx="50" cy="50" r="34" fill="none" stroke="white" strokeOpacity="0.05" strokeWidth="0.5" />
      </svg>
      <div className="absolute left-1/2 top-1/2 z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-[#08060f]" style={{ borderColor: `${color}80`, boxShadow: `0 0 30px ${color}` }}>
        <div className="flex h-4 w-4 items-center justify-center rounded-full" style={{ background: color }}><div className="h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_8px_white]" /></div>
      </div>
      <motion.div className="absolute left-1/2 top-1/2 z-10 h-[42%] w-[2px] origin-bottom" style={{ x: '-50%', y: '-100%' }}
        initial={reduce ? false : { rotate: -129 }} animate={{ rotate: angle }} transition={{ type: 'spring', stiffness: 60, damping: 12, delay: .2 }}>
        <div className="relative h-full w-full rounded-full" style={{ background: `linear-gradient(to top, ${color}, ${color}, white)` }}>
          <div className="absolute -top-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-white opacity-60 blur-[4px]" />
        </div>
      </motion.div>
      {[...Array(19)].map((_, i) => (
        <div key={i} className="absolute left-1/2 top-1/2 h-3 w-px rounded-full bg-white/30"
          style={{ transform: `translate(-50%, -50%) rotate(${i * (258 / 18) - 129}deg) translateY(-${size / 2 - 4}px)` }} />
      ))}
    </div>
  );
}

/* ---------- Strova glow bars ---------- */
export function GlowBars({ values, labels, selected, onPick, onHover, color = V.purple, height = 120 }: {
  values: number[]; labels: string[]; selected?: number; onPick?: (i: number) => void; onHover?: (i: number) => void; color?: string; height?: number;
}) {
  const max = Math.max(1, ...values);
  return (
    <div>
      <div className="relative flex items-end justify-center gap-2 md:gap-3" style={{ height }}>
        <div aria-hidden className="absolute bottom-0 left-1/2 h-[70%] w-full -translate-x-1/2 rounded-full blur-[60px]" style={{ background: `${color}1a` }} />
        <div aria-hidden className="absolute inset-0 flex flex-col justify-between opacity-10">{[...Array(5)].map((_, i) => <div key={i} className="h-px w-full bg-white/50" />)}</div>
        {values.map((h, i) => {
          const on = i === selected;
          return (
            <button key={i} onClick={() => onPick?.(i)} onPointerEnter={() => onHover?.(i)} onFocus={() => onHover?.(i)} aria-label={`${labels[i]} ₪${fmt0(h)}`} aria-pressed={on} className="group relative flex h-full w-full max-w-[28px] items-end">
              <motion.div initial={{ height: 0 }} animate={{ height: `${Math.max(3, (h / max) * 100)}%` }} transition={{ duration: 1, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="relative w-full">
                <div className={`relative h-full w-full overflow-hidden rounded-t-lg border backdrop-blur-[1px] transition-opacity ${on ? 'border-white/30' : 'border-white/10 opacity-50 group-hover:opacity-90'}`} style={{ background: `${color}1a` }}>
                  <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${color}, ${color}cc, #e9d4fe99)` }} />
                  {on && <motion.div animate={{ y: ['100%', '-100%'] }} transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }} className="absolute inset-x-0 h-1/2 bg-gradient-to-t from-transparent via-white/25 to-transparent" />}
                </div>
                {on && <div className="absolute -top-1 left-1/2 h-1 w-full -translate-x-1/2 rounded-full bg-white/60 blur-[2px]" />}
              </motion.div>
            </button>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-center gap-2 text-[9.5px] md:gap-3">
        {labels.map((l, i) => <span key={i} className={`w-full max-w-[28px] text-center ${i === selected ? 'font-bold text-white' : 'text-white/30'}`}>{l}</span>)}
      </div>
    </div>
  );
}

/* ---------- Veynx liquid bar ---------- */
export function LiquidBar({ pct, color = V.purple, height = 40, children, index = 0, active = false, dim = false }: {
  pct: number; color?: string; height?: number; children?: React.ReactNode; index?: number; active?: boolean; dim?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2, once: true });
  const [hover, setHover] = useState(false);
  const w = Math.max(0, Math.min(100, pct));
  return (
    <div ref={ref} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      className={`relative w-full overflow-hidden rounded-[10px] bg-white/[0.04] transition-opacity ${dim ? 'opacity-35' : ''} ${active ? 'ring-1 ring-white/40' : ''}`} style={{ height }}>
      <motion.div className="absolute inset-y-0 start-0 overflow-visible" style={{ background: `linear-gradient(to left, ${color}, ${color}99)` }}
        initial={{ width: '0%' }} animate={{ width: inView ? `${w}%` : '0%' }} transition={{ duration: 1.2, delay: index * 0.08, ease: [0.25, 1, 0.5, 1] }}>
        <div className={`relative h-full w-full transition-transform duration-500 ${hover ? 'scale-y-105' : ''}`}>
          <motion.div className="pointer-events-none absolute inset-y-0 -end-[14px] h-full w-[16px] opacity-80"
            animate={hover ? { y: [-2, 3, -2], scaleX: [1, 1.25, 1] } : { y: 0, scaleX: 1 }} transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}>
            <svg viewBox="0 0 16 40" preserveAspectRatio="none" className="h-full w-full -scale-x-100">
              <path d="M0 0 C 8 6, 10 12, 4 20 C -1 27, 10 33, 0 40 Z" fill={color} />
            </svg>
          </motion.div>
        </div>
      </motion.div>
      <div className="relative flex h-full items-center justify-between gap-3 px-3">{children}</div>
    </div>
  );
}

/** Veynx count-up percentage. */
export function CountPct({ value, run = true }: { value: number; run?: boolean }) {
  const v = useCount(value, run, 1.2);
  return <>{v.toFixed(value < 10 ? 1 : 0)}%</>;
}

/* ---------- Crypto area chart ---------- */
export function AreaChart({ data, selected, partial, onPick, ranges = [6, 12, 24, 0] }: {
  data: { month: string; total: number }[]; selected: string; partial?: Set<string>; onPick: (m: string) => void; ranges?: number[];
}) {
  const gid = useId();
  const [range, setRange] = useState(ranges[1] ?? 12);
  const [hover, setHover] = useState<number | null>(null);
  const shown = useMemo(() => (range ? data.slice(-range) : data), [data, range]);
  const W = 100, H = 50;
  const max = Math.max(1, ...shown.map(d => d.total)) * 1.1;
  // RTL: the oldest month at the right edge, the newest at the left.
  const pts = shown.map((d, i) => [W - (shown.length > 1 ? (i / (shown.length - 1)) * W : W / 2), H - (d.total / max) * (H - 4) - 2] as const);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
  const area = pts.length ? `${line} L ${pts[pts.length - 1][0]} ${H} L ${pts[0][0]} ${H} Z` : '';
  const si = shown.findIndex(d => d.month === selected);
  const fi = hover ?? (si >= 0 ? si : shown.length - 1);
  const focus = shown[fi];
  const prev = shown[fi - 1];
  const pct = focus && prev?.total ? ((focus.total - prev.total) / prev.total) * 100 : null;

  const pickAt = (clientX: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const t = 1 - (clientX - r.left) / r.width;
    return Math.max(0, Math.min(shown.length - 1, Math.round(t * (shown.length - 1))));
  };

  return (
    <div className="flex flex-col rounded-[14px] border border-white/5 bg-violet-glow/[0.05] p-5">
      <div className="mb-5 flex flex-wrap gap-2">
        {ranges.map(r => (
          <button key={r} onClick={() => { setRange(r); setHover(null); }} aria-pressed={range === r}
            className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${range === r ? 'bg-violet-glow/15 text-violet-soft' : 'text-[#95A2B9] hover:text-white'}`}>
            {r ? `${r} חודשים` : 'הכול'}
          </button>
        ))}
      </div>
      <div className="mb-1 text-[11px] uppercase tracking-[0.5px] text-[#95A2B9]">{focus ? fmtMonthLong(focus.month) : ''}{focus && partial?.has(focus.month) ? ' · חלקי' : ''}</div>
      <div className="mb-4 flex items-center gap-3">
        <div className="text-[22px] font-bold tabular text-white">₪{fmt0(focus?.total)}</div>
        {pct !== null && <div className="text-[11.5px] font-semibold tabular" style={{ color: pct > 0 ? V.rose : V.green }}>{pct > 0 ? '▲' : '▼'} {Math.abs(pct).toFixed(1)}% מהחודש הקודם</div>}
      </div>
      <div className="relative min-h-[170px] w-full flex-1 touch-pan-y md:min-h-[210px]"
        onPointerMove={e => setHover(pickAt(e.clientX, e.currentTarget))} onPointerLeave={() => setHover(null)}
        onClick={e => { const i = pickAt(e.clientX, e.currentTarget); onPick(shown[i].month); }}>
        <svg key={range} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-[calc(100%-16px)] w-full overflow-visible">
          <defs><linearGradient id={gid} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={V.purple} stopOpacity=".32" /><stop offset="1" stopColor={V.purple} stopOpacity="0" /></linearGradient></defs>
          <motion.g initial={{ clipPath: 'inset(0 0 0 100%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} transition={{ duration: 1.6, ease: [0.4, 0, 0.2, 1] }}>
            <path d={area} fill={`url(#${gid})`} />
            <path d={line} stroke={V.purple} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </motion.g>
          {focus && <line x1={pts[fi][0]} x2={pts[fi][0]} y1={0} y2={H} stroke="white" strokeOpacity=".15" strokeDasharray="1 1.5" vectorEffect="non-scaling-stroke" />}
        </svg>
        {pts.map((p, i) => {
          const d = shown[i];
          const on = d.month === selected;
          const part = partial?.has(d.month);
          if (!on && i !== fi && i !== 0 && i !== pts.length - 1) return null;
          return (
            <button key={d.month} data-m={d.month} onClick={e => { e.stopPropagation(); onPick(d.month); }} aria-label={fmtMonthLong(d.month)}
              className="absolute -translate-y-1/2 translate-x-1/2 rounded-full"
              style={{ right: `${100 - (p[0] / W) * 100}%`, top: `calc((100% - 16px) * ${p[1] / H})`, width: on ? 12 : 9, height: on ? 12 : 9,
                background: part ? '#0c0c0e' : on ? '#fff' : V.purple, border: `2px solid ${on ? V.purple : V.purple}`, boxShadow: on ? `0 0 14px ${V.purple}` : undefined }} />
          );
        })}
        <div className="absolute bottom-0 left-0 flex w-full justify-between text-[9.5px] text-[#95A2B9]" aria-hidden>
          {[...Array(5)].map((_, k) => {
            const d = shown[Math.round((k / 4) * (shown.length - 1))];   // RTL row: the first label sits at the right, with the oldest month
            return <span key={k}>{d ? `${MONTH_NAMES[parseInt(d.month.slice(5), 10)]} ${d.month.slice(2, 4)}` : ''}</span>;
          })}
        </div>
      </div>
    </div>
  );
}
