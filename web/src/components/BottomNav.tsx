import { motion } from 'framer-motion';
import { LayoutDashboard, Plus, Search, Shapes, Sparkles } from 'lucide-react';
import { useStore, type Tab } from '@/state/store';

/** Phone navigation: thumb-reach tabs, the add button in the middle, and search. */
export function BottomNav() {
  const s = useStore();
  const anomalies = s.insights?.anomalies.length || 0;
  const item = (t: Tab, label: string, Icon: typeof Search, badge = 0) => {
    const on = s.tab === t;
    return (
      <button onClick={() => { s.setTab(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-current={on ? 'page' : undefined}
        className={`relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${on ? 'font-semibold text-violet-glow' : 'text-white/40'}`}>
        {on && <motion.span layoutId="bn-on" className="absolute top-[6px] h-8 w-14 rounded-xl border border-violet-glow/20 bg-violet-glow/10" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
        <span className="relative z-[1]">
          <Icon size={22} strokeWidth={on ? 2.2 : 1.7} />
          {badge > 0 && <span className="absolute -end-2.5 -top-1.5 rounded-full bg-violet-glow px-1 text-[9px] font-bold leading-[14px] text-white">{badge}</span>}
        </span>
        <span className="relative">{label}</span>
      </button>
    );
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[#0c0c0e]/95 pb-[var(--sab)] backdrop-blur-md md:hidden" aria-label="ניווט">
      <div className="mx-auto flex max-w-md items-stretch px-2">
        {item('main', 'סקירה', LayoutDashboard)}
        {item('cats', 'קטגוריות', Shapes)}
        <div className="flex flex-1 items-center justify-center">
          <button onClick={() => s.openSheet('add')} aria-label="הוספת הוצאה"
            className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-glow to-violet-deep text-white shadow-[0_0_25px_rgba(168,85,247,0.45)] active:scale-95">
            <Plus size={24} strokeWidth={2.6} />
          </button>
        </div>
        {item('insights', 'תובנות', Sparkles, anomalies)}
        <button onClick={() => s.setPaletteOpen(true)} className="flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 text-[11px] text-white/45">
          <Search size={22} strokeWidth={1.7} />חיפוש
        </button>
      </div>
    </nav>
  );
}
