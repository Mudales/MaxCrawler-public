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
        className={`relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 text-[11px] ${on ? 'font-semibold text-white' : 'text-white/45'}`}>
        {on && <motion.span layoutId="bn-on" className="absolute top-0 h-[2px] w-10 bg-violet-glow" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
        <span className="relative">
          <Icon size={22} strokeWidth={on ? 2.2 : 1.7} />
          {badge > 0 && <span className="absolute -end-2.5 -top-1.5 rounded-full bg-rose-glow px-1 text-[9px] font-bold leading-[14px] text-ink">{badge}</span>}
        </span>
        {label}
      </button>
    );
  };
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink/95 pb-[var(--sab)] backdrop-blur-md md:hidden" aria-label="ניווט">
      <div className="mx-auto flex max-w-md items-stretch px-2">
        {item('main', 'סקירה', LayoutDashboard)}
        {item('cats', 'קטגוריות', Shapes)}
        <div className="flex flex-1 items-center justify-center">
          <button onClick={() => s.openSheet('add')} aria-label="הוספת הוצאה"
            className="grid h-12 w-12 place-items-center rounded-full bg-violet-glow text-ink active:scale-95">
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
