import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CatAgg } from '@/lib/data';
import { aggregateByMerchant } from '@/lib/data';
import { ils } from '@/lib/format';

const R = 84, STROKE = 22, C = 2 * Math.PI * R, GAP = 3;

/**
 * Interactive spending ring. Hover/tap a slice to read it; click to drill into that
 * category — the ring re-forms around its merchants, and the overview filters to it.
 */
export function CategoryRing({ cats, colorOf, active, onPick }: {
  cats: CatAgg[]; colorOf: (name: string) => string; active: string; onPick: (name: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const positive = cats.filter(c => c.total > 0);
  const drill = active ? cats.find(c => c.name === active) : null;

  const slices = useMemo(() => {
    const src = drill
      ? aggregateByMerchant(drill.txns).filter(m => m.total > 0).slice(0, 8).map((m, i) => ({ key: m.name, label: m.name, total: m.total, color: shade(colorOf(drill.name), i) }))
      : positive.map(c => ({ key: c.name, label: `${c.icon} ${c.name}`, total: c.total, color: colorOf(c.name) }));
    const total = src.reduce((s, x) => s + x.total, 0) || 1;
    let off = 0;
    return src.map(x => {
      const len = (x.total / total) * C;
      const seg = { ...x, pct: (x.total / total) * 100, dash: Math.max(0, len - GAP), offset: off };
      off += len;
      return seg;
    });
  }, [drill, positive, colorOf]);

  const grand = drill ? drill.total : positive.reduce((s, c) => s + c.total, 0);
  const focus = slices.find(s => s.key === hover);

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative aspect-square w-[220px] shrink-0">
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r={R} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth={STROKE} />
          <AnimatePresence mode="popLayout">
            {slices.map((s, i) => (
              <motion.circle key={(drill?.name || '') + s.key} cx="100" cy="100" r={R} fill="none"
                stroke={s.color} strokeLinecap="butt"
                strokeWidth={hover === s.key ? STROKE + 8 : STROKE}
                initial={{ strokeDasharray: `0 ${C}`, opacity: 0 }}
                animate={{ strokeDasharray: `${s.dash} ${C - s.dash}`, strokeDashoffset: -s.offset, opacity: hover && hover !== s.key ? 0.35 : 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: .8, delay: i * 0.03, ease: [0.25, 1, 0.5, 1] }}
                style={{ filter: hover === s.key ? `drop-shadow(0 0 10px ${s.color})` : undefined, cursor: drill ? 'default' : 'pointer' }}
                onPointerEnter={() => setHover(s.key)} onPointerLeave={() => setHover(null)}
                onClick={() => !drill && onPick(s.key)} />
            ))}
          </AnimatePresence>
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div className="max-w-[130px]">
            <div className="truncate text-[11px] text-white/45">{focus ? focus.label : drill ? `${drill.icon} ${drill.name}` : 'סה״כ'}</div>
            <div className="tabular text-2xl font-bold">{ils(focus ? focus.total : grand)}</div>
            {focus && <div className="text-[11px] text-white/45">{focus.pct.toFixed(1)}%</div>}
          </div>
        </div>
      </div>

      <div className="w-full min-w-0 flex-1">
        {drill && (
          <button onClick={() => onPick(drill.name)} className="mb-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/5 px-3 text-xs text-white/70 hover:bg-white/10">
            <ArrowRight size={14} /> חזרה לכל הקטגוריות
          </button>
        )}
        <ul className="space-y-0.5">
          {slices.slice(0, 7).map(s => (
            <li key={s.key}>
              <button disabled={!!drill} onClick={() => onPick(s.key)}
                onPointerEnter={() => setHover(s.key)} onPointerLeave={() => setHover(null)}
                className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 text-start text-sm transition ${hover === s.key ? 'bg-white/[0.06]' : ''}`}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color, boxShadow: `0 0 10px ${s.color}` }} />
                <span className="min-w-0 flex-1 truncate text-white/80">{s.label}</span>
                <span className="tabular text-white/50">{s.pct.toFixed(0)}%</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Lighter/darker steps of one colour, for a category's merchants. */
function shade(hex: string, i: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  if (Number.isNaN(n)) return hex;
  const k = 1 - i * 0.1;
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return `rgb(${r},${g},${b})`;
}
