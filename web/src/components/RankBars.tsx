import { motion } from 'framer-motion';
import type { CatAgg } from '@/lib/data';
import { fmt0 } from '@/lib/format';

/** Categories ranked by spend; bar length is the only magnitude channel. */
export function RankBars({ cats, colorOf, active, onPick }: { cats: CatAgg[]; colorOf: (n: string) => string; active: string; onPick: (n: string) => void }) {
  const total = cats.reduce((s, c) => s + c.total, 0);
  const max = cats[0]?.total || 0;
  return (
    <ul className="space-y-1">
      {cats.map((c, i) => {
        const pct = total ? (c.total / total) * 100 : 0;
        const len = max ? Math.max((c.total / max) * 100, 1.5) : 0;
        const on = active === c.name;
        const color = colorOf(c.name);
        return (
          <li key={c.name}>
            <button onClick={() => onPick(c.name)} aria-pressed={on}
              title={`${c.name} · ₪${fmt0(c.total)} · ${pct.toFixed(1)}% · ${c.count} עסקאות`}
              className={`grid min-h-[40px] w-full grid-cols-[minmax(0,9.5rem)_1fr_auto] items-center gap-3 rounded-xl px-2 text-start text-sm transition ${on ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'} ${active && !on ? 'opacity-45' : ''}`}>
              <span className="flex min-w-0 items-center gap-2"><span>{c.icon}</span><span className="truncate text-white/80">{c.name}</span></span>
              <span className="h-2.5 overflow-hidden rounded-full bg-white/[0.05]">
                <motion.span className="block h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${len}%` }}
                  transition={{ duration: .8, delay: i * 0.03, ease: [0.25, 1, 0.5, 1] }}
                  style={{ background: `linear-gradient(270deg, ${color}, ${color}88)`, boxShadow: `0 0 14px ${color}55` }} />
              </span>
              <span className="tabular w-[92px] text-end font-semibold">₪{fmt0(c.total)}<span className="ms-1 text-[11px] font-normal text-white/35">{pct >= 5 ? `${pct.toFixed(0)}%` : ''}</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
