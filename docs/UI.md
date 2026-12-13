# UI

There are two dashboards over the same `/api` routes:

| Path | What | Source |
| --- | --- | --- |
| `/` | The web app: React + Vite + Tailwind, mobile-first, installable (PWA) | `web/` |
| `/classic` | The original single-file dashboard | `max.html` |

`/` serves `web/dist/` when it has been built and falls back to `max.html` when it has
not, so a checkout that never ran `npm` still works. The Docker image builds `web/` in
its own stage and points `WEB_DIST` at the result, outside the bind-mounted `/app`.

## The web app (`web/`)

```bash
cd web
npm install
npm run dev      # http://localhost:5173, /api proxied to Flask on :5000
npm run build    # → web/dist, served by server.py at /
```

| Folder | Holds |
| --- | --- |
| `src/api/` | Typed client for every `/api` route. Paths are relative, so one build works at `/` and under the GitHub Pages sub-path |
| `src/lib/data.ts` | Totals, grouping, search grammar, CSV — ported from `max.html` so the numbers match it to the shekel (pending charges included, refunds negative) |
| `src/state/store.tsx` | Person, month, category filter, tab, open sheet. Mirrored into the URL hash, so a view survives a reload and can be shared |
| `src/views/` | סקירה · קטגוריות · תובנות |
| `src/components/` | Header, month strip, charts, transactions, sheets, command palette |
| `src/jiro/` | Components from [Jiro Build](https://jiro.build), kept as shipped |

### What is new compared to the classic dashboard

- **Spending ring** — tap a slice to drill into that category's merchants; the overview
  filters to it.
- **Month bars** in the headline panel and a **24-month timeline** on תובנות — scrub with
  a finger or the mouse, tap to make that month the dashboard's month.
- **Command palette** — Ctrl/⌘ K (or `/`, or the search tab on a phone): jump to a view,
  switch person, run an action, or find any charge, merchant or category.
- **Swipe** a transaction card left on a phone for category / delete.
- **Pull to refresh** on a phone.
- Restore a charge to MAX's category (or the merchant rule) after overriding it.

### Phone and installed app

- Below 820px: a bottom tab bar with a raised add button, bottom sheets you can drag
  down to dismiss, transaction cards instead of the table. Safe-area insets respected,
  44px minimum touch targets, 16px inputs (no iOS zoom).
- Touch devices and `prefers-reduced-motion` get a static gradient instead of the
  animated video background.
- PWA via `vite-plugin-pwa`: manifest (`dir: rtl`, standalone, maskable icon), a
  service worker that precaches the app shell and answers `GET /api/*` network-first
  from the last good response — so the installed app opens offline, with a banner
  saying the data is cached. Writes are never cached. ☰ → התקנת האפליקציה offers the
  install prompt, or the iOS "Add to Home Screen" steps.

### Jiro Build components

| Component | Used as |
| --- | --- |
| Fluid Gradient Engine | App background (video self-hosted so the PWA works offline) |
| Light Beam Button | Header sync button |
| Glow Color | Hero actions (add expense, CSV) |
| Glow Button | Empty-state sync |
| Velara AI Budget Tracker (design) | Headline panel: glass card, purple glow, bar wave |
| Stats & Metrics 01 Kelo / 02 Luma (design) | Count-up numbers; rotating glow edge on KPI and category cards |

The first four are files in `src/jiro/`, unmodified. The last two are marketing sections,
so their patterns were rebuilt as app components rather than embedded.

## The classic dashboard (`max.html`)

Single page — markup, styles and script in one file. RTL Hebrew throughout.

### Tabs

The dashboard has two views, switched by the tab strip under the header:

| Tab | Holds |
| --- | --- |
| סקירה | KPI summary, the ranked category breakdown, and the transactions table |
| קטגוריות | The per-category cards with their monthly bars |
| תובנות | Month-over-month comparison, category trends, and flagged anomalies |

The תובנות tab is fetched on demand rather than with the initial payload — its
comparisons run over the whole history and only matter once the tab is open. The cache
is invalidated when the person filter changes or the data reloads. Its badge shows the
number of current anomalies. See [INSIGHTS.md](INSIGHTS.md).

The other two panels render on every data change; switching only toggles `hidden`, so the
monthly bars keep their state and a tab change costs nothing. The chosen tab is
remembered in `localStorage` (wrapped in try/catch — a browser that refuses storage
must not break the tabs).

Selecting a category from the קטגוריות tab sets the filter and switches to סקירה,
because that is where the transactions it just filtered actually are.

### Navigation

A side drawer, opened by the ☰ button in the header. It slides in from the left, the
same side the ☰ sits on, so the panel appears under the control that opened it rather
than across the page from it.

Everything that used to live in the ⋮ kebab dropdown is in the drawer, grouped:

| Group | Items |
| --- | --- |
| נתונים | סנכרון מ-MAX · הוספת הוצאה · הוצאות קבועות |
| קטגוריות | קטגוריה לפי סוחר · עריכת קטגוריות · רענון שמות מ-MAX |
| ייצוא | ייצוא CSV |
| אזור מסוכן | איפוס מסד הנתונים |

The footer shows the transaction count, the date range and the pending count, so the
state of the database is visible without opening anything.

A dropdown was the wrong container for this list: it had no room to group, no room to
grow, and hit targets too small for a thumb. Drawer items are 51-53px tall and the
drawer takes 292px of a 375px phone, leaving 83px of scrim to tap for dismissal.

Closing: the ✕, the scrim, or Escape. Escape closes an open modal first, then the
drawer, so one key never does two things at once. Opening an action from the drawer
closes it first and defers the modal by 180ms, so the slide-out and the modal do not
both try to own `body.overflow`.

### Category per merchant

`🏷️ קטגוריה לפי סוחר` lists every merchant by spend, with a dropdown per row. Choosing
a category applies it to **every charge from that merchant**, past and future, and the
toast reports how many rows moved. Choosing `— לפי MAX —` removes the rule and returns
those charges to MAX's own category.

Two badges carry the signal worth acting on:

- **פיצול** — MAX filed this merchant under more than one category. About 2% of merchants do.
- **חוק** — a rule is set.

Rows are keyed by `merchant_key`, not by display name, so one shop spelled two ways is
one row. See `docs/CATEGORIES.md`.

### Danger zone

Reset was previously one `confirm()` away from deleting everything. It now:

1. states how many transactions and which date range are about to go,
2. requires the word **אפס** typed in full before the button enables,
3. says that a backup is written to `.backups/` first, and that merchant rules survive.

`keep_categories` defaults to checked.

## Conventions

- Category colours come from MAX (`categories.color`) and are stored with the name.
- Emoji icons are ours — MAX ships PNGs; the cards are built around emoji. Presentation
  only, defined in `max_categories.CATEGORY_EMOJI`.
- `toast(msg)` for transient confirmations that carry a number. `alert()` only for
  errors.
