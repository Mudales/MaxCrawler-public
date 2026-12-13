import { Loader2, Pause, Play, Plus, Share, SquarePlus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api/client';
import type { Merchant, Recurring, Stats } from '@/api/types';
import { useStore } from '@/state/store';
import { fmt, fmt0, todayISO } from '@/lib/format';
import { canPrompt, isIOS, promptInstall } from '@/lib/install';
import { Sheet } from './Sheet';

const err = (e: unknown) => (e as Error).message || 'שגיאה';

// ── sync ─────────────────────────────────────────────────────────────────────
export function SyncSheet() {
  const s = useStore();
  const [months, setMonths] = useState(6);
  const [owner, setOwner] = useState('');
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const logRef = useRef<HTMLPreElement>(null);
  useEffect(() => { logRef.current?.scrollTo({ top: 1e6 }); }, [log]);

  const run = async () => {
    setBusy(true); setLog('מתחבר ל-MAX…\n');
    try {
      const r = await api.sync(months, owner);
      setLog(r.log || 'הסתיים');
      if (r.ok) { await s.reload(); s.toast('הסנכרון הסתיים'); }
      else s.toast('הסנכרון נכשל — ראו יומן', 'err');
    } catch (e) { setLog(l => l + `\nשגיאה: ${err(e)}`); }
    finally { setBusy(false); }
  };

  const opts = [[1, 'חודש אחרון'], [3, '3 חודשים'], [6, '6 חודשים'], [12, 'שנה'], [24, 'שנתיים'], [36, '3 שנים'], [48, '4 שנים'], [60, '5 שנים']] as const;
  return (
    <Sheet open={s.sheet === 'sync'} onClose={s.closeSheet} title="סנכרון מ-MAX" subtitle="משיכת עסקאות עם פרטי ההתחברות שבקובץ ‎.env"
      footer={<button className="btn-primary w-full" disabled={busy} onClick={run}>{busy ? <><Loader2 size={16} className="animate-spin" /> מסנכרן…</> : 'סנכרון'}</button>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label><span className="label">טווח</span>
          <select className="field" value={months} onChange={e => setMonths(Number(e.target.value))}>
            {opts.map(([v, l]) => <option key={v} value={v} className="bg-ink-800">{l}</option>)}
          </select></label>
        <label><span className="label">חשבון</span>
          <select className="field" value={owner} onChange={e => setOwner(e.target.value)}>
            <option value="" className="bg-ink-800">כל החשבונות</option>
            {s.owners.map(o => <option key={o.name} value={o.name} className="bg-ink-800">{o.name}</option>)}
          </select></label>
      </div>
      <pre ref={logRef} dir="ltr" className="mt-4 h-48 overflow-auto whitespace-pre-wrap rounded-2xl border border-white/[0.06] bg-black/50 p-3 font-mono text-[11px] leading-relaxed text-emerald-200/80">
        {log || 'ממתין…'}{busy && <span className="animate-pulse">▍</span>}
      </pre>
    </Sheet>
  );
}

// ── add expense ──────────────────────────────────────────────────────────────
const SOURCES = [['מזומן', '💵 מזומן'], ['העברה', '🏦 העברה בנקאית'], ['ביט', '📲 ביט / פייבוקס'], ['אחר', '📦 אחר']] as const;

export function AddSheet() {
  const s = useStore();
  const open = s.sheet === 'add';
  const cats = s.categories.filter(c => c.active !== 0);
  const [f, setF] = useState({ date: todayISO(), amount: '', merchant: '', cat: 0, owner: '', source: 'מזומן', note: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) { setF(x => ({ ...x, date: todayISO(), amount: '', merchant: '', note: '', cat: x.cat || cats[0]?.id || 0, owner: x.owner || s.person || s.owners[0]?.name || '' })); setError(''); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const submit = async () => {
    const amount = parseFloat(f.amount);
    if (!f.date || !amount || !f.merchant.trim()) { setError('יש למלא תאריך, סכום ושם סוחר'); return; }
    setBusy(true);
    try {
      const r = await api.addManual({ activity_date: f.date, merchant_name: `${f.merchant.trim()} (${f.source})`, amount, category_id: f.cat, account_owner: f.owner, note: f.note.trim() });
      if (!r.ok) throw new Error(r.error);
      s.closeSheet(); await s.reload(); s.toast(`נוספה הוצאה של ₪${fmt(amount)}`);
    } catch (e) { setError(`שגיאה: ${err(e)}`); }
    finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} title="הוספת הוצאה" subtitle="מזומן, ביט, העברה — כל מה שהכרטיס לא רואה"
      footer={<button className="btn-primary w-full" disabled={busy} onClick={submit}>{busy ? 'שומר…' : 'הוספה'}</button>}>
      <div className="space-y-3">
        <div className="relative">
          <span className="pointer-events-none absolute start-5 top-1/2 -translate-y-1/2 text-2xl text-white/40">₪</span>
          <input data-autofocus className="field !py-4 ps-12 text-3xl font-bold tabular" inputMode="decimal" placeholder="0" value={f.amount}
            onChange={e => setF({ ...f, amount: e.target.value.replace(/[^\d.]/g, '') })} aria-label="סכום" />
        </div>
        <label className="block"><span className="label">סוחר / תיאור</span>
          <input className="field" value={f.merchant} onChange={e => setF({ ...f, merchant: e.target.value })} placeholder="למשל: שוק הכרמל" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">תאריך</span><input type="date" className="field" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
          <label><span className="label">אמצעי תשלום</span>
            <select className="field" value={f.source} onChange={e => setF({ ...f, source: e.target.value })}>
              {SOURCES.map(([v, l]) => <option key={v} value={v} className="bg-ink-800">{l}</option>)}
            </select></label>
        </div>
        <div><span className="label">קטגוריה</span>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
            {cats.map(c => (
              <button key={c.id} onClick={() => setF({ ...f, cat: c.id })} aria-pressed={f.cat === c.id}
                className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl border px-3 text-sm transition ${f.cat === c.id ? 'border-violet-glow/60 bg-violet-glow/20 text-white' : 'border-white/10 bg-white/[0.03] text-white/65'}`}>
                {c.icon} {c.name}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label><span className="label">שם</span>
            <select className="field" value={f.owner} onChange={e => setF({ ...f, owner: e.target.value })}>
              {s.owners.map(o => <option key={o.name} value={o.name} className="bg-ink-800">{o.name}</option>)}
            </select></label>
          <label><span className="label">הערה</span><input className="field" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} placeholder="אופציונלי" /></label>
        </div>
        {error && <p className="text-sm text-rose-glow">{error}</p>}
      </div>
    </Sheet>
  );
}

// ── recurring ────────────────────────────────────────────────────────────────
export function RecurringSheet() {
  const s = useStore();
  const open = s.sheet === 'recurring';
  const [list, setList] = useState<Recurring[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const cats = s.categories.filter(c => c.active !== 0);
  const blank = () => ({ merchant: '', amount: '', day: 1, cat: cats[0]?.id || 0, owner: s.owners[0]?.name || '', start: todayISO().slice(0, 7), end: '', note: '' });
  const [f, setF] = useState(blank);

  const load = () => api.recurring().then(setList).catch(e => setError(err(e)));
  useEffect(() => { if (open) { load(); setAdding(false); setError(''); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [open]);

  const act = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); await load(); await s.reload(); s.toast(msg); } catch (e) { s.toast(err(e), 'err'); }
  };
  const submit = async () => {
    const amount = parseFloat(f.amount);
    if (!f.merchant.trim() || isNaN(amount) || !f.start) { setError('נא למלא שם, סכום ותאריך התחלה'); return; }
    setError('');
    await act(async () => {
      const r = await api.addRecurring({ merchant_name: f.merchant.trim(), amount, category_id: f.cat, account_owner: f.owner, note: f.note.trim(), day_of_month: f.day, start_ym: f.start, end_ym: f.end });
      if (!r.ok) throw new Error(r.error);
    }, 'הוצאה קבועה נוספה');
    setF(blank()); setAdding(false);
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} title="הוצאות קבועות" subtitle="שכר דירה, מנויים, ועד בית — נרשמות אוטומטית כל חודש" wide>
      {!list ? <div className="py-10 text-center text-white/40"><Loader2 className="mx-auto animate-spin" /></div> : (
        <ul className="space-y-2">
          {!list.length && <li className="py-6 text-center text-sm text-white/40">אין הוצאות קבועות מוגדרות</li>}
          {list.map(r => {
            const cat = s.categories.find(c => c.id === r.category_id);
            const active = r.active === 1;
            return (
              <li key={r.id} className={`flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3 ${active ? '' : 'opacity-55'}`}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 text-lg">{cat?.icon || '📦'}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{r.merchant_name} <span className="text-xs font-normal text-white/40">· יום {r.day_of_month}</span></div>
                  <div className="truncate text-[11px] text-white/45">₪{fmt(r.amount)} · {cat?.name || 'אחר'} · {r.account_owner || '—'}{r.start_ym ? ` · מ-${r.start_ym}` : ''}{r.end_ym ? ` עד ${r.end_ym}` : ''}</div>
                </div>
                <button className="btn-ghost !min-h-[40px] !px-3" aria-label={active ? 'עצירה' : 'המשך'}
                  onClick={() => act(() => api.patchRecurring(r.id, { active: active ? 0 : 1 }), active ? 'הושהתה' : 'הופעלה')}>
                  {active ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button className="btn-danger !min-h-[40px] !px-3" aria-label="מחיקה"
                  onClick={() => confirm('למחוק הוצאה קבועה זו? כל הרשומות שנוצרו ממנה יימחקו גם כן.') && act(() => api.deleteRecurring(r.id), 'נמחקה')}>
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {adding ? (
        <div className="mt-4 space-y-3 rounded-3xl border border-violet-glow/25 bg-violet-glow/[0.05] p-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="col-span-2 sm:col-span-1"><span className="label">שם</span><input className="field" value={f.merchant} onChange={e => setF({ ...f, merchant: e.target.value })} placeholder="שכר דירה" /></label>
            <label><span className="label">סכום ₪</span><input className="field" inputMode="decimal" value={f.amount} onChange={e => setF({ ...f, amount: e.target.value })} /></label>
            <label><span className="label">יום בחודש</span><input type="number" min={1} max={28} className="field" value={f.day} onChange={e => setF({ ...f, day: Number(e.target.value) })} /></label>
            <label><span className="label">קטגוריה</span>
              <select className="field" value={f.cat} onChange={e => setF({ ...f, cat: Number(e.target.value) })}>
                {cats.map(c => <option key={c.id} value={c.id} className="bg-ink-800">{c.icon} {c.name}</option>)}
              </select></label>
            <label><span className="label">שם בעל החשבון</span>
              <select className="field" value={f.owner} onChange={e => setF({ ...f, owner: e.target.value })}>
                {s.owners.map(o => <option key={o.name} value={o.name} className="bg-ink-800">{o.name}</option>)}
              </select></label>
            <label><span className="label">מחודש</span><input type="month" className="field" value={f.start} onChange={e => setF({ ...f, start: e.target.value })} /></label>
            <label><span className="label">עד חודש (אופציונלי)</span><input type="month" className="field" value={f.end} onChange={e => setF({ ...f, end: e.target.value })} /></label>
            <label className="col-span-2"><span className="label">הערה</span><input className="field" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></label>
          </div>
          {error && <p className="text-sm text-rose-glow">{error}</p>}
          <div className="flex gap-2"><button className="btn-primary flex-1" onClick={submit}>שמירה</button><button className="btn-ghost" onClick={() => setAdding(false)}>ביטול</button></div>
        </div>
      ) : (
        <button className="btn-ghost mt-4 w-full" onClick={() => setAdding(true)}><Plus size={16} /> הוספת הוצאה קבועה</button>
      )}
    </Sheet>
  );
}

// ── merchant rules ───────────────────────────────────────────────────────────
export function MerchantsSheet() {
  const s = useStore();
  const open = s.sheet === 'merchants';
  const [list, setList] = useState<Merchant[] | null>(null);
  const [rules, setRules] = useState<Record<string, number>>({});
  const [q, setQ] = useState('');
  const [only, setOnly] = useState<'all' | 'split' | 'ruled'>('all');
  const [error, setError] = useState('');
  const cats = s.categories.filter(c => c.active !== 0);

  useEffect(() => {
    if (!open) return;
    setList(null); setError('');
    Promise.all([api.merchants(), api.merchantRules()])
      .then(([m, r]) => { setList(m); setRules(Object.fromEntries(r.map(x => [x.merchant_key, x.category_id]))); })
      .catch(e => setError(err(e)));
  }, [open]);

  const rows = useMemo(() => (list || []).filter(m =>
    (!q || (m.display_name || '').toLowerCase().includes(q.toLowerCase())) &&
    (only === 'all' || (only === 'split' ? m.distinct_categories > 1 : rules[m.merchant_key] !== undefined))), [list, q, only, rules]);

  const set = async (m: Merchant, value: string) => {
    try {
      if (value === '') {
        const r = await api.deleteMerchantRule(m.merchant_key);
        setRules(x => { const n = { ...x }; delete n[m.merchant_key]; return n; });
        s.toast(`החוק הוסר · ${r.affected} חיובים חזרו לקטגוריה של MAX`);
      } else {
        const r = await api.setMerchantRule(m.merchant_key, Number(value), m.display_name || '');
        setRules(x => ({ ...x, [m.merchant_key]: Number(value) }));
        s.toast(`${r.affected} חיובים עודכנו`);
      }
      await s.reload();
    } catch (e) { s.toast(err(e), 'err'); }
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} wide title="קטגוריה לפי סוחר" subtitle="בחירה אחת מסווגת כל חיוב מהסוחר — בעבר ובעתיד">
      <div className="sticky top-0 z-10 -mx-5 mb-3 space-y-2 bg-[#0e0c1a]/95 px-5 pb-3 backdrop-blur">
        <input className="field" placeholder="חיפוש סוחר…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {([['all', 'הכל'], ['split', 'פיצול'], ['ruled', 'עם חוק']] as const).map(([v, l]) => (
              <button key={v} onClick={() => setOnly(v)} className={`chip min-h-[34px] ${only === v ? 'border-violet-glow/50 bg-violet-glow/20 text-white' : ''}`}>{l}</button>
            ))}
          </div>
          <span className="text-[11px] text-white/40">{rows.length} מתוך {list?.length || 0}</span>
        </div>
      </div>
      {error && <p className="text-sm text-rose-glow">{error}</p>}
      {!list && !error ? <div className="py-10 text-center text-white/40"><Loader2 className="mx-auto animate-spin" /></div> : (
        <ul className="space-y-1.5">
          {rows.slice(0, 300).map(m => {
            const ruled = rules[m.merchant_key];
            return (
              <li key={m.merchant_key} className="grid grid-cols-1 items-center gap-2 rounded-2xl border border-white/[0.05] bg-white/[0.025] p-3 sm:grid-cols-[1fr_220px]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium">
                    <span className="truncate">{m.display_name || '—'}</span>
                    {m.distinct_categories > 1 && <span className="chip !py-0 !text-[10px] border-amber-300/30 text-amber-200" title="MAX סיווגה את הסוחר ביותר מקטגוריה אחת">פיצול</span>}
                    {ruled !== undefined && <span className="chip !py-0 !text-[10px] border-violet-glow/40 text-violet-soft">חוק</span>}
                  </div>
                  <div className="tabular text-[11px] text-white/40">{m.txn_count} חיובים · ₪{fmt0(m.total)} · אחרון {m.last_seen}</div>
                </div>
                <select className="field !min-h-[44px] !py-2" value={ruled ?? ''} onChange={e => set(m, e.target.value)} aria-label={`קטגוריה ל${m.display_name}`}>
                  <option value="" className="bg-ink-800">— לפי MAX —</option>
                  {cats.map(c => <option key={c.id} value={c.id} className="bg-ink-800">{c.icon} {c.name}</option>)}
                </select>
              </li>
            );
          })}
          {!rows.length && <li className="py-8 text-center text-sm text-white/40">אין תוצאות</li>}
        </ul>
      )}
    </Sheet>
  );
}

// ── edit categories ──────────────────────────────────────────────────────────
export function CategoriesSheet() {
  const s = useStore();
  const open = s.sheet === 'categories';
  const [draft, setDraft] = useState<Record<number, { name: string; icon: string }>>({});
  const [saved, setSaved] = useState<number | null>(null);
  useEffect(() => { if (open) setDraft(Object.fromEntries(s.categories.map(c => [c.id, { name: c.name, icon: c.icon }]))); }, [open, s.categories]);

  const save = async (id: number) => {
    const d = draft[id];
    if (!d?.name.trim()) return;
    try { await api.updateCategory(id, d.name.trim(), d.icon.trim() || '📦'); await s.reloadCategories(); await s.reload(); setSaved(id); setTimeout(() => setSaved(null), 1200); }
    catch (e) { s.toast(err(e), 'err'); }
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} title="עריכת קטגוריות" subtitle="שם ואייקון — שינוי ידני נשמר גם אחרי רענון מ-MAX">
      <ul className="space-y-2">
        {s.categories.map(c => {
          const d = draft[c.id] || { name: c.name, icon: c.icon };
          const dirty = d.name !== c.name || d.icon !== c.icon;
          return (
            <li key={c.id} className="flex items-center gap-2">
              <input aria-label="אייקון" className="field !w-14 !px-0 text-center text-lg" value={d.icon} onChange={e => setDraft({ ...draft, [c.id]: { ...d, icon: e.target.value } })} />
              <input aria-label="שם" className="field flex-1" value={d.name} onChange={e => setDraft({ ...draft, [c.id]: { ...d, name: e.target.value } })} onKeyDown={e => e.key === 'Enter' && save(c.id)} />
              <button className={saved === c.id ? 'btn !bg-emerald-500/80' : dirty ? 'btn-primary' : 'btn-ghost'} onClick={() => save(c.id)} disabled={!dirty && saved !== c.id}>
                {saved === c.id ? '✓' : 'שמירה'}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

// ── danger zone ──────────────────────────────────────────────────────────────
export function DangerSheet() {
  const s = useStore();
  const open = s.sheet === 'danger';
  const [word, setWord] = useState('');
  const [keep, setKeep] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setWord(''); setKeep(true); api.stats().then(setStats).catch(() => setStats(null)); } }, [open]);
  const ok = word.trim() === 'אפס';

  const reset = async () => {
    if (!ok) return;
    setBusy(true);
    try { const r = await api.reset(keep); s.closeSheet(); s.toast(r.ok ? 'מסד הנתונים אופס. גיבוי נשמר.' : 'האיפוס נכשל', r.ok ? 'ok' : 'err'); await s.reload(); if (!keep) await s.reloadCategories(); }
    catch (e) { s.toast(err(e), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onClose={s.closeSheet} title={<span className="text-rose-glow">איפוס מסד הנתונים</span>}
      footer={<button className="btn w-full bg-rose-glow text-white" disabled={!ok || busy} onClick={reset}>{busy ? 'מוחק…' : 'מחק הכל'}</button>}>
      <div className="space-y-4 text-sm text-white/75">
        <div className="rounded-2xl border border-rose-glow/25 bg-rose-glow/[0.07] p-4 leading-relaxed">
          {stats ? <>יימחקו <b>{fmt0(stats.total)}</b> עסקאות מהתקופה {stats.earliest} ← {stats.latest}.</> : 'כל העסקאות יימחקו.'}
          <br />גיבוי נכתב קודם לתיקייה <code dir="ltr" className="rounded bg-black/40 px-1">.backups/</code>. חוקי סוחרים נשמרים.
        </div>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3">
          <input type="checkbox" checked={keep} onChange={e => setKeep(e.target.checked)} className="h-5 w-5 accent-violet-glow" />
          לשמור את הקטגוריות
        </label>
        <label className="block"><span className="label">כדי לאשר, הקלידו <b className="text-white">אפס</b></span>
          <input className="field" value={word} onChange={e => setWord(e.target.value)} autoComplete="off" /></label>
      </div>
    </Sheet>
  );
}

// ── install ──────────────────────────────────────────────────────────────────
export function InstallSheet() {
  const s = useStore();
  const ios = isIOS();
  return (
    <Sheet open={s.sheet === 'install'} onClose={s.closeSheet} title="התקנת האפליקציה" subtitle="מסך מלא, אייקון במסך הבית, ופתיחה גם בלי רשת">
      {canPrompt() ? (
        <button className="btn-primary w-full" onClick={async () => { const okd = await promptInstall(); s.closeSheet(); if (okd) s.toast('האפליקציה הותקנה'); }}>
          <SquarePlus size={18} /> התקנה עכשיו
        </button>
      ) : ios ? (
        <ol className="space-y-3 text-sm text-white/80">
          <li className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5"><Share size={18} /></span>לחצו על כפתור השיתוף בספארי</li>
          <li className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/5"><SquarePlus size={18} /></span>בחרו „הוסף למסך הבית”</li>
        </ol>
      ) : (
        <p className="text-sm leading-relaxed text-white/70">פתחו את תפריט הדפדפן ובחרו „התקנת אפליקציה” או „הוספה למסך הבית”. בכרום על מחשב — האייקון בשורת הכתובת.</p>
      )}
    </Sheet>
  );
}
