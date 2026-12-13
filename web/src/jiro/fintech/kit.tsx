// Shared pieces of the Jiro fintech dashboard: the Velara card, its pill label and
// delta chip (features-02-velara), the Tallywise count-up (useCount) and the Velara
// mini sparkline drawn with pathLength.
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export const V = {
  purple: '#A955F6', purple2: '#c085fd', purple3: '#e9d4fe', deep: '#6d28d9',
  green: '#2ecd71', greenBg: '#0c2e1b', rose: '#ff5c7a', roseBg: '#2e0c17',
  amber: '#f59f0b', blue: '#3b82f7',
  card: '#111011', inner: '#1b1a1b', line: '#232322', muted: '#898989', muted2: '#676766',
};
export const EASE = [0.22, 1, 0.36, 1] as const;

/** Tallywise useCount: eases 0 → `to` once the element is in view, then re-targets. */
export function useCount(to: number, run = true, duration = 1.4) {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? to : 0);
  const from = useRef(0);
  useEffect(() => {
    if (!run) return;
    if (reduce) { setV(to); return; }
    const c = animate(from.current, to, { duration, ease: EASE, onUpdate: x => setV(x) });
    from.current = to;
    return () => c.stop();
  }, [run, to, reduce, duration]);
  return v;
}

export function useRun<T extends Element>() {
  const ref = useRef<T>(null);
  const run = useInView(ref, { once: true, amount: 0.25 });
  return [ref, run] as const;
}

export function Card({ children, className = '', as: Tag = 'section', ...rest }: { children: ReactNode; className?: string; as?: 'section' | 'div' } & React.HTMLAttributes<HTMLElement>) {
  return <Tag className={`card p-5 md:p-7 ${className}`} {...rest}>{children}</Tag>;
}

/** Velara's rounded label: "$ Smart Budgeting". */
export function Pill({ icon, children, className = '' }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return <span className={`pill ${className}`}>{icon && <span className="text-mute-1 [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>}{children}</span>;
}

export function CardHead({ pill, title, sub, action, id }: { pill?: ReactNode; title: ReactNode; sub?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        {pill && <div className="mb-3">{pill}</div>}
        <h2 id={id} className="text-[18px] font-semibold tracking-tight text-white md:text-[20px]">{title}</h2>
        {sub && <p className="mt-1 text-[13px] text-mute-2">{sub}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Velara's "+42% vs last month" chip. For spending, up is bad: rose; down is green. */
export function Delta({ pct, label = '', className = '' }: { pct: number | null | undefined; label?: string; className?: string }) {
  if (pct === null || pct === undefined || !isFinite(pct)) return <span className={`rounded-full bg-white/5 px-3 py-1 text-[12px] font-medium text-mute-1 ${className}`}>אין השוואה</span>;
  const up = pct > 0;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-semibold tabular ${className}`}
      style={{ background: up ? V.roseBg : V.greenBg, color: up ? V.rose : V.green }}>
      {up ? '▲' : '▼'} {Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%{label && <span className="font-medium opacity-80"> {label}</span>}
    </span>
  );
}

/** Velara mini-card line: a smooth path through real values, drawn in with pathLength. */
export function SparkPath({ values, color = V.purple, width = 110, height = 45, fill = false, strokeWidth = 3 }: { values: number[]; color?: string; width?: number; height?: number; fill?: boolean; strokeWidth?: number }) {
  const id = useId();
  if (values.length < 2) return null;
  const max = Math.max(...values), min = Math.min(...values);
  const pad = strokeWidth + 1;
  const pts = values.map((v, i) => [
    width - (i / (values.length - 1)) * width,                      // RTL: time runs right → left
    pad + (1 - (v - min) / (max - min || 1)) * (height - pad * 2),
  ]);
  // Catmull-Rom → cubic Bézier for the soft Velara curve.
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" className="overflow-visible" aria-hidden>
      {fill && (
        <>
          <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
          <motion.path d={`${d} L${last[0]} ${height} L${pts[0][0]} ${height} Z`} fill={`url(#${id})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .6, duration: .8 }} />
        </>
      )}
      <motion.path key={d} d={d} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" fill="none"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.5, ease: 'easeOut' }} />
      <circle cx={last[0]} cy={last[1]} r={strokeWidth} fill={color} />
    </svg>
  );
}

/** Tallywise "Live" dot. */
export function LiveDot({ color = V.green, label = 'חי' }: { color?: string; label?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color }}>
      <motion.span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} animate={reduce ? undefined : { opacity: [1, 0.25, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
      {label}
    </span>
  );
}

/** Tallywise pill toggle with the sliding thumb (30D / 90D). */
export function Toggle<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; disabled?: boolean }[]; label: string }) {
  const gid = useId();
  return (
    <div className="flex rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" disabled={o.disabled} onClick={() => onChange(o.value)} aria-pressed={value === o.value}
          className={`relative min-h-[30px] rounded-full px-3 text-[12px] font-semibold transition-colors disabled:opacity-30 ${value === o.value ? 'text-white' : 'text-mute-1 hover:text-white'}`}>
          {value === o.value && <motion.span layoutId={`${gid}-t`} className="absolute inset-0 rounded-full bg-violet-glow shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
