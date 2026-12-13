import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, CornerDownLeft, FileDown, LayoutDashboard, ListTree, Plus, RefreshCw, Repeat, Search, Shapes, Sparkles, Store, User, Users } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '@/state/store';
import { aggregateByMerchant, exportCSV, matchesToken, tokenize } from '@/lib/data';
import { fmt, fmt0, fmtDateShort } from '@/lib/format';

interface Cmd { id: string; group: string; label: string; hint?: string; icon: ReactNode; run: () => void; keywords?: string }

/** Ctrl/⌘+K: one box to jump anywhere, run any action, or find any charge. */
export function CommandPalette() {
  const s = useStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [vh, setVh] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const open = s.paletteOpen;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); s.setPaletteOpen(!open); }
      else if (e.key === '/' && !open && !(e.target as HTMLElement).closest('input,textarea,select')) { e.preventDefault(); s.setPaletteOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, s]);

  // Keep the panel above the on-screen keyboard.
  useEffect(() => {
    if (!open) return;
    setQ(''); setSel(0);
    setTimeout(() => input.current?.focus(), 30);
    const vv = window.visualViewport;
    const on = () => setVh(vv ? vv.height : null);
    on();
    vv?.addEventListener('resize', on);
    document.body.style.overflow = 'hidden';
    return () => { vv?.removeEventListener('resize', on); document.body.style.overflow = ''; };
  }, [open]);

  const close = () => s.setPaletteOpen(false);
  const goto = (fn: () => void) => () => { close(); setTimeout(fn, 60); };

  const items = useMemo<Cmd[]>(() => {
    if (!open) return [];
    const toks = tokenize(q);
    const actions: Cmd[] = [
      { id: 'a-add', group: 'פעולות', label: 'הוספת הוצאה', icon: <Plus size={17} />, run: goto(() => s.openSheet('add')), keywords: 'add expense manual מזומן ביט' },
      { id: 'a-sync', group: 'פעולות', label: 'סנכרון מ-MAX', icon: <RefreshCw size={17} />, run: goto(() => s.openSheet('sync')), keywords: 'sync' },
      { id: 'a-rec', group: 'פעולות', label: 'הוצאות קבועות', icon: <Repeat size={17} />, run: goto(() => s.openSheet('recurring')), keywords: 'recurring קבוע מנוי' },
      { id: 'a-mer', group: 'פעולות', label: 'קטגוריה לפי סוחר', icon: <ListTree size={17} />, run: goto(() => s.openSheet('merchants')), keywords: 'rules חוק' },
      { id: 'a-csv', group: 'פעולות', label: 'ייצוא CSV', icon: <FileDown size={17} />, run: goto(() => exportCSV(s.base)), keywords: 'export' },
      { id: 'v-main', group: 'מעבר', label: 'סקירה', icon: <LayoutDashboard size={17} />, run: goto(() => s.setTab('main')), keywords: 'overview' },
      { id: 'v-cats', group: 'מעבר', label: 'קטגוריות', icon: <Shapes size={17} />, run: goto(() => s.setTab('cats')), keywords: 'categories' },
      { id: 'v-ins', group: 'מעבר', label: 'תובנות', icon: <Sparkles size={17} />, run: goto(() => s.setTab('insights')), keywords: 'insights anomalies חריגות' },
      { id: 'p-all', group: 'מעבר', label: 'הצג: כולם', icon: <Users size={17} />, run: goto(() => s.setPerson('')), keywords: 'all people' },
      ...s.owners.map(o => ({ id: `p-${o.name}`, group: 'מעבר', label: `הצג: ${o.name}`, icon: <User size={17} />, run: goto(() => s.setPerson(o.name)) })),
    ];
    const match = (c: Cmd) => !toks.length || toks.every(t => `${c.label} ${c.keywords || ''}`.toLowerCase().includes(t));
    if (!toks.length) return actions;

    const cats: Cmd[] = s.categories.filter(c => toks.every(t => c.name.toLowerCase().includes(t))).slice(0, 5).map(c => ({
      id: `c-${c.id}`, group: 'קטגוריות', label: `${c.icon} ${c.name}`, hint: 'סינון', icon: <Shapes size={17} />,
      run: goto(() => { s.setCatFilter(c.name); s.setTab('main'); }),
    }));
    const merchants: Cmd[] = aggregateByMerchant(s.personAll).filter(m => toks.every(t => m.name.toLowerCase().includes(t))).slice(0, 5).map(m => ({
      id: `m-${m.name}`, group: 'סוחרים', label: m.name, hint: `${m.count} חיובים · ₪${fmt0(m.total)}`, icon: <Store size={17} />,
      run: goto(() => { s.setQuery(m.name); s.setCatFilter(''); s.setTab('main'); setTimeout(() => document.getElementById('txn-title')?.scrollIntoView({ behavior: 'smooth' }), 120); }),
    }));
    const txns: Cmd[] = s.personAll.filter(t => toks.every(tok => matchesToken(t, tok))).slice(0, 7).map(t => ({
      id: `t-${t.source}${t.id}`, group: 'עסקאות', label: t.merchant_name || '—',
      hint: `₪${fmt(t.amount)} · ${fmtDateShort(t.purchase_date || t.activity_date)} · ${t.category_name || ''}`, icon: <span className="text-base">{t.category_icon}</span>,
      run: goto(() => { s.setQuery(q); s.setTab('main'); setTimeout(() => document.getElementById('txn-title')?.scrollIntoView({ behavior: 'smooth' }), 120); }),
    }));
    return [...actions.filter(match), ...cats, ...merchants, ...txns];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, open, s.categories, s.personAll, s.owners]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => { list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); items[sel]?.run(); }
    else if (e.key === 'Escape') close();
  };

  let lastGroup = '';
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90]" style={vh ? { height: vh } : undefined}>
          <motion.div className="absolute inset-0 bg-black/65 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
          <motion.div role="dialog" aria-modal="true" aria-label="חיפוש ופעולות"
            initial={{ opacity: 0, y: -16, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: .98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="glass-strong absolute inset-x-3 top-[max(12px,var(--sat))] mx-auto flex max-h-[calc(100%-24px)] max-w-[640px] flex-col overflow-hidden md:top-[12vh] md:max-h-[70vh]">
            <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
              <Search size={19} className="shrink-0 text-violet-soft" />
              <input ref={input} value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} enterKeyHint="go"
                placeholder="חפשו עסקה, סוחר, קטגוריה או פעולה…" aria-label="חיפוש"
                className="min-h-[58px] flex-1 bg-transparent text-[16px] outline-none placeholder:text-white/30" />
              <button onClick={close} className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-white/40">Esc</button>
            </div>
            <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
              {items.map((c, i) => {
                const head = c.group !== lastGroup ? (lastGroup = c.group) : null;
                return (
                  <div key={c.id}>
                    {head && <div className="section-title px-3 pb-1 pt-3">{head}</div>}
                    <button data-i={i} onClick={c.run} onPointerMove={() => setSel(i)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-2xl px-3 text-start transition-colors ${i === sel ? 'bg-violet-glow/20 text-white' : 'text-white/75'}`}>
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${i === sel ? 'bg-violet-glow/30' : 'bg-white/5'}`}>{c.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{c.label}</span>
                        {c.hint && <span className="tabular block truncate text-[11px] text-white/40">{c.hint}</span>}
                      </span>
                      {i === sel && <CornerDownLeft size={15} className="shrink-0 text-white/40" />}
                    </button>
                  </div>
                );
              })}
              {!items.length && <div className="py-12 text-center text-sm text-white/40">לא נמצא דבר עבור „{q}”</div>}
            </div>
            <div className="hidden items-center gap-4 border-t border-white/[0.06] px-4 py-2 text-[10px] text-white/35 md:flex">
              <span>↑↓ ניווט</span><span>Enter בחירה</span><span className="flex items-center gap-1"><ArrowLeft size={10} /> &gt;200 לסכום</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
