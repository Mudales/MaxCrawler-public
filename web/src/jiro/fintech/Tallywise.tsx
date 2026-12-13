// From Jiro "AI Finance Agent – Tallywise" (Header Tallywise → Dashboard), recoloured
// to the Velara purple: the KPI row (a bold tile with a progress ring + three stat
// tiles with delta chips and count-up), the paired-bar chart whose tooltip glides to
// the bar you point at, and the live feed that slides new rows in from the top.
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState, type ElementType } from 'react';
import { fmt0 } from '@/lib/format';
import { EASE, LiveDot, Toggle, useCount, useRun, V } from './kit';

/* ---------- KPI row ---------- */
export interface Kpi { label: string; value: number; prefix?: string; text?: string; delta?: number | null; icon: ElementType; sub?: string }

export function KpiRow({ ring, ringLabel, ringTag, ringSub, kpis }: { ring: number | null; ringLabel: string; ringTag: string; ringSub: string; kpis: Kpi[] }) {
  const [ref, run] = useRun<HTMLDivElement>();
  const reduce = useReducedMotion();
  const pct = ring === null ? null : Math.max(0, ring);
  const shown = useCount(pct ?? 0, run);
  return (
    <div ref={ref} className="grid grid-cols-2 gap-2.5 md:gap-3 lg:grid-cols-4">
      <div className="relative overflow-hidden rounded-2xl p-4 text-white md:p-5" style={{ background: `linear-gradient(145deg, ${V.purple}, ${V.deep})` }}>
        <div aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
        <div className="relative flex items-center justify-between">
          <svg width="44" height="44" viewBox="0 0 40 40" aria-hidden>
            <circle cx="20" cy="20" r="16" stroke="rgba(255,255,255,0.25)" strokeWidth="5" fill="none" />
            <motion.circle cx="20" cy="20" r="16" stroke={(pct ?? 0) > 100 ? '#ffd1da' : V.purple3} strokeWidth="5" strokeLinecap="round" fill="none" transform="rotate(-90 20 20)"
              initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: run ? Math.min(1, (pct ?? 0) / 100) : 0 }} transition={{ duration: 1.6, ease: EASE, delay: 0.3 }} />
          </svg>
          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">{ringTag}</span>
        </div>
        <p className="relative mt-3 text-[26px] font-extrabold tracking-[-0.03em] tabular md:text-[30px]">{pct === null ? '—' : `${Math.round(shown)}%`}</p>
        <p className="relative text-[12.5px] text-white/85">{ringLabel}</p>
        <p className="relative mt-0.5 truncate text-[11px] text-white/60">{ringSub}</p>
      </div>
      {kpis.map((k, i) => <KpiTile key={k.label} k={k} run={run} delay={i} />)}
    </div>
  );
}

function KpiTile({ k, run }: { k: Kpi; run: boolean; delay: number }) {
  const v = useCount(k.value, run);
  const Icon = k.icon;
  const up = (k.delta ?? 0) > 0;
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-ink-800 p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-glow text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]"><Icon size={16} /></span>
        {k.delta !== undefined && k.delta !== null && isFinite(k.delta) && (
          <span className="flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular" style={{ background: up ? V.roseBg : V.greenBg, color: up ? V.rose : V.green }}>
            {up ? '▲' : '▼'} {Math.abs(k.delta).toFixed(0)}%
          </span>
        )}
      </div>
      <p className="mt-3 truncate text-[22px] font-extrabold tracking-[-0.03em] tabular md:text-[26px]" title={k.text}>
        {k.text ?? `${k.prefix ?? ''}${Math.round(v).toLocaleString('he-IL')}`}
      </p>
      <p className="truncate text-[12.5px] text-mute-1">{k.label}</p>
      {k.sub && <p className="mt-0.5 truncate text-[11px] text-mute-2">{k.sub}</p>}
    </div>
  );
}

/* ---------- Paired-bar chart with the gliding tooltip ---------- */
export interface FlowPoint { key: string; label: string; a: number; b: number | null; tip: string; hint?: string }

export function FlowChart({ points, aLabel, bLabel, initial, onPick }: { points: FlowPoint[]; aLabel: string; bLabel: string; initial?: number; onPick?: (key: string) => void }) {
  const reduce = useReducedMotion();
  const gid = useId();
  const [ref, run] = useRun<HTMLDivElement>();
  const last = initial ?? points.length - 1;
  const [active, setActive] = useState(last);
  useEffect(() => setActive(initial ?? points.length - 1), [initial, points.length]);
  const n = points.length;
  const i = Math.min(active, n - 1);
  const p = points[i];
  const max = Math.max(1, ...points.flatMap(d => [d.a, d.b ?? 0])) * 1.08;
  const diff = p && p.b !== null ? p.a - p.b : null;
  // RTL: bar k sits k slots from the right edge; keep the tooltip inside at both ends.
  const right = i <= 1 ? `${(i / n) * 100}%` : i >= n - 2 ? `${((i + 1) / n) * 100}%` : `${((i + 0.5) / n) * 100}%`;
  const x = i <= 1 ? '0%' : i >= n - 2 ? '100%' : '50%';
  if (!p) return null;

  return (
    <div ref={ref} onMouseLeave={() => setActive(last)}>
      <div className="relative mt-4 h-[210px] md:h-[230px]">
        {[25, 50, 75].map(g => <span key={g} aria-hidden className="absolute inset-x-0 border-t border-dashed border-white/[0.07]" style={{ bottom: `${g * 0.6}%` }} />)}
        <div className="absolute inset-x-0 bottom-0 flex h-[60%] items-end">
          {points.map((d, k) => {
            const on = k === i;
            return (
              <button key={d.key} type="button" data-k={d.key}
                onMouseEnter={() => setActive(k)} onFocus={() => setActive(k)} onClick={() => { setActive(k); onPick?.(d.key); }}
                aria-label={`${d.tip}: ${aLabel} ₪${fmt0(d.a)}${d.b !== null ? `, ${bLabel} ₪${fmt0(d.b)}` : ''}`} aria-pressed={on}
                className="relative flex h-full flex-1 items-end justify-center gap-1 px-[3px] outline-none md:gap-1.5 md:px-1.5">
                {on && <motion.span layoutId={`${gid}-col`} aria-hidden className="absolute -top-1 bottom-0 left-0.5 right-0.5 rounded-lg bg-violet-glow/[0.08]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <motion.span className="relative block flex-1 rounded-t-md"
                  initial={reduce ? false : { height: '0%' }}
                  animate={{ height: run ? `${(d.a / max) * 100}%` : '0%', background: on ? V.purple : '#5b3a86' }}
                  style={on ? { boxShadow: '0 0 24px rgba(168,85,247,.55)' } : undefined}
                  transition={{ height: { type: 'spring', stiffness: 120, damping: 18, delay: 0.05 * k }, background: { duration: 0.2 } }} />
                <motion.span className="relative block flex-1 rounded-t-md"
                  initial={reduce ? false : { height: '0%' }}
                  animate={{ height: run ? `${((d.b ?? 0) / max) * 100}%` : '0%', background: on ? '#8d8a96' : '#2c2b31' }}
                  transition={{ height: { type: 'spring', stiffness: 120, damping: 18, delay: 0.05 * k + 0.03 }, background: { duration: 0.2 } }} />
              </button>
            );
          })}
        </div>
        <motion.div aria-live="polite"
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={run ? { opacity: 1, y: 0, right, x } : { opacity: 0, y: 8, right, x }}
          transition={{ opacity: { delay: .8 }, y: { delay: .8 }, right: { type: 'spring', stiffness: 380, damping: 32 }, x: { type: 'spring', stiffness: 380, damping: 32 } }}
          className="pointer-events-none absolute top-0 z-10 w-[170px] rounded-xl border border-white/10 bg-[#1b1a1b] p-2.5 text-[11.5px] shadow-[0_10px_26px_-12px_rgba(0,0,0,.9)]">
          <p className="font-bold text-white">{p.tip} {p.hint && <span className="font-medium text-mute-1">· {p.hint}</span>}</p>
          <p className="mt-1 flex items-center gap-1.5 text-white/60">
            <span className="h-2 w-2 rounded-full bg-violet-glow" /> {aLabel} <b className="ms-auto tabular text-white">₪{fmt0(p.a)}</b>
          </p>
          <p className="flex items-center gap-1.5 text-white/60">
            <span className="h-2 w-2 rounded-full bg-[#8d8a96]" /> {bLabel} <b className="ms-auto tabular text-white">{p.b === null ? '—' : `₪${fmt0(p.b)}`}</b>
          </p>
          <p className="mt-1 flex items-center justify-between border-t border-white/10 pt-1">
            <span className="text-mute-1">הפרש</span>
            <b className="tabular" style={{ color: diff === null ? V.muted : diff > 0 ? V.rose : V.green }}>{diff === null ? '—' : `${diff > 0 ? '+' : '−'}₪${fmt0(Math.abs(diff))}`}</b>
          </p>
        </motion.div>
      </div>
      <div className="mt-2 flex text-[11px]">
        {points.map((d, k) => <span key={d.key} className={`flex-1 truncate text-center transition-colors ${k === i ? 'font-semibold text-white' : 'text-mute-2'}`}>{d.label}</span>)}
      </div>
    </div>
  );
}

export { Toggle };

/* ---------- Live feed ---------- */
export interface FeedItem { id: string; icon: string; color: string; text: string; who: string; amount: string; onClick?: () => void }

export function LiveFeed({ items, rows = 3, every = 2600 }: { items: FeedItem[]; rows?: number; every?: number }) {
  const reduce = useReducedMotion();
  const [ref, run] = useRun<HTMLUListElement>();
  const [paused, setPaused] = useState(false);
  const [feed, setFeed] = useState(() => items.slice(0, rows).map((f, i) => ({ ...f, uid: i })));
  const next = useRef(rows);
  const sig = useMemo(() => items.map(i => i.id).join('|'), [items]);

  useEffect(() => { setFeed(items.slice(0, rows).map((f, i) => ({ ...f, uid: i }))); next.current = rows; }, [sig, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!run || reduce || paused || items.length <= rows) return;
    const t = setInterval(() => {
      const f = items[next.current % items.length];
      const uid = next.current;
      next.current += 1;
      setFeed(cur => [{ ...f, uid }, ...cur].slice(0, rows));
    }, every);
    return () => clearInterval(t);
  }, [run, reduce, paused, items, rows, every]);

  return (
    <ul ref={ref} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      className="relative flex flex-col gap-2 overflow-hidden" style={{ height: rows * 62 + (rows - 1) * 8 }}>
      <AnimatePresence initial={false} mode="popLayout">
        {feed.map(f => (
          <motion.li key={f.uid} layout
            initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }} className="shrink-0">
            <button onClick={f.onClick} className="flex h-[62px] w-full items-center gap-2.5 rounded-xl border border-[#232322] bg-[#161717] px-2.5 text-start transition-colors hover:border-[#333233]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[16px]" style={{ background: `${f.color}26`, boxShadow: `inset 0 0 0 1px ${f.color}55` }}>{f.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-snug text-white" title={f.text}>{f.text}</span>
                <span className="block truncate text-[11px] text-mute-1">{f.who}</span>
              </span>
              <span className="shrink-0 text-[13.5px] font-bold tabular text-white">{f.amount}</span>
            </button>
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

export { LiveDot };
