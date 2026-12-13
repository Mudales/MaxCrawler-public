import { motion } from 'framer-motion';
import { LayoutGrid, ListTree, PieChart, Repeat, Settings, Sparkles, TrendingUp } from 'lucide-react';
import { useStore, type SheetName, type Tab } from '@/state/store';

/**
 * Desktop icon rail from the Velara dashboard (Jiro "AI Budget Tracker Hero –
 * Velara"): the glowing gradient logo tile, then one icon per view, the active one
 * tinted purple. Sheets that are views of their own sit below a gap.
 */
export function Sidebar() {
  const s = useStore();
  const anomalies = s.insights?.anomalies.length || 0;
  const tabs: { t: Tab; label: string; Icon: typeof LayoutGrid; badge?: number }[] = [
    { t: 'main', label: 'סקירה', Icon: LayoutGrid },
    { t: 'cats', label: 'קטגוריות', Icon: PieChart },
    { t: 'insights', label: 'תובנות', Icon: Sparkles, badge: anomalies },
  ];
  const sheets: { n: SheetName; label: string; Icon: typeof LayoutGrid }[] = [
    { n: 'merchants', label: 'קטגוריה לפי סוחר', Icon: ListTree },
    { n: 'recurring', label: 'הוצאות קבועות', Icon: Repeat },
  ];
  return (
    <aside className="sticky top-0 hidden h-[100dvh] w-[84px] shrink-0 flex-col items-center border-e border-white/5 bg-white/[0.02] py-8 md:flex" aria-label="ניווט">
      <motion.button whileHover={{ rotate: -5, scale: 1.1 }} onClick={() => { s.setTab('main'); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-label="MaxCrawler"
        className="mb-12 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-glow to-violet-deep text-white shadow-[0_0_25px_rgba(168,85,247,0.4)]">
        <TrendingUp size={24} />
      </motion.button>
      <nav className="flex flex-col gap-6" role="tablist" aria-orientation="vertical">
        {tabs.map(({ t, label, Icon, badge }) => {
          const on = s.tab === t;
          return (
            <motion.button key={t} role="tab" aria-selected={on} aria-label={label} title={label} whileHover={{ scale: 1.1 }}
              onClick={() => { s.setTab(t); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${on ? 'border border-violet-glow/20 bg-violet-glow/10 text-violet-glow shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'text-white/25 hover:bg-white/5 hover:text-white/70'}`}>
              <Icon size={22} />
              {!!badge && <span className="absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-violet-glow px-1 text-[10px] font-bold text-white">{badge}</span>}
            </motion.button>
          );
        })}
        <span className="mx-auto my-1 h-px w-6 bg-white/10" />
        {sheets.map(({ n, label, Icon }) => (
          <motion.button key={n} aria-label={label} title={label} whileHover={{ scale: 1.1 }} onClick={() => s.openSheet(n)}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-white/25 transition-colors hover:bg-white/5 hover:text-white/70">
            <Icon size={21} />
          </motion.button>
        ))}
      </nav>
      <motion.button whileHover={{ rotate: 30 }} onClick={() => s.openSheet('drawer')} aria-label="תפריט" aria-expanded={s.sheet === 'drawer'} title="תפריט"
        className="mt-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-white/40 transition-colors hover:text-white">
        <Settings size={20} />
      </motion.button>
    </aside>
  );
}
