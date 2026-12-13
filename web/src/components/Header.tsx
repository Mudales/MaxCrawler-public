import { Menu, RefreshCw, Search } from 'lucide-react';
import { LightBeamButton } from '@/jiro/LightBeamButton';
import { useStore, type Tab } from '@/state/store';
import { Segmented } from './Segmented';
import { MonthDial } from './MonthDial';
import { Logo } from './Logo';

export const TABS: { value: Tab; label: string }[] = [
  { value: 'main', label: 'סקירה' },
  { value: 'cats', label: 'קטגוריות' },
  { value: 'insights', label: 'תובנות' },
];

export function Header() {
  const s = useStore();
  const anomalies = s.insights?.anomalies.length || 0;
  const people = [{ value: '', label: 'כולם' }, ...s.owners.map(o => ({ value: o.name, label: o.name }))];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 pt-[var(--sat)] backdrop-blur-md">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="flex items-center gap-4 py-2.5 md:gap-6">
          <div className="flex shrink-0 items-center gap-2.5">
            <Logo size={30} />
            <span className="hidden font-display text-[22px] font-bold leading-none sm:inline">MaxCrawler</span>
          </div>
          <span className="hidden h-6 w-px bg-white/15 md:block" />
          <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
            <Segmented size="sm" className="w-max" value={s.person} onChange={s.setPerson} options={people} />
          </div>

          <button onClick={() => s.setPaletteOpen(true)}
            className="hidden min-h-[40px] items-center gap-2 rounded-lg border border-white/10 pe-2 ps-3 text-sm text-white/45 transition hover:border-white/30 hover:text-white/80 lg:flex">
            <Search size={15} /> חיפוש ופעולות
            <kbd className="rounded border border-white/10 px-1.5 py-0.5 font-sans text-[10px]">Ctrl K</kbd>
          </button>
          <button onClick={() => s.setPaletteOpen(true)} aria-label="חיפוש" className="hidden h-11 w-11 place-items-center rounded-lg text-white/70 hover:bg-white/5 md:grid lg:hidden">
            <Search size={20} />
          </button>
          <div className="hidden md:block">
            <LightBeamButton onClick={() => s.openSheet('sync')} className="!px-4 !py-2 !text-sm">
              <span className="flex items-center gap-2 font-sans"><RefreshCw size={14} /> סנכרון</span>
            </LightBeamButton>
          </div>
          <button onClick={() => s.openSheet('drawer')} aria-label="תפריט" aria-expanded={s.sheet === 'drawer'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-white/80 hover:bg-white/[0.06]">
            <Menu size={21} />
          </button>
        </div>

        <div className="flex items-end gap-8 pb-2">
          <Segmented display className="hidden md:flex" value={s.tab} onChange={s.setTab}
            options={TABS.map(t => ({
              ...t,
              badge: t.value === 'insights' && anomalies ? <span className="rounded-full bg-rose-glow px-1.5 font-sans text-[11px] font-bold leading-[18px] text-ink">{anomalies}</span> : undefined,
            }))} />
          <div className="min-w-0 flex-1"><MonthDial /></div>
        </div>
      </div>
    </header>
  );
}
