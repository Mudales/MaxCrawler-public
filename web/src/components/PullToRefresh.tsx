import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

/** Touch pull-to-refresh at the top of the page. Does nothing with a mouse. */
export function PullToRefresh({ onRefresh }: { onRefresh: () => Promise<unknown> }) {
  const y = useMotionValue(0);
  const rotate = useTransform(y, [0, 90], [0, 270]);
  const opacity = useTransform(y, [10, 60], [0, 1]);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);

  useEffect(() => {
    const TH = 80;
    const down = (e: TouchEvent) => {
      if (window.scrollY > 0 || busy || document.body.style.overflow === 'hidden') { start.current = null; return; }
      start.current = e.touches[0].clientY;
    };
    const move = (e: TouchEvent) => {
      if (start.current === null) return;
      const d = e.touches[0].clientY - start.current;
      if (d > 0 && window.scrollY <= 0) y.set(Math.min(120, d * 0.5));
    };
    const up = async () => {
      if (start.current === null) return;
      start.current = null;
      if (y.get() >= TH * 0.75) {
        setBusy(true);
        animate(y, 60);
        try { await onRefresh(); } finally { setBusy(false); animate(y, 0); }
      } else animate(y, 0);
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    return () => { window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); };
  }, [busy, onRefresh, y]);

  return (
    <motion.div aria-hidden style={{ y, opacity }} className="pointer-events-none fixed inset-x-0 top-[calc(var(--sat)+4px)] z-50 flex justify-center">
      <motion.div style={{ rotate }} className={`glass-strong grid h-10 w-10 place-items-center rounded-full ${busy ? 'animate-spin' : ''}`}>
        <RefreshCw size={18} className="text-violet-soft" />
      </motion.div>
    </motion.div>
  );
}
