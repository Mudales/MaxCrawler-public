import { Menu, RefreshCw, Search } from 'lucide-react';
import { LightBeamButton } from '@/jiro/LightBeamButton';
import { useStore, type Tab } from '@/state/store';
import { Segmented } from './Segmented';
import { MonthStrip } from './MonthStrip';
import { Logo } from './Logo';
import { fmtDateShort } from '@/lib/format';

export const TABS: { value: Tab; label: string }[] = [
  { value: 'main', label: 'סקירה' },
  { value: 'cats', label: 'קטגוריות' },
  { value: 'insights', label: 'תובנות' },
];

export function Header() {
  const s = useStore();
  const anomalies = s.insights?.anomalies.length || 0;
  const dates = s.base.map(t => t.activity_date).filter(Boolean).sort() as string[];
  const people = [{ value: '', label: 'כולם' }, ...s.owners.map(o => ({ value: o.name, label: o.name }))];

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink/70 pt-[var(--sat)] backdrop-blur-2xl">
      <div className="mx-auto max-w-[1320px] px-4 md:px-8">
        <div className="flex items-center gap-3 py-3">
          <Logo />
          <div className="hidden min-w-0 flex-1 md:block">
            <h1 className="bg-gradient-to-l from-white via-violet-soft to-cyan-glow bg-clip-text text-[17px] font-bold leading-tight text-transparent md:text-xl">
              MaxCrawler
            </h1>
            <p className="truncate text-[11px] text-white/40">
              {dates.length ? `${fmtDateShort(dates[0])} — ${fmtDateShort(dates[dates.length - 1])} · ${s.base.length} עסקאות` : 'אין נתונים'}
            </p>
          </div>

          <Segmented className="hidden md:flex" value={s.person} onChange={s.setPerson} options={people} />
          <div className="no-scrollbar min-w-0 flex-1 overflow-x-auto md:hidden">
            <Segmented size="sm" className="w-max" value={s.person} onChange={s.setPerson} options={people} />
          </div>

          <button onClick={() => s.setPaletteOpen(true)}
            className="hidden min-h-[44px] items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] pe-2 ps-4 text-sm text-white/40 transition hover:border-violet-glow/40 hover:text-white/70 lg:flex">
            <Search size={16} /> חיפוש ופעולות…
            <kbd className="rounded-lg border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
          </button>
          <button onClick={() => s.setPaletteOpen(true)} aria-label="חיפוש" className="hidden h-11 w-11 place-items-center rounded-2xl text-white/70 hover:bg-white/5 md:grid lg:hidden">
            <Search size={20} />
          </button>

          <div className="hidden md:block">
            <LightBeamButton onClick={() => s.openSheet('sync')} className="!px-5 !py-2.5 !text-sm">
              <span className="flex items-center gap-2 font-sans"><RefreshCw size={15} /> סנכרון</span>
            </LightBeamButton>
          </div>

          <button onClick={() => s.openSheet('drawer')} aria-label="תפריט" aria-expanded={s.sheet === 'drawer'}
            className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/80 hover:bg-white/[0.08]">
            <Menu size={20} />
          </button>
        </div>

        <div className="flex items-center gap-4 pb-2 md:pb-3">
          <div className="min-w-0 flex-1"><MonthStrip /></div>
          <Segmented className="hidden md:flex" value={s.tab} onChange={s.setTab}
            options={TABS.map(t => ({
              ...t,
              badge: t.value === 'insights' && anomalies ? <span className="rounded-full bg-rose-glow/90 px-1.5 text-[10px] font-bold leading-4 text-white">{anomalies}</span> : undefined,
            }))} />
        </div>
      </div>
    </header>
  );
}
