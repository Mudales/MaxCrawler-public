import { AnimatePresence, motion } from 'framer-motion';
import { CloudOff, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useMemo } from 'react';
import { useStore } from '@/state/store';
import { aggregateByCategory, colorFor } from '@/lib/data';
import { useIsMobile, useOnline } from '@/lib/hooks';
import { Background } from '@/components/Background';
import { Header } from '@/components/Header';
import { Sidebar } from '@/components/Sidebar';
import { BottomNav } from '@/components/BottomNav';
import { Drawer } from '@/components/Drawer';
import { AddSheet, CategoriesSheet, DangerSheet, InstallSheet, MerchantsSheet, RecurringSheet, SyncSheet } from '@/components/sheets';
import { CommandPalette } from '@/components/CommandPalette';
import { Toasts } from '@/components/Toasts';
import { PullToRefresh } from '@/components/PullToRefresh';
import { Logo } from '@/components/Logo';
import { GlowButton } from '@/jiro/GlowButton';
import { Overview } from '@/views/Overview';
import { CategoriesView } from '@/views/CategoriesView';
import { InsightsView, Loader } from '@/views/InsightsView';

export default function App() {
  const s = useStore();
  const mobile = useIsMobile();
  const online = useOnline();

  // Stable colour per category: MAX's colour if it has one, else a palette slot by
  // all-time rank — so a category keeps its colour as filters change.
  const order = useMemo(() => aggregateByCategory(s.txns).map(c => c.name), [s.txns]);
  const colorOf = useCallback((n: string) => colorFor(n, s.categories, order), [s.categories, order]);

  // ← → step through months (newer is to the left, as on the dial), unless typing.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const el = e.target as HTMLElement;
      if (s.sheet || s.paletteOpen || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable) return;
      const i = s.months.indexOf(s.month);
      if (i < 0) return;
      const m = s.months[i + (e.key === 'ArrowLeft' ? 1 : -1)];
      if (m) { e.preventDefault(); s.setMonth(m); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [s]);

  if (s.status !== 'ready') {
    return (
      <>
        <Background />
        <div className="grid min-h-[100dvh] place-items-center p-6 text-center">
          {s.status === 'loading' ? <Loader /> : (
            <div className="max-w-md p-8">
              <div className="mb-5 flex justify-center"><Logo size={64} /></div>
              <h1 className="h-display mb-3 text-3xl">{s.status === 'empty' ? 'עוד אין נתונים' : 'לא ניתן לטעון נתונים'}</h1>
              <p className="mb-6 text-sm leading-relaxed text-white/55">
                {s.status === 'empty' ? 'הריצו סנכרון ראשון כדי למשוך עסקאות מ-MAX, או הוסיפו הוצאה ידנית.' : s.error}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <GlowButton onClick={() => s.openSheet('sync')}><span className="flex items-center gap-2"><RefreshCw size={18} /> סנכרון</span></GlowButton>
              </div>
            </div>
          )}
        </div>
        <SyncSheet /><AddSheet /><Toasts />
      </>
    );
  }

  return (
    <>
      <Background />
      {mobile && <PullToRefresh onRefresh={async () => { await s.reload(); s.loadInsights(true); s.toast('הנתונים רועננו'); }} />}
      <div className="flex min-h-[100dvh]">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Header />
          <AnimatePresence>
            {!online && (
              <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden bg-amber-400/10 text-amber-100">
                <div className="mx-auto flex max-w-[1320px] items-center gap-2 px-4 py-2 text-xs md:px-8">
                  <CloudOff size={14} /> אין חיבור — מוצגים הנתונים האחרונים שנשמרו{s.lastLoaded ? ` (${s.lastLoaded.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })})` : ''}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <main className="mx-auto max-w-[1320px] px-3 pb-[calc(110px+var(--sab))] pt-5 sm:px-4 md:px-8 md:pb-24 md:pt-8">
            <AnimatePresence mode="wait">
              <motion.div key={s.tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .22 }}>
                {s.tab === 'main' && <Overview colorOf={colorOf} />}
                {s.tab === 'cats' && <CategoriesView colorOf={colorOf} />}
                {s.tab === 'insights' && <InsightsView colorOf={colorOf} />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
      <BottomNav />
      <Drawer />
      <SyncSheet /><AddSheet /><RecurringSheet /><MerchantsSheet /><CategoriesSheet /><DangerSheet /><InstallSheet />
      <CommandPalette />
      <Toasts />
    </>
  );
}
