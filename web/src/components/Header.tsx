import { Bell, Menu, Plus, RefreshCw, Search } from 'lucide-react';
import { useStore, type Tab } from '@/state/store';
import { Segmented } from './Segmented';
import { MonthDial } from './MonthDial';
import { Logo } from './Logo';

export const TABS: { value: Tab; label: string }[] = [
  { value: 'main', label: 'סקירה' },
  { value: 'cats', label: 'קטגוריות' },
  { value: 'insights', label: 'תובנות' },
];

/**
 * The dashboard's top bar, after the Velara dashboard mock-up (Jiro "AI Budget
 * Tracker Hero – Velara"): the inset search field with its ⌘K hint, the bell,
 * a divider and the purple primary action. Below it: who, and which month.
 */
export function Header() {
  const s = useStore();
  const anomalies = s.insights?.anomalies.length || 0;
  const people = [{ value: '', label: 'כולם' }, ...s.owners.map(o => ({ value: o.name, label: o.name }))];

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/85 pt-[var(--sat)] backdrop-blur-xl">
      <div className="mx-auto max-w-[1320px] px-4 md:px-8">
        <div className="flex items-center gap-3 py-3 md:gap-5 md:py-4">
          <div className="flex shrink-0 items-center gap-2.5 md:hidden">
            <Logo size={32} />
          </div>
          <button onClick={() => s.setPaletteOpen(true)}
            className="hidden min-h-[48px] max-w-[500px] flex-1 items-center gap-4 rounded-2xl border border-white/5 bg-white/[0.03] px-5 text-start shadow-inner transition hover:border-white/10 md:flex">
            <Search size={19} className="text-white/25" />
            <span className="flex-1 text-[14px] text-white/30">חיפוש עסקאות, בתי עסק ופעולות…</span>
            <kbd className="rounded border border-white/10 bg-white/5 px-2 py-1 font-sans text-[10px] font-bold text-white/25">Ctrl K</kbd>
          </button>
          <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto md:hidden">
            <Segmented size="sm" className="w-max" value={s.person} onChange={s.setPerson} options={people} />
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-2 md:gap-4">
            <button onClick={() => s.setTab('insights')} aria-label={`התראות${anomalies ? ` (${anomalies})` : ''}`}
              className="relative hidden h-12 w-12 place-items-center rounded-xl border border-white/5 bg-white/[0.03] text-white/45 transition hover:bg-white/5 hover:text-white md:grid">
              <Bell size={20} />
              {anomalies > 0 && <span className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-violet-glow px-1 text-[10px] font-bold text-white shadow-glow">{anomalies}</span>}
            </button>
            <button onClick={() => s.openSheet('sync')} aria-label="סנכרון"
              className="hidden h-12 items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] px-4 text-[13px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white md:flex">
              <RefreshCw size={16} /> סנכרון
            </button>
            <span className="hidden h-10 w-px bg-white/5 md:block" />
            <button onClick={() => s.openSheet('add')}
              className="hidden items-center gap-2 rounded-xl bg-violet-glow px-5 py-3 text-[13px] font-bold text-white shadow-[0_0_20px_rgba(168,85,247,0.25)] transition hover:brightness-110 md:flex">
              <Plus size={16} /> הוספה
            </button>
            <button onClick={() => s.openSheet('drawer')} aria-label="תפריט" aria-expanded={s.sheet === 'drawer'}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/5 bg-white/[0.03] text-white/70 md:hidden">
              <Menu size={20} />
            </button>
          </div>
        </div>

        <div className="flex items-end gap-6 pb-3">
          <div className="hidden shrink-0 md:block">
            <Segmented size="sm" value={s.person} onChange={s.setPerson} options={people} />
          </div>
          <div className="min-w-0 flex-1"><MonthDial /></div>
        </div>
      </div>
    </header>
  );
}
