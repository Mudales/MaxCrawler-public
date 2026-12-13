import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtMonth, fmtMonthLong, ils } from '@/lib/format';

/**
 * Spending timeline: an area chart across the last 24 months. Scrub it — mouse or
 * finger — to read any month; tap to make it the dashboard's month. Partial months
 * (still awaiting a billing batch) are drawn hollow.
 */
export function Timeline({ data, selected, partial, onSelect }: {
  data: { month: string; total: number }[]; selected: string; partial: Set<string>; onSelect: (m: string) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);
  const H = 190, PAD_T = 26, PAD_B = 26;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(e => setW(Math.max(260, e[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const max = Math.max(1, ...data.map(d => d.total));
  const n = data.length;
  // RTL: oldest month on the right, newest on the left.
  const x = (i: number) => (n <= 1 ? w / 2 : w - 12 - (i / (n - 1)) * (w - 24));
  const y = (v: number) => PAD_T + (1 - v / max) * (H - PAD_T - PAD_B);

  const { line, area } = useMemo(() => {
    if (!n) return { line: '', area: '' };
    const pts = data.map((d, i) => [x(i), y(d.total)] as const);
    // Smooth with a Catmull-Rom → Bézier pass.
    let p = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[i], [x2, y2] = pts[i + 1], [x3, y3] = pts[Math.min(pts.length - 1, i + 2)];
      p += ` C${x1 + (x2 - x0) / 6},${y1 + (y2 - y0) / 6} ${x2 - (x3 - x1) / 6},${y2 - (y3 - y1) / 6} ${x2},${y2}`;
    }
    return { line: p, area: `${p} L${pts[pts.length - 1][0]},${H - PAD_B} L${pts[0][0]},${H - PAD_B} Z` };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, w, max]);

  const idxAt = (clientX: number) => {
    const r = wrap.current!.getBoundingClientRect();
    const fx = (r.right - 12 - clientX) / (r.width - 24);
    return Math.min(n - 1, Math.max(0, Math.round(fx * (n - 1))));
  };

  const sel = data.findIndex(d => d.month === selected);
  const focus = hover ?? (sel >= 0 ? sel : null);
  const avg = data.reduce((a, d) => a + d.total, 0) / (n || 1);

  return (
    <div ref={wrap} className="relative touch-pan-y select-none"
      onPointerMove={e => setHover(idxAt(e.clientX))} onPointerLeave={() => setHover(null)}
      onPointerDown={e => setHover(idxAt(e.clientX))}
      onPointerUp={e => { const i = idxAt(e.clientX); onSelect(data[i].month); if (e.pointerType !== 'mouse') setHover(null); }}>
      <svg width={w} height={H} className="block overflow-visible" role="img" aria-label="מגמת הוצאות חודשית">
        <defs>
          <linearGradient id="tl-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#7c5cff" stopOpacity=".55" /><stop offset=".6" stopColor="#22d3ee" stopOpacity=".08" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="tl-line" x1="1" x2="0" y1="0" y2="0">
            <stop offset="0" stopColor="#22d3ee" /><stop offset="1" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
        <line x1={0} x2={w} y1={y(avg)} y2={y(avg)} stroke="rgba(255,255,255,.14)" strokeDasharray="4 6" />
        <text x={6} y={y(avg) - 6} fill="rgba(255,255,255,.35)" fontSize="10">ממוצע {ils(avg)}</text>
        <motion.path d={area} fill="url(#tl-fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }} />
        <motion.path d={line} fill="none" stroke="url(#tl-line)" strokeWidth={2.5} strokeLinecap="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: [0.25, 1, 0.5, 1] }}
          style={{ filter: 'drop-shadow(0 0 8px rgba(124,92,255,.7))' }} />
        {data.map((d, i) => (
          <g key={d.month}>
            <circle cx={x(i)} cy={y(d.total)} r={i === sel ? 6 : 3.2}
              fill={partial.has(d.month) ? '#07060d' : i === sel ? '#fff' : '#a78bfa'}
              stroke={i === sel ? '#7c5cff' : '#a78bfa'} strokeWidth={i === sel ? 3 : 1.5} />
            {(n <= 12 || i % 3 === 0 || i === n - 1) && (
              <text x={x(i)} y={H - 6} textAnchor="middle" fill={i === sel ? '#c4b5fd' : 'rgba(255,255,255,.35)'} fontSize="10" fontWeight={i === sel ? 700 : 400}>
                {fmtMonth(d.month)}
              </text>
            )}
          </g>
        ))}
        {focus !== null && data[focus] && (
          <line x1={x(focus)} x2={x(focus)} y1={PAD_T - 8} y2={H - PAD_B} stroke="rgba(255,255,255,.25)" />
        )}
      </svg>
      {focus !== null && data[focus] && (
        <div className="pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/10 bg-ink-800/95 px-3 py-1.5 text-xs shadow-xl backdrop-blur"
          style={{ left: Math.min(w - 70, Math.max(70, x(focus))) }}>
          <b className="tabular">{ils(data[focus].total)}</b>
          <span className="ms-1.5 text-white/50">{fmtMonthLong(data[focus].month)}{partial.has(data[focus].month) ? ' · חלקי' : ''}</span>
        </div>
      )}
    </div>
  );
}
