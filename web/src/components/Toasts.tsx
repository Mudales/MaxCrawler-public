import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { useStore } from '@/state/store';

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(88px+var(--sab))] z-[95] flex flex-col items-center gap-2 px-4 md:bottom-6">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id} layout
            initial={{ opacity: 0, y: 20, scale: .95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .95 }}
            className="glass-strong pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm">
            {t.tone === 'err' ? <AlertTriangle size={18} className="text-rose-glow" /> : <CheckCircle2 size={18} className="text-emerald-300" />}
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
