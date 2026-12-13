// Thin typed wrapper over server.py's /api routes. Paths are relative ("api/…"), so
// the same build works at Flask's "/" and under GitHub Pages' sub-path, where
// demo/demo-api.js answers the same calls from recorded data.
import type {
  Category, Insights, InsightsOverview, Merchant, MerchantRule, Owner, Recurring,
  Stats, Trend, Anomaly, Txn,
} from './types';

const base = () => new URL('api/', document.baseURI).toString();

async function req<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const opts: RequestInit = { ...init };
  if (init?.json !== undefined) {
    opts.body = JSON.stringify(init.json);
    opts.headers = { 'Content-Type': 'application/json', ...(init.headers || {}) };
  }
  const r = await fetch(base() + path, opts);
  const text = await r.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* non-JSON error page */ }
  if (!r.ok) {
    const msg = (data as { error?: string } | null)?.error || `${r.status} ${r.statusText}`;
    throw new Error(msg);
  }
  return data as T;
}

const qs = (p: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => { if (v) s.set(k, v); });
  const out = s.toString();
  return out ? `?${out}` : '';
};

type Ok = { ok: boolean; error?: string };

export const api = {
  transactions: () => req<Txn[]>('transactions'),
  owners: () => req<Owner[]>('owners'),
  categories: () => req<Category[]>('categories'),
  stats: () => req<Stats>('stats'),

  setTxnCategory: (id: Txn['id'], source: string, category_id: number) =>
    req<Ok>(`transaction/${encodeURIComponent(String(id))}/category`, { method: 'PATCH', json: { category_id, source } }),
  clearTxnCategory: (id: Txn['id']) =>
    req<Ok>(`transaction/${encodeURIComponent(String(id))}/category`, { method: 'DELETE' }),
  setTxnNote: (id: Txn['id'], source: string, note: string) =>
    req<Ok>(`transaction/${encodeURIComponent(String(id))}/note`, { method: 'PATCH', json: { note, source } }),

  addManual: (body: { activity_date: string; merchant_name: string; amount: number; category_id: number; account_owner: string; note: string }) =>
    req<Ok & { id?: number }>('manual', { method: 'POST', json: body }),
  deleteManual: (id: number) => req<Ok>(`manual/${id}`, { method: 'DELETE' }),

  recurring: () => req<Recurring[]>('recurring'),
  addRecurring: (body: Omit<Recurring, 'id' | 'active' | 'currency' | 'end_ym' | 'note'> & { note: string; end_ym: string }) =>
    req<Ok>('recurring', { method: 'POST', json: body }),
  patchRecurring: (id: number, body: Partial<Recurring>) => req<Ok>(`recurring/${id}`, { method: 'PATCH', json: body }),
  deleteRecurring: (id: number) => req<Ok>(`recurring/${id}`, { method: 'DELETE' }),

  updateCategory: (id: number, name: string, icon: string) =>
    req<Ok>(`categories/${id}`, { method: 'PATCH', json: { name, icon } }),
  refreshCategories: () => req<{ fetched: number }>('categories/refresh', { method: 'POST' }),

  merchants: () => req<Merchant[]>('merchants?limit=500'),
  merchantRules: () => req<MerchantRule[]>('merchant-rules'),
  setMerchantRule: (merchant_key: string, category_id: number, display_name: string) =>
    req<{ affected: number }>('merchant-rules', { method: 'POST', json: { merchant_key, category_id, display_name } }),
  deleteMerchantRule: (key: string) =>
    req<{ affected: number }>(`merchant-rules/${encodeURIComponent(key)}`, { method: 'DELETE' }),

  insights: async (owner: string, month: string): Promise<Insights> => {
    const q = qs({ owner, month });
    const [overview, trends, anomalies] = await Promise.all([
      req<InsightsOverview>(`insights/overview${q}`),
      req<Trend[]>(`insights/trends${q}`),
      req<Anomaly[]>(`insights/anomalies${q}`),
    ]);
    return { overview, trends, anomalies };
  },
  sync: (months: number, owner: string) =>
    req<{ ok: boolean; log: string }>('sync', { method: 'POST', json: { months, owner } }),
  reset: (keep_categories: boolean) =>
    req<Ok>('reset', { method: 'POST', json: { keep_categories } }),
};
