export const MONTH_NAMES = ['', 'ינו', 'פבר', 'מרץ', 'אפר', 'מאי', 'יוני', 'יולי', 'אוג', 'ספט', 'אוק', 'נוב', 'דצ'];
export const MONTH_FULL = ['', 'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

export const fmt = (n: number | null | undefined) =>
  (n || 0).toLocaleString('he-IL', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const fmt0 = (n: number | null | undefined) => Math.round(n || 0).toLocaleString('he-IL');
export const ils = (n: number | null | undefined) => `₪${fmt0(n)}`;

export const fmtMonth = (m?: string | null) => {
  if (!m) return '';
  const [y, mo] = m.split('-');
  return `${MONTH_NAMES[parseInt(mo, 10)]} ${y.slice(2)}`;
};
export const fmtMonthLong = (m?: string | null) => {
  if (!m) return '';
  const [y, mo] = m.split('-');
  return `${MONTH_FULL[parseInt(mo, 10)]} ${y}`;
};

/** DD/MM for the current year, DD/MM/YY otherwise. */
export const fmtDateShort = (d?: string | null) => {
  const p = String(d || '').split('-');
  if (p.length !== 3) return d || '—';
  return p[0] === String(new Date().getFullYear()) ? `${p[2]}/${p[1]}` : `${p[2]}/${p[1]}/${p[0].slice(2)}`;
};

export const pctText = (pct: number | null | undefined) => {
  if (pct === null || pct === undefined) return 'חדש';
  return `${pct > 0 ? '↑' : pct < 0 ? '↓' : ''} ${Math.abs(pct).toFixed(0)}%`;
};

/** Spending more is what to notice, so "up" is the alert tone. */
export const deltaTone = (pct: number | null | undefined) =>
  pct === null || pct === undefined ? 'text-white/60' : pct > 0 ? 'text-rose-glow' : pct < 0 ? 'text-emerald-300' : 'text-white/60';

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** "היום", "אתמול", "לפני 3 ימים", else a short date. */
export const relDay = (d?: string | null) => {
  if (!d) return '';
  const t = new Date(todayISO() + 'T00:00:00').getTime() - new Date(d.slice(0, 10) + 'T00:00:00').getTime();
  const days = Math.round(t / 86400000);
  if (days === 0) return 'היום';
  if (days === 1) return 'אתמול';
  if (days > 1 && days < 7) return `לפני ${days} ימים`;
  return fmtDateShort(d);
};
