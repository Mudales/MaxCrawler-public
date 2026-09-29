// Demo stand-in for server.py, used only by the GitHub Pages build.
//
// max.html is served unchanged; this script loads first and answers its fetch('/api/…')
// calls from demo-data.json, a snapshot the real Flask app produced over synthetic data
// (see demo/build.py). Edits — categories, notes, merchant rules, manual expenses — are
// applied in memory with the same rules as database.py, and vanish on reload.
//
// Insights are the one thing not recomputed here: they are the server's own answers,
// recorded for every month and person, so they describe the data as generated.
(function () {
  'use strict';

  const realFetch = window.fetch.bind(window);
  const dataUrl = new URL('demo-data.json', document.currentScript.src).href;
  let seed = null;
  let state = null;

  const clone = o => JSON.parse(JSON.stringify(o));
  const load = () => (seed ??= realFetch(dataUrl).then(r => r.json()));

  async function ready() {
    if (!state) {
      const d = await load();
      state = clone(d);
      state.nextManualId = 1 + Math.max(0, ...d.transactions
        .filter(t => t.source === 'manual').map(t => Number(t.id)));
      state.nextRecurringId = 1 + Math.max(0, ...d.recurring.map(r => r.id));
    }
    return state;
  }

  const json = (body, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json' },
  });

  // server._enrich: display names travel with each row.
  function enrich(t) {
    const cats = Object.fromEntries(state.categories.map(c => [c.id, c]));
    const cat = cats[Number(t.category_id) || 0] || { icon: '📦', name: 'אחר' };
    t.category_icon = cat.icon;
    t.category_name = cat.name;
    if (t.max_category_id != null) {
      t.max_category_name = (cats[Number(t.max_category_id)] || { name: 'אחר' }).name;
    }
    return t;
  }

  const maxRows = () => state.transactions.filter(t => t.source === 'max');
  const find = (id, source) => state.transactions.find(
    t => String(t.id) === String(id) && t.source === (source || 'max'));

  function stats() {
    const rows = maxRows();
    const billed = rows.filter(t => t.status === 'billed').map(t => t.activity_date).sort();
    return {
      total: billed.length,
      pending: rows.filter(t => t.status === 'pending').length,
      refunds: rows.filter(t => t.txn_type === 'refund').length,
      earliest: billed[0] || null,
      latest: billed[billed.length - 1] || null,
    };
  }

  // database.get_merchants
  function merchants(limit) {
    const rules = Object.fromEntries(state.merchant_rules.map(r => [r.merchant_key, r.category_id]));
    const by = new Map();
    for (const t of maxRows()) {
      if (t.status !== 'billed') continue;
      let m = by.get(t.merchant_key);
      if (!m) {
        m = { merchant_key: t.merchant_key, display_name: '', txn_count: 0, total: 0,
              _cats: new Set(), first_seen: t.activity_date, last_seen: t.activity_date,
              rule_category_id: rules[t.merchant_key] ?? null };
        by.set(t.merchant_key, m);
      }
      if ((t.merchant_display || '') > m.display_name) m.display_name = t.merchant_display;
      m.txn_count += 1;
      m.total += t.amount;
      m._cats.add(t.max_category_id);
      if (t.activity_date < m.first_seen) m.first_seen = t.activity_date;
      if (t.activity_date > m.last_seen) m.last_seen = t.activity_date;
    }
    const out = [...by.values()].map(({ _cats, ...m }) =>
      ({ ...m, total: Math.round(m.total * 100) / 100, distinct_categories: _cats.size }));
    out.sort((a, b) => b.total - a.total);
    return limit ? out.slice(0, limit) : out;
  }

  function setRule(key, catId, display) {
    const now = new Date().toISOString().slice(0, 19) + 'Z';
    const existing = state.merchant_rules.find(r => r.merchant_key === key);
    if (existing) Object.assign(existing, { category_id: catId, display_name: display, updated_at: now });
    else state.merchant_rules.push({ merchant_key: key, category_id: catId,
      display_name: display, note: '', created_at: now, updated_at: now });
    let affected = 0;
    for (const t of maxRows()) {
      if (t.merchant_key === key && t.category_source !== 'manual') {
        t.category_id = catId; t.category_source = 'merchant_rule'; affected++;
      }
    }
    return affected;
  }

  function deleteRule(key) {
    state.merchant_rules = state.merchant_rules.filter(r => r.merchant_key !== key);
    let affected = 0;
    for (const t of maxRows()) {
      if (t.merchant_key === key && t.category_source === 'merchant_rule') {
        t.category_id = t.max_category_id; t.category_source = 'max'; affected++;
      }
    }
    return affected;
  }

  function addManual(b, recurringId = null) {
    const id = state.nextManualId++;
    state.transactions.push({
      id, source: 'manual', activity_date: b.activity_date, merchant_name: b.merchant_name,
      amount: Number(b.amount), currency: b.currency || 'ILS',
      category_id: Number(b.category_id || 0), account_owner: b.account_owner,
      note: b.note || '', recurring_id: recurringId,
    });
    return id;
  }

  // database.generate_recurring_up_to_today, bounded by the demo's frozen date.
  function generateRecurring() {
    const end = state.frozen_at.slice(0, 7);
    for (const r of state.recurring) {
      if (!r.active || !r.start_ym) continue;
      let [y, m] = r.start_ym.split('-').map(Number);
      for (let ym = r.start_ym; ym <= end && (!r.end_ym || ym <= r.end_ym);) {
        const done = state.transactions.some(t => t.source === 'manual'
          && t.recurring_id === r.id && t.activity_date.startsWith(ym));
        if (!done) {
          const last = new Date(y, m, 0).getDate();
          addManual({ ...r, activity_date: `${ym}-${String(Math.min(r.day_of_month, last)).padStart(2, '0')}` }, r.id);
        }
        m++; if (m > 12) { m = 1; y++; }
        ym = `${y}-${String(m).padStart(2, '0')}`;
      }
    }
  }

  async function handle(method, path, params, body) {
    await ready();
    let m;

    if (method === 'GET') {
      if (path === '/api/transactions') return json(state.transactions.map(t => enrich({ ...t })));
      if (path === '/api/owners') return json(state.owners);
      if (path === '/api/categories') return json(state.categories);
      if (path === '/api/stats') return json(stats());
      if (path === '/api/recurring') return json(state.recurring);
      if (path === '/api/merchant-rules') return json(state.merchant_rules);
      if (path === '/api/merchants') return json(merchants(Number(params.get('limit')) || 0));
      if ((m = path.match(/^\/api\/insights\/(overview|trends|anomalies)$/))) {
        const snap = state.insights[`${params.get('owner') || ''}|${params.get('month') || ''}`];
        return json(snap ? snap[m[1]] : (m[1] === 'overview' ? {} : []));
      }
    }

    if ((m = path.match(/^\/api\/transaction\/(.+)\/category$/))) {
      const src = body.source || 'max';
      const t = find(decodeURIComponent(m[1]), method === 'DELETE' ? 'max' : src);
      if (!t) return json({ ok: false });
      if (method === 'PATCH') {
        t.category_id = Number(body.category_id);
        if (t.source === 'max') t.category_source = 'manual';
      } else if (method === 'DELETE') {
        const rule = state.merchant_rules.find(r => r.merchant_key === t.merchant_key);
        t.category_id = rule ? rule.category_id : t.max_category_id;
        t.category_source = rule ? 'merchant_rule' : 'max';
      }
      return json({ ok: true });
    }

    if (method === 'PATCH' && (m = path.match(/^\/api\/transaction\/(.+)\/note$/))) {
      const t = find(decodeURIComponent(m[1]), body.source);
      if (t) t.note = body.note || '';
      return json({ ok: !!t });
    }

    if (method === 'PATCH' && (m = path.match(/^\/api\/categories\/(\d+)$/))) {
      if (!(body.name || '').trim()) return json({ error: 'name required' }, 400);
      const c = state.categories.find(c => c.id === Number(m[1]));
      if (c) Object.assign(c, { name: body.name.trim(), icon: (body.icon || '📦').trim(), name_source: 'user' });
      return json({ ok: true });
    }

    if (method === 'POST' && path === '/api/categories/refresh') {
      // What the server would do: re-read MAX's names, leaving human edits alone.
      const original = Object.fromEntries((await load()).categories.map(c => [c.id, c]));
      let updated = 0;
      for (const c of state.categories) {
        const o = original[c.id];
        if (o && o.name_source === 'max' && c.name_source !== 'user') { c.name = o.name; updated++; }
      }
      return json({ fetched: 22, updated, added: 0 });
    }

    if (method === 'POST' && path === '/api/merchant-rules') {
      if (!body.merchant_key || body.category_id == null)
        return json({ error: 'merchant_key and category_id required' }, 400);
      return json({ ok: true, affected: setRule(body.merchant_key, Number(body.category_id), body.display_name || '') });
    }
    if (method === 'DELETE' && (m = path.match(/^\/api\/merchant-rules\/(.+)$/))) {
      return json({ ok: true, affected: deleteRule(decodeURIComponent(m[1])) });
    }

    if (method === 'POST' && path === '/api/manual') {
      const missing = ['activity_date', 'merchant_name', 'amount', 'account_owner'].filter(f => !body[f]);
      if (missing.length) return json({ error: `Missing: ${missing}` }, 400);
      return json({ ok: true, id: addManual(body) });
    }
    if (method === 'DELETE' && (m = path.match(/^\/api\/manual\/(\d+)$/))) {
      const before = state.transactions.length;
      state.transactions = state.transactions.filter(t => !(t.source === 'manual' && t.id === Number(m[1])));
      return json({ ok: state.transactions.length < before });
    }

    if (path === '/api/recurring' && method === 'POST') {
      const missing = ['merchant_name', 'amount', 'account_owner', 'start_ym'].filter(f => !body[f]);
      if (missing.length) return json({ error: `Missing: ${missing}` }, 400);
      const id = state.nextRecurringId++;
      state.recurring.push({ id, merchant_name: body.merchant_name, amount: Number(body.amount),
        currency: body.currency || 'ILS', category_id: Number(body.category_id || 0),
        account_owner: body.account_owner, note: body.note || '',
        day_of_month: Number(body.day_of_month || 1), active: 1,
        start_ym: body.start_ym, end_ym: body.end_ym || null });
      generateRecurring();
      return json({ ok: true, id });
    }
    if ((m = path.match(/^\/api\/recurring\/(\d+)$/))) {
      const id = Number(m[1]);
      if (method === 'DELETE') {
        state.transactions = state.transactions.filter(t => !(t.source === 'manual' && t.recurring_id === id));
        state.recurring = state.recurring.filter(r => r.id !== id);
        return json({ ok: true });
      }
      if (method === 'PATCH') {
        const r = state.recurring.find(r => r.id === id);
        if (r) { Object.assign(r, body); generateRecurring(); }
        return json({ ok: !!r });
      }
    }

    if (method === 'POST' && path === '/api/sync') {
      return json({ ok: false, log:
        'מצב דמו — אין כאן חיבור ל-MAX.\n' +
        'בהתקנה אמיתית הסנכרון מתחבר עם פרטי הכניסה שלך ומושך את העסקאות לחודשים שנבחרו.\n\n' +
        'Demo mode: there is no MAX account behind this page.' });
    }
    if (method === 'POST' && path === '/api/reset') {
      // Resetting a demo means going back to the seed rather than an empty screen.
      state = null;
      await ready();
      return json({ ok: true, deleted: 0, backup: null });
    }

    return json({ error: `demo: ${method} ${path} is not simulated` }, 404);
  }

  window.fetch = async function (input, init = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const path = url.pathname.replace(/^.*?(\/api\/)/, '/api/');
    if (!path.startsWith('/api/')) return realFetch(input, init);
    const method = (init.method || 'GET').toUpperCase();
    let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch { /* not JSON */ }
    return handle(method, path, url.searchParams, body);
  };

  // A thin banner so nobody mistakes the page for a live account.
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'note');
    bar.style.cssText = 'background:#ffb020;color:#1a1300;font:600 13px/1.4 system-ui,sans-serif;'
      + 'padding:7px 16px;text-align:center;direction:rtl';
    bar.innerHTML = 'דמו עם נתונים סינתטיים — שינויים נשמרים בזיכרון בלבד ונעלמים ברענון · '
      + '<a href="https://github.com/Mudales/MaxCrawler-public" style="color:inherit">הקוד ב-GitHub</a>';
    document.body.prepend(bar);
  });
})();
