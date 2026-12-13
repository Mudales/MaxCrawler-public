// Pure data logic, ported from max.html's script so the numbers here match the
// classic dashboard to the shekel: same base filter, same sums (pending included,
// refunds as negative amounts), same search grammar.
import type { Category, Txn } from '@/api/types';

export const PALETTE = ['#7c5cff', '#22d3ee', '#ff5c8a', '#ffa63e', '#3eb8ff', '#e563ff', '#34d399', '#ff9363', '#63b4ff', '#ffd463', '#ff63a5', '#63ffe0'];

export const ym = (t: Txn) => (t.activity_date || '').slice(0, 7);
export const sum = (arr: Txn[]) => arr.reduce((s, t) => s + (t.amount || 0), 0);

export const median = (arr: number[]) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function monthsOf(txns: Txn[]) {
  return [...new Set(txns.map(ym).filter(Boolean))].sort();
}

export function byPerson(txns: Txn[], person: string) {
  return person ? txns.filter(t => t.account_owner === person) : txns;
}

export function byMonth(txns: Txn[], month: string) {
  return month ? txns.filter(t => (t.activity_date || '').startsWith(month)) : txns;
}

export function topMerchant(txns: Txn[]) {
  const m: Record<string, number> = {};
  txns.forEach(t => { const k = t.merchant_name || '?'; m[k] = (m[k] || 0) + (t.amount || 0); });
  return Object.entries(m).sort((a, b) => b[1] - a[1])[0] || null;
}

export interface CatAgg { name: string; icon: string; id: number | null; total: number; count: number; txns: Txn[] }

export function aggregateByCategory(txns: Txn[]): CatAgg[] {
  const by: Record<string, CatAgg> = {};
  txns.forEach(t => {
    const k = t.category_name || 'אחר';
    if (!by[k]) by[k] = { name: k, icon: t.category_icon || '📦', id: t.category_id, total: 0, count: 0, txns: [] };
    by[k].total += t.amount || 0;
    by[k].count++;
    by[k].txns.push(t);
  });
  return Object.values(by).sort((a, b) => b.total - a.total);
}

export function aggregateByMerchant(txns: Txn[]) {
  const by: Record<string, { name: string; total: number; count: number }> = {};
  txns.forEach(t => {
    const k = t.merchant_name || '—';
    (by[k] ||= { name: k, total: 0, count: 0 });
    by[k].total += t.amount || 0;
    by[k].count++;
  });
  return Object.values(by).sort((a, b) => b.total - a.total);
}

/** month -> total, per category, over the person's whole history. */
export function categoryHistory(txns: Txn[]) {
  const hist: Record<string, Record<string, number>> = {};
  txns.forEach(t => {
    const m = ym(t);
    if (!m) return;
    const k = t.category_name || 'אחר';
    (hist[k] ||= {})[m] = (hist[k][m] || 0) + (t.amount || 0);
  });
  return hist;
}

export function monthlyTotals(txns: Txn[]) {
  const by: Record<string, { month: string; total: number; count: number }> = {};
  txns.forEach(t => {
    const m = ym(t);
    if (!m) return;
    (by[m] ||= { month: m, total: 0, count: 0 });
    by[m].total += t.amount || 0;
    by[m].count++;
  });
  return Object.values(by).sort((a, b) => a.month.localeCompare(b.month));
}

/** Category colour: MAX's own colour when it has one, else a stable palette slot. */
export function colorFor(name: string | null, categories: Category[], order: string[]) {
  const c = categories.find(c => c.name === name);
  if (c?.color) return c.color;
  const i = Math.max(0, order.indexOf(name || ''));
  return PALETTE[i % PALETTE.length];
}

// ── search ─────────────────────────────────────────────────────────────────
// Tokens are AND-ed across merchant, note, category, owner, card, plan, dates
// and amount; ">50" / "<50" compare the amount.
const hayCache = new WeakMap<Txn, string>();
export function haystack(t: Txn) {
  let h = hayCache.get(t);
  if (h === undefined) {
    h = [t.merchant_name, t.note, t.category_name, t.account_owner, t.card_number,
      t.plan_name, t.purchase_date, t.activity_date, t.amount]
      .filter(v => v !== null && v !== undefined && v !== '').join(' ').toLowerCase();
    hayCache.set(t, h);
  }
  return h;
}

export const tokenize = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);

export function matchesToken(t: Txn, tok: string) {
  const cmp = tok.match(/^([<>])(\d+(?:\.\d+)?)$/);
  if (cmp) {
    const v = t.amount || 0, n = parseFloat(cmp[2]);
    return cmp[1] === '>' ? v > n : v < n;
  }
  return haystack(t).includes(tok);
}

export type SortKey = 'purchase_date' | 'amount' | 'merchant_name' | 'category_name';

export function sortTxns(txns: Txn[], col: SortKey, dir: 1 | -1) {
  return [...txns].sort((a, b) => {
    if (col === 'amount') return ((a.amount || 0) - (b.amount || 0)) * dir;
    const av = col === 'purchase_date' ? (a.purchase_date || a.activity_date) : a[col];
    const bv = col === 'purchase_date' ? (b.purchase_date || b.activity_date) : b[col];
    return String(av || '').localeCompare(String(bv || ''), 'he') * dir;
  });
}

export function exportCSV(txns: Txn[]) {
  const q = (s: string | null | undefined) => `"${(s || '').replace(/"/g, '""')}"`;
  const h = ['תאריך עסקה', 'תאריך חיוב', 'סוחר', 'סכום', 'מטבע', 'קטגוריה', 'שם', 'תוכנית', 'מקור', 'הערה'];
  const rows = txns.map(t => [
    t.purchase_date || t.activity_date, t.activity_date, q(t.merchant_name), t.amount,
    t.currency || 'ILS', t.category_name, t.account_owner, t.plan_name, t.source, q(t.note),
  ]);
  const csv = '﻿' + [h, ...rows].map(r => r.map(v => v ?? '').join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `max_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ── daily ──────────────────────────────────────────────────────────────────
export const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
const dayOf = (t: Txn) => parseInt((t.activity_date || '').slice(8, 10), 10) || 0;

/** Spend per day of `month` (index 0 = day 1). */
export function dailyTotals(txns: Txn[], month: string) {
  const out = new Array(daysIn(month)).fill(0);
  txns.forEach(t => {
    if (!(t.activity_date || '').startsWith(month)) return;
    const d = dayOf(t);
    if (d >= 1 && d <= out.length) out[d - 1] += t.amount || 0;
  });
  return out;
}

export const cumulative = (xs: number[]) => { let a = 0; return xs.map(v => (a += v)); };

/**
 * The month's running total against a "typical" month: per day, the median running
 * total of up to six earlier months (scaled to this month's length).
 */
export function paceOf(txns: Txn[], month: string, months: string[]) {
  const n = daysIn(month);
  const cur = cumulative(dailyTotals(txns, month));
  const prior = months.filter(m => m < month).slice(-6);
  const curves = prior.map(m => {
    const c = cumulative(dailyTotals(txns, m));
    return Array.from({ length: n }, (_, i) => c[Math.min(c.length - 1, Math.round(((i + 1) / n) * c.length) - 1)] || 0);
  });
  const typical = curves.length ? Array.from({ length: n }, (_, i) => median(curves.map(c => c[i]))) : null;
  const lo = curves.length ? Array.from({ length: n }, (_, i) => Math.min(...curves.map(c => c[i]))) : null;
  const hi = curves.length ? Array.from({ length: n }, (_, i) => Math.max(...curves.map(c => c[i]))) : null;
  return { n, cur, typical, lo, hi, priorCount: curves.length };
}

/** A month's budget: the median total of up to 12 earlier months that had spend. */
export function budgetFor(series: { month: string; total: number }[], month: string) {
  const prior = series.filter(d => d.month < month && d.total > 0).slice(-12).map(d => d.total);
  return prior.length ? median(prior) : null;
}

/** Spend in a day range of a month, and the median of the same range over up to 6 earlier months. */
export function weekBands(txns: Txn[], month: string, months: string[]) {
  const n = daysIn(month);
  const bands: [number, number][] = [];
  for (let d = 1; d <= n; d += 7) bands.push([d, Math.min(n, d + 6)]);
  const cur = dailyTotals(txns, month);
  const prior = months.filter(m => m < month).slice(-6).map(m => dailyTotals(txns, m));
  return bands.map(([a, b]) => {
    const s = (arr: number[]) => arr.slice(a - 1, b).reduce((x, y) => x + y, 0);
    return { from: a, to: b, total: s(cur), typical: prior.length ? median(prior.map(s)) : null };
  });
}
