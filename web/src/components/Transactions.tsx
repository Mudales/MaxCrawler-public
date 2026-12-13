import { AnimatePresence, motion, useAnimationControls, type PanInfo } from 'framer-motion';
import { ArrowDownUp, Clock, CreditCard, Pencil, Repeat, SearchIcon, StickyNote, Tag, Trash2, Undo2, X } from 'lucide-react';
import { Fragment } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api/client';
import type { Txn } from '@/api/types';
import { useStore } from '@/state/store';
import { matchesToken, monthsOf, sortTxns, tokenize, type SortKey } from '@/lib/data';
import { fmt, fmt0, fmtDateShort, fmtMonth, MONTH_FULL } from '@/lib/format';
import { useDebounced, useIsMobile } from '@/lib/hooks';
import { CategoryPicker } from './CategoryPicker';
import { ClearChip, SectionHead } from './SectionHead';

const PAGE = 60;

export function useVisibleTxns(day: number | null = null) {
  const s = useStore();
  const [card, setCard] = useState('');
  const [plan, setPlan] = useState('');
  const [sort, setSort] = useState<{ col: SortKey; dir: 1 | -1 }>({ col: 'purchase_date', dir: -1 });
  const q = useDebounced(s.query, 140);
  const toks = useMemo(() => tokenize(q), [q]);
  const rows = useMemo(() => {
    // A query searches the person's whole history, not just the selected month.
    const base = toks.length ? s.personAll : s.base;
    const f = base.filter(t => {
      if (s.catFilter && t.category_name !== s.catFilter) return false;
      if (card && t.card_number !== card) return false;
      if (plan && t.plan_name !== plan) return false;
      if (day && !toks.length && parseInt((t.activity_date || '').slice(8, 10), 10) !== day) return false;
      for (const tok of toks) if (!matchesToken(t, tok)) return false;
      return true;
    });
    return sortTxns(f, sort.col, sort.dir);
  }, [s.base, s.personAll, s.catFilter, card, plan, toks, sort, day]);
  return { rows, toks, card, setCard, plan, setPlan, sort, setSort };
}

export function Transactions({ v, colorOf, day = null, onClearDay }: { v: ReturnType<typeof useVisibleTxns>; colorOf: (n: string) => string; day?: number | null; onClearDay?: () => void }) {
  const s = useStore();
  const mobile = useIsMobile();
  const [limit, setLimit] = useState(PAGE);
  const [picker, setPicker] = useState<Txn | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const { rows, toks } = v;

  useEffect(() => setLimit(PAGE), [rows]);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(e => { if (e[0].isIntersecting) setLimit(l => l + PAGE); }, { rootMargin: '600px' });
    io.observe(el);
    return () => io.disconnect();
  }, [rows.length]);

  const cards = useMemo(() => [...new Set(s.txns.map(t => t.card_number).filter(Boolean))].sort() as string[], [s.txns]);
  const plans = useMemo(() => [...new Set(s.txns.map(t => t.plan_name).filter(Boolean))].sort() as string[], [s.txns]);
  const total = rows.reduce((a, t) => a + (t.amount || 0), 0);
  const grouped = v.sort.col === 'purchase_date';
  const dayTotals = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach(t => { const d = t.purchase_date || t.activity_date || ''; m.set(d, (m.get(d) || 0) + (t.amount || 0)); });
    return m;
  }, [rows]);

  const del = async (t: Txn) => {
    if (!confirm('למחוק את ההוצאה הזו?')) return;
    try { await api.deleteManual(Number(t.id)); await s.reload(); s.toast('ההוצאה נמחקה'); }
    catch (e) { s.toast(`שגיאה: ${(e as Error).message}`, 'err'); }
  };

  const sortOpts: { v: string; l: string }[] = [
    { v: 'purchase_date:-1', l: 'תאריך · חדש' }, { v: 'purchase_date:1', l: 'תאריך · ישן' },
    { v: 'amount:-1', l: 'סכום · גבוה' }, { v: 'amount:1', l: 'סכום · נמוך' },
    { v: 'merchant_name:1', l: 'סוחר · א–ת' }, { v: 'category_name:1', l: 'קטגוריה · א–ת' },
  ];

  return (
    <section aria-labelledby="txn-title" className="scroll-mt-40">
      <SectionHead id="txn-title" title="היומן" note={
        <span className="flex flex-wrap items-center gap-2">
          <span className="tabular">{rows.length.toLocaleString('he-IL')} עסקאות · ₪{fmt(total)}</span>
          {s.catFilter && <ClearChip label={s.catFilter} onClear={() => s.setCatFilter('')} />}
          {day && onClearDay && !toks.length && <ClearChip label={`יום ${day}`} onClear={onClearDay} />}
        </span>} />
      <div className="mb-3 grid gap-2 md:grid-cols-[1fr_auto_auto_auto]">
        <label className="relative block">
          <SearchIcon size={17} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-white/30" />
          <input className="field ps-11" value={s.query} onChange={e => s.setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && s.setQuery('')} enterKeyHint="search"
            placeholder="חיפוש: סוחר, הערה, קטגוריה, >200…" aria-label="חיפוש עסקאות" />
          {s.query && <button onClick={() => s.setQuery('')} aria-label="ניקוי" className="absolute end-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-xl text-white/40 hover:text-white"><X size={16} /></button>}
        </label>
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 md:contents">
          <Select value={s.catFilter} onChange={s.setCatFilter} label="קטגוריה"
            options={[{ v: '', l: 'כל הקטגוריות' }, ...s.categories.map(c => ({ v: c.name, l: `${c.icon} ${c.name}` }))]} />
          <Select value={v.card} onChange={v.setCard} label="כרטיס" icon={<CreditCard size={14} />}
            options={[{ v: '', l: 'כל הכרטיסים' }, ...cards.map(c => ({ v: c, l: `•••• ${c}` })), ...plans.map(p => ({ v: `plan:${p}`, l: `תוכנית: ${p}` }))]}
            onPick={val => { if (val.startsWith('plan:')) { v.setCard(''); v.setPlan(val.slice(5)); } else { v.setPlan(''); v.setCard(val); } }}
            shown={v.plan ? `plan:${v.plan}` : v.card} />
          <Select value={`${v.sort.col}:${v.sort.dir}`} label="מיון" icon={<ArrowDownUp size={14} />}
            onChange={val => { const [c, d] = val.split(':'); v.setSort({ col: c as SortKey, dir: Number(d) as 1 | -1 }); }} options={sortOpts} />
        </div>
      </div>

      {toks.length > 0 && <SearchSummary rows={rows} />}

      {!mobile && (
        <div className="grid grid-cols-[92px_1.6fr_110px_1.2fr_1fr_80px_40px] gap-3 px-3 pb-1 text-xs text-white/35">
          {[['purchase_date', 'תאריך'], ['merchant_name', 'סוחר'], ['amount', 'סכום'], ['category_name', 'קטגוריה']].map(([k, l]) => (
            <button key={k} className="text-start hover:text-white/70" onClick={() => v.setSort(p => ({ col: k as SortKey, dir: p.col === k ? (p.dir * -1) as 1 | -1 : -1 }))}>
              {l}{v.sort.col === k ? (v.sort.dir > 0 ? ' ▲' : ' ▼') : ''}
            </button>
          ))}
          <span>הערה</span><span>שם</span><span />
        </div>
      )}

      <div>
        {rows.slice(0, limit).map((t, i, arr) => {
          const d = t.purchase_date || t.activity_date || '';
          const head = grouped && (i === 0 || d !== (arr[i - 1].purchase_date || arr[i - 1].activity_date || ''));
          const row = mobile
            ? <TxnCard t={t} toks={toks} color={colorOf(t.category_name || '')} onCat={() => setPicker(t)} onDelete={() => del(t)} />
            : <TxnRow t={t} toks={toks} color={colorOf(t.category_name || '')} onCat={() => setPicker(t)} onDelete={() => del(t)} />;
          return (
            <Fragment key={`${t.source}${t.id}`}>
              {head && <DayHead date={d} total={dayTotals.get(d) || 0} />}
              {row}
            </Fragment>
          );
        })}
      </div>
      {!rows.length && <div className="py-14 text-center text-sm text-white/40">אין עסקאות שמתאימות לסינון</div>}
      {limit < rows.length && <div ref={sentinel} className="py-6 text-center text-xs text-white/30">טוען עוד…</div>}

      <CategoryPicker txn={picker} onClose={() => setPicker(null)} />
    </section>
  );
}

function Select({ value, onChange, options, label, icon, onPick, shown }: {
  value: string; onChange: (v: string) => void; options: { v: string; l: string }[]; label: string;
  icon?: React.ReactNode; onPick?: (v: string) => void; shown?: string;
}) {
  return (
    <label className="relative flex min-w-[150px] shrink-0 items-center">
      {icon && <span className="pointer-events-none absolute start-3.5 text-white/35">{icon}</span>}
      <select aria-label={label} value={shown ?? value} onChange={e => (onPick || onChange)(e.target.value)}
        className={`field min-h-[44px] cursor-pointer appearance-none py-2.5 pe-8 ${icon ? 'ps-9' : ''}`}>
        {options.map(o => <option key={o.v} value={o.v} className="bg-ink-800">{o.l}</option>)}
      </select>
      <span className="pointer-events-none absolute end-3.5 text-[10px] text-white/35">▼</span>
    </label>
  );
}

function SearchSummary({ rows }: { rows: Txn[] }) {
  if (!rows.length) return <div className="mb-3 py-2 text-[13px] text-white/50">לא נמצאו תוצאות · החיפוש חל על כל ההיסטוריה</div>;
  const total = rows.reduce((a, t) => a + (t.amount || 0), 0);
  const months = monthsOf(rows);
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
      className="mb-3 flex flex-wrap gap-x-4 gap-y-1 border-s-2 border-violet-glow ps-4 py-2 text-[13px] text-white/70">
      <span><b className="text-white">₪{fmt0(total)}</b> ב־{rows.length} עסקאות</span>
      <span>ממוצע ₪{fmt0(total / rows.length)}</span>
      {months.length > 1 && <span>{months.length} חודשים · ₪{fmt0(total / months.length)} לחודש</span>}
      <span className="text-white/40">{fmtMonth(months[0])} – {fmtMonth(months[months.length - 1])} · כל ההיסטוריה</span>
    </motion.div>
  );
}

/** Highlight query hits. Text is rendered as React children, never as HTML. */
function Hi({ text, toks }: { text: string; toks: string[] }) {
  const words = toks.filter(t => !/^[<>]/.test(t));
  if (!words.length || !text) return <>{text}</>;
  const re = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return <>{text.split(re).map((p, i) => i % 2 ? <mark key={i}>{p}</mark> : p)}</>;
}

function SourceIcon({ t }: { t: Txn }) {
  if (t.recurring_id) return <span title="הוצאה קבועה"><Repeat size={14} className="text-cyan-glow" /></span>;
  if (t.source === 'manual') return <span title="הוצאה ידנית"><Pencil size={13} className="text-amber-300/80" /></span>;
  return <span title="MAX"><CreditCard size={14} className="text-white/30" /></span>;
}

function Flags({ t }: { t: Txn }) {
  return <>
    {t.status === 'pending' && <span className="chip !py-0 !text-[10px] border-amber-300/30 text-amber-200"><Clock size={10} /> ממתין לחיוב</span>}
    {t.txn_type === 'refund' && <span className="chip !py-0 !text-[10px] border-moss/30 text-moss"><Undo2 size={10} /> זיכוי</span>}
    {(t.installments || 0) > 1 && <span className="chip !py-0 !text-[10px]">{t.installments} תשלומים</span>}
  </>;
}

function CatBadge({ t, color, toks, onClick }: { t: Txn; color: string; toks: string[]; onClick: () => void }) {
  return (
    <button onClick={onClick} title="שינוי קטגוריה"
      className="group/c inline-flex min-h-[32px] max-w-full items-center gap-2 truncate text-[13px] text-white/75 hover:text-white">
      <i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />
      <span className="truncate underline decoration-white/15 decoration-dashed underline-offset-4 group-hover/c:decoration-white/60"><Hi text={t.category_name || '—'} toks={toks} /></span>
    </button>
  );
}

const WEEKDAY = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
function DayHead({ date, total }: { date: string; total: number }) {
  const [y, m, d] = date.split('-').map(Number);
  const wd = y ? WEEKDAY[new Date(y, m - 1, d).getDay()] : '';
  return (
    <div className="flex items-baseline justify-between gap-3 px-1 pb-1.5 pt-7 md:px-3">
      <span className="text-[13px] font-semibold text-white/80">{wd ? `יום ${wd}, ${d} ב${MONTH_FULL[m]}` : '—'}</span>
      <span className="font-display text-[15px] font-bold text-white/60">₪{fmt0(total)}</span>
    </div>
  );
}

function NoteField({ t, toks, compact }: { t: Txn; toks: string[]; compact?: boolean }) {
  const s = useStore();
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(t.note || '');
  useEffect(() => setVal(t.note || ''), [t.note]);
  const save = async () => {
    setEditing(false);
    const note = val.trim();
    if (note === (t.note || '')) return;
    try { await api.setTxnNote(t.id, t.source, note); t.note = note; s.toast('ההערה נשמרה'); await s.reload(); }
    catch (e) { s.toast(`שגיאה: ${(e as Error).message}`, 'err'); }
  };
  if (editing) return (
    <input autoFocus className="field !min-h-0 !rounded-xl !py-1.5 !text-sm" value={val} placeholder="הוסף הערה…"
      onChange={e => setVal(e.target.value)} onBlur={save}
      onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setVal(t.note || ''); setEditing(false); } }} />
  );
  return (
    <button onClick={() => setEditing(true)} className={`group flex min-h-[32px] max-w-full items-center gap-1.5 truncate rounded-lg px-1.5 text-start text-xs ${t.note ? 'text-white/65' : 'text-white/25 hover:text-white/50'}`}>
      <StickyNote size={12} className="shrink-0 opacity-60" />
      <span className="truncate">{t.note ? <Hi text={t.note} toks={toks} /> : compact ? 'הערה' : 'הוסף הערה'}</span>
    </button>
  );
}

function TxnRow({ t, toks, color, onCat, onDelete }: { t: Txn; toks: string[]; color: string; onCat: () => void; onDelete: () => void }) {
  return (
    <div className="group grid grid-cols-[92px_1.6fr_110px_1.2fr_1fr_80px_40px] items-center gap-3 border-b border-white/[0.06] px-3 py-2.5 text-[15px] transition-colors hover:bg-white/[0.03]">
      <span className="tabular text-xs text-white/45">{t.purchase_date || t.activity_date || '—'}</span>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <SourceIcon t={t} />
          <span className="truncate font-medium"><Hi text={t.merchant_name || '—'} toks={toks} /></span>
        </div>
        <div className="mt-0.5 flex flex-wrap gap-1"><Flags t={t} /></div>
      </div>
      <span className={`font-display text-[17px] font-bold ${(t.amount || 0) < 0 ? 'text-moss' : ''}`}>₪{fmt(t.amount)}</span>
      <div className="min-w-0"><CatBadge t={t} color={color} toks={toks} onClick={onCat} /></div>
      <div className="min-w-0"><NoteField t={t} toks={toks} /></div>
      <span className="truncate text-xs text-white/50">{t.account_owner || '—'}</span>
      <span>{t.source === 'manual' && (
        <button onClick={onDelete} aria-label="מחיקה" className="grid h-9 w-9 place-items-center rounded-xl text-white/30 opacity-0 transition hover:bg-rose-glow/10 hover:text-rose-glow focus:opacity-100 group-hover:opacity-100">
          <Trash2 size={16} />
        </button>
      )}</span>
    </div>
  );
}

/** Phone row. Swipe it left to reveal category / delete actions on the right edge. */
function TxnCard({ t, toks, color, onCat, onDelete }: { t: Txn; toks: string[]; color: string; onCat: () => void; onDelete: () => void }) {
  const ctrl = useAnimationControls();
  const [open, setOpen] = useState(false);
  const W = t.source === 'manual' ? 136 : 68;
  const snap = (o: boolean) => { setOpen(o); ctrl.start({ x: o ? -W : 0, transition: { type: 'spring', stiffness: 500, damping: 40 } }); };
  const onEnd = (_: unknown, i: PanInfo) => snap(i.offset.x < -W / 2 || i.velocity.x < -400);

  return (
    <div className="relative overflow-hidden">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-y-0 right-0 flex items-stretch">
            <button onClick={() => { snap(false); onCat(); }} className="flex w-[68px] flex-col items-center justify-center gap-1 bg-violet-glow text-[11px] text-ink font-semibold"><Tag size={18} />קטגוריה</button>
            {t.source === 'manual' && <button onClick={() => { snap(false); onDelete(); }} className="flex w-[68px] flex-col items-center justify-center gap-1 bg-rose-glow text-[11px] text-ink font-semibold"><Trash2 size={18} />מחיקה</button>}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div drag="x" dragDirectionLock dragConstraints={{ left: -W, right: 0 }} dragElastic={0.08} onDragEnd={onEnd} animate={ctrl}
        className="relative border-b border-white/[0.07] bg-ink-800 px-1 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <SourceIcon t={t} />
              <span className="truncate text-[15px] font-medium"><Hi text={t.merchant_name || '—'} toks={toks} /></span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/45">
              <span className="tabular">{fmtDateShort(t.purchase_date || t.activity_date)}</span>
              <span>· {t.account_owner || '—'}</span>
              <Flags t={t} />
            </div>
          </div>
          <span className={`shrink-0 font-display text-[19px] font-bold ${(t.amount || 0) < 0 ? 'text-moss' : ''}`}>₪{fmt(t.amount)}</span>
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0"><CatBadge t={t} color={color} toks={toks} onClick={onCat} /></div>
          <div className="min-w-0 max-w-[50%]"><NoteField t={t} toks={toks} compact /></div>
        </div>
      </motion.div>
    </div>
  );
}
