import { motion } from 'framer-motion';
import type { CatAgg } from '@/lib/data';
import { useWidth } from '@/lib/hooks';
import { fmt0 } from '@/lib/format';

/**
 * Every category as one proportional ribbon. Hover (or focus) a segment to light it
 * up across the page; click to filter. Segments wide enough carry their own label.
 */
export function CategoryRibbon({ cats, colorOf, hover, setHover, active, onPick }: {
  cats: CatAgg[]; colorOf: (n: string) => string; hover: string; setHover: (n: string) => void; active: string; onPick: (n: string) => void;
}) {
  const total = cats.reduce((a, c) => a + Math.max(0, c.total), 0) || 1;
  const lit = hover || active;
  const [ref, w] = useWidth<HTMLDivElement>(1000);
  return (
    <div ref={ref} className="flex h-[72px] w-full gap-[2px] overflow-hidden rounded-lg" onPointerLeave={() => setHover('')}>
      {cats.filter(c => c.total > 0).map((c, i) => {
        const share = c.total / total;
        const color = colorOf(c.name);
        const dim = lit && lit !== c.name;
        return (
          <motion.button key={c.name} onClick={() => onPick(c.name)} onPointerEnter={() => setHover(c.name)} onFocus={() => setHover(c.name)} onBlur={() => setHover('')}
            aria-label={`${c.name} · ₪${fmt0(c.total)} · ${(share * 100).toFixed(0)}%`} aria-pressed={active === c.name}
            initial={{ flexGrow: 0 }} animate={{ flexGrow: share, opacity: dim ? 0.28 : 1 }} transition={{ flexGrow: { duration: .7, delay: i * .03, ease: [0.25, 1, 0.5, 1] }, opacity: { duration: .15 } }}
            className="relative min-w-[3px] basis-0 overflow-hidden text-start" style={{ background: color }}>
            {share * w > 84 && (
              <span className="absolute inset-x-2 bottom-1.5 truncate text-[12px] font-semibold leading-tight text-[#0f0e12]">
                <span className="block truncate">{c.icon} {c.name}</span>
                <span className="font-display text-[15px]">{(share * 100).toFixed(0)}%</span>
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
