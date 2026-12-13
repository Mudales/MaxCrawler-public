import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '@/api/client';
import type { Category, Insights, Owner, Txn } from '@/api/types';
import { byMonth, byPerson, monthsOf } from '@/lib/data';

export type Tab = 'main' | 'cats' | 'insights';
export type SheetName = null | 'drawer' | 'sync' | 'add' | 'recurring' | 'merchants' | 'categories' | 'danger' | 'install';

interface Toast { id: number; msg: string; tone?: 'ok' | 'err' }

interface Store {
  status: 'loading' | 'ready' | 'empty' | 'error';
  error: string;
  txns: Txn[];
  owners: Owner[];
  categories: Category[];
  months: string[];           // every month in the person's history, ascending
  person: string; setPerson: (p: string) => void;
  month: string; setMonth: (m: string) => void;    // '' = all time
  catFilter: string; setCatFilter: (c: string) => void;
  query: string; setQuery: (q: string) => void;
  tab: Tab; setTab: (t: Tab) => void;
  sheet: SheetName; openSheet: (s: SheetName) => void; closeSheet: () => void;
  paletteOpen: boolean; setPaletteOpen: (b: boolean) => void;
  personAll: Txn[];           // person filter only
  base: Txn[];                // person + month
  reload: () => Promise<void>;
  reloadCategories: () => Promise<void>;
  insights: Insights | null; insightsLoading: boolean; insightsError: string;
  loadInsights: (force?: boolean) => void;
  toasts: Toast[]; toast: (msg: string, tone?: Toast['tone']) => void;
  lastLoaded: Date | null;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
};

const readUrl = () => {
  const p = new URLSearchParams(location.hash.replace(/^#/, ''));
  return { person: p.get('p') ?? '', month: p.get('m'), cat: p.get('c') ?? '', tab: p.get('t') as Tab | null };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const init = useRef(readUrl()).current;
  const [status, setStatus] = useState<Store['status']>('loading');
  const [error, setError] = useState('');
  const [txns, setTxns] = useState<Txn[]>([]);
  const [owners, setOwners] = useState<Owner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [person, setPersonRaw] = useState(init.person);
  const [month, setMonthRaw] = useState<string>(init.month ?? '\u0000'); // sentinel: choose after load
  const [catFilter, setCatFilter] = useState(init.cat);
  const [query, setQuery] = useState('');
  const [tab, setTabRaw] = useState<Tab>(() => {
    if (init.tab && ['main', 'cats', 'insights'].includes(init.tab)) return init.tab;
    try { const s = localStorage.getItem('maxTab') as Tab; if (['main', 'cats', 'insights'].includes(s)) return s; } catch { /* ignore */ }
    return 'main';
  });
  const [sheet, setSheet] = useState<SheetName>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const insightsKey = useRef<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastLoaded, setLastLoaded] = useState<Date | null>(null);

  const toast = useCallback((msg: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, msg, tone }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [t, o, c] = await Promise.all([api.transactions(), api.owners(), api.categories()]);
      setTxns(t); setOwners(o); setCategories(c);
      setLastLoaded(new Date());
      setStatus(t.length ? 'ready' : 'empty');
      insightsKey.current = null;
    } catch (e) {
      setError((e as Error).message);
      setStatus('error');
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const reload = useCallback(async () => {
    insightsKey.current = null;
    const t = await api.transactions();
    setTxns(t);
    setLastLoaded(new Date());
    setStatus(t.length ? 'ready' : 'empty');
  }, []);
  const reloadCategories = useCallback(async () => { setCategories(await api.categories()); }, []);

  const personAll = useMemo(() => byPerson(txns, person), [txns, person]);
  const months = useMemo(() => monthsOf(personAll), [personAll]);

  // Default month: this month if it has data, else the newest one — as max.html does.
  useEffect(() => {
    if (month !== '\u0000' || !txns.length) return;
    const all = monthsOf(txns);
    const cur = new Date().toISOString().slice(0, 7);
    setMonthRaw(all.includes(cur) ? cur : all[all.length - 1] || '');
  }, [txns, month]);

  const realMonth = month === '\u0000' ? '' : month;
  const base = useMemo(() => byMonth(personAll, realMonth), [personAll, realMonth]);

  const setPerson = useCallback((p: string) => { setPersonRaw(p); insightsKey.current = null; }, []);
  const setMonth = useCallback((m: string) => { setMonthRaw(m); insightsKey.current = null; }, []);
  const setTab = useCallback((t: Tab) => {
    setTabRaw(t);
    try { localStorage.setItem('maxTab', t); } catch { /* storage may be refused */ }
  }, []);

  // Mirror the view into the URL hash so a view can be reloaded or shared.
  useEffect(() => {
    if (month === '\u0000') return;
    const p = new URLSearchParams();
    if (person) p.set('p', person);
    p.set('m', realMonth);
    if (catFilter) p.set('c', catFilter);
    p.set('t', tab);
    history.replaceState(null, '', `#${p}`);
  }, [person, month, realMonth, catFilter, tab]);

  const loadInsights = useCallback((force = false) => {
    const key = `${person}|${realMonth}`;
    if (!force && insightsKey.current === key) return;
    insightsKey.current = key;
    setInsightsLoading(true);
    setInsightsError('');
    api.insights(person, realMonth)
      .then(d => { if (insightsKey.current === key) setInsights(d); })
      .catch(e => setInsightsError((e as Error).message))
      .finally(() => setInsightsLoading(false));
  }, [person, realMonth]);

  // Insights feed the tab badge too, so fetch them once the main data is in, and
  // again whenever the person or month changes.
  useEffect(() => { if (status === 'ready' && month !== '\u0000') loadInsights(); }, [status, month, loadInsights, txns]);

  const value: Store = {
    status, error, txns, owners, categories, months,
    person, setPerson, month: realMonth, setMonth, catFilter, setCatFilter, query, setQuery,
    tab, setTab, sheet, openSheet: setSheet, closeSheet: () => setSheet(null),
    paletteOpen, setPaletteOpen, personAll, base, reload, reloadCategories,
    insights, insightsLoading, insightsError, loadInsights, toasts, toast, lastLoaded,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
