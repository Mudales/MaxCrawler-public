# UI

Single page, `max.html` — markup, styles and script in one file, served by Flask at
`/`. RTL Hebrew throughout.

## Tabs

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

## Navigation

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

## Category per merchant

`🏷️ קטגוריה לפי סוחר` lists every merchant by spend, with a dropdown per row. Choosing
a category applies it to **every charge from that merchant**, past and future, and the
toast reports how many rows moved. Choosing `— לפי MAX —` removes the rule and returns
those charges to MAX's own category.

Two badges carry the signal worth acting on:

- **פיצול** — MAX filed this merchant under more than one category. About 2% of merchants do.
- **חוק** — a rule is set.

Rows are keyed by `merchant_key`, not by display name, so one shop spelled two ways is
one row. See `docs/CATEGORIES.md`.

## Danger zone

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
