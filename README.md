# MaxCrawler

A self-hosted dashboard for MAX credit card spending. It fetches transactions from the
MAX API with your own login, stores them in local SQLite, and serves a Hebrew/RTL
dashboard — plus a token-authenticated REST API so an agent or script can read the
ledger and add manual expenses.

Nothing leaves the machine it runs on except the calls to MAX itself.

**[Live demo](https://mudales.github.io/MaxCrawler-public/)** — the real dashboard over two
years of synthetic spending. Edits stay in the browser and vanish on reload.

## Screenshots

All screenshots use the demo's synthetic data.

**סקירה — overview.** Totals for the selected month, spending ranked by category, and
the full transaction list below. The person tabs (כולם / each account) and the month
selector in the header filter everything on the page.

![Overview tab](docs/screenshots/overview.png)

**קטגוריות — categories.** One card per category with its monthly bars, so a category
that is drifting upward is visible at a glance. Clicking a card filters the overview to
that category.

![Categories tab](docs/screenshots/categories.png)

**תובנות — insights.** The chosen month against the previous one, the same month last
year and the 12-month median; each category against its own median; and flagged charges
— a first-time merchant, a charge far above a shop's usual, a subscription that changed
price. Months still waiting for an account's billing are never used as a baseline.

![Insights tab](docs/screenshots/insights.png)

**קטגוריה לפי סוחר — category per merchant.** One choice recategorises every charge
from a shop, past and future. פיצול marks merchants MAX itself filed under more than one
category.

![Merchant rules](docs/screenshots/merchant-rules.png)

**☰ drawer and phone layout.** Sync, manual and recurring expenses, merchant rules,
category editing, CSV export and the guarded reset all live in the drawer. On a phone the
transactions render as cards.

<p>
  <img src="docs/screenshots/drawer.png" alt="Side drawer" width="68%">
  <img src="docs/screenshots/mobile.png" alt="Phone layout" width="26%">
</p>

## Features

- **Automatic login** with session persistence — saved cookies are reused, and a
  re-login happens only when the session has actually expired.
- **Multi-account** — sync several MAX accounts and filter by person.
- **Categories straight from MAX** — all 22 names and colours come from MAX's own
  category endpoint, not from guesses. See [docs/CATEGORIES.md](docs/CATEGORIES.md).
- **Category per merchant** — one decision recategorises every charge from a shop,
  past and future, keyed on MAX's merchant number so one shop spelled two ways stays
  one merchant.
- **Manual and recurring expenses** — cash, Bit, rent, anything the card does not see.
- **Refunds and pending charges handled honestly** — refunds are labelled rather than
  silently netted away, and not-yet-billed authorisations are excluded from totals
  instead of sitting in an empty month.
- **Insights** — month-over-month and year-over-year comparison, category trends
  against their own medians, and outlier detection that accounts for MAX billing in
  batches rather than continuously. See [docs/INSIGHTS.md](docs/INSIGHTS.md).
- **API v1** with bearer auth and idempotent writes — see [docs/API.md](docs/API.md).
- **Migrations** with an automatic backup before every run.

## Quick start

### Docker

```bash
cp .env.example .env
# edit .env: credentials, and an API_TOKEN if you want the API

docker compose up -d         # http://localhost:5000
```

Sync inside the container:

```bash
docker compose exec maxcrawler python sync.py --months 6
```

### Local

```bash
pip install -r requirements.txt
cp .env.example .env         # edit it

python sync.py --months 6
python server.py             # http://localhost:5000
```

## Configuration (`.env`)

```env
# Account 1
MAX_USERNAME_1=your@email.com
MAX_PASSWORD_1=yourpassword
MAX_OWNER_1=John

# Account 2 (optional)
MAX_USERNAME_2=partner@email.com
MAX_PASSWORD_2=partnerpassword
MAX_OWNER_2=Jona

# API version string (update from DevTools -> cav header if requests start failing)
MAX_CAV=V4.209-RC.14.88

DB_PATH=transactions.db

FLASK_HOST=0.0.0.0
FLASK_PORT=5000

# Bearer token for /api/v1. Leave unset to keep the API disabled.
API_TOKEN=
```

## API

`/api/v1` exists so something other than the browser can use the data — an agent
logging cash spending, a script pulling a monthly total. Full reference in
[docs/API.md](docs/API.md); a machine-readable spec is served at
`GET /api/v1/openapi.json`.

### Enabling it

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(36))"
```

Put the result in `API_TOKEN` in `.env` and restart. **With no token set, every
`/api/v1` request is refused with 503** — the API never runs unauthenticated. A wrong
or missing token gets 401, so the two problems stay distinguishable.

```bash
export TOKEN=... ; export API=http://localhost:5000/api/v1
curl -s $API/health                                    # no auth needed
curl -s -H "Authorization: Bearer $TOKEN" "$API/stats"
```

### Reading

```bash
# Recent expenses
curl -s -H "Authorization: Bearer $TOKEN" "$API/expenses?limit=20"

# One month, charges only, excluding not-yet-billed authorisations
curl -s -H "Authorization: Bearer $TOKEN" \
  "$API/expenses?from=2026-09-01&to=2026-09-30&type=charge&status=billed"

# Search
curl -s -H "Authorization: Bearer $TOKEN" "$API/expenses?q=PAYBOX"

# Totals by category for a quarter
curl -s -H "Authorization: Bearer $TOKEN" \
  "$API/summary?group_by=category&from=2026-07-01&to=2026-09-30"
```

Filters on `/expenses`: `from`, `to`, `owner`, `category_id`, `merchant_key`,
`source` (`max`/`manual`), `status` (`billed`/`pending`), `type` (`charge`/`refund`),
`q`, `limit` (max 1000), `offset`. The response carries `total` (matching the filter,
not the page) and `next_offset`, `null` on the last page.

`group_by` on `/summary`: `category`, `merchant`, `owner`, `month`.

### Insights

```bash
curl -s -H "Authorization: Bearer $TOKEN" "$API/insights/overview"
curl -s -H "Authorization: Bearer $TOKEN" "$API/insights/anomalies?month=2025-12"
```

All three insights endpoints take `?month=YYYY-MM` and work backwards through the whole
history, defaulting to the most recent complete month.

`overview` carries a `completeness` block. **Check it before using any month's figure**
— MAX bills in batches, so a month can be missing one account entirely. A month listed
under `partial` is reported but never used as a baseline.

### Writing

```bash
curl -X POST "$API/expenses" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"activity_date":"2026-09-20","merchant_name":"מכולת","amount":48.9,
       "account_owner":"John","category_id":7,"note":"cash"}'
```

Required: `activity_date` (YYYY-MM-DD), `merchant_name`, `amount`, `account_owner`.
Optional: `category_id`, `note`, `currency`.

**Send an `Idempotency-Key`.** A repeat with the same key returns the original response
instead of creating a second expense. An agent retrying after a timeout cannot know
whether the first attempt landed; without the key, the safe-looking retry double-posts.
Use one UUID per logical expense, not per HTTP attempt.

### Ids, amounts, dates

Ids are namespaced — `max:51902170000000000000123`, `manual:117` — because the two
tables have overlapping id spaces. Only `manual:` expenses can be edited freely or
deleted. A `max:` transaction accepts `category_id` and `note` (those are yours) and
rejects anything else with 400; `DELETE` returns 400 because the next sync would bring
the row straight back.

`amount` is ILS: **positive is spending, negative is a refund.** Dates group by
`activity_date`, the **billing** date — a 13 June purchase can bill on 10 July.

### Categorising a whole merchant

```bash
curl -X PUT "$API/merchants/mn:006814207/category" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"category_id": 7}'
# -> {"ok": true, "affected": 42}
```

`DELETE` on the same path removes the rule and returns those charges to MAX's own
category. Get merchant keys from `GET $API/merchants`.

### A note on the dashboard's own routes

The `/api/...` routes the dashboard calls are **not** authenticated. The browser has no
token to send, and embedding one in the page would not make it a secret. They are
LAN-only by deployment. If you expose this server beyond your own network, put a
reverse proxy with auth in front of it — do not rely on `/api/v1`'s token alone.

## Sync CLI

```bash
python sync.py                  # last 6 months, all accounts
python sync.py --months 12
python sync.py --from 2024-01   # from a month to today
python sync.py --owner John     # one account
```

Also available from the dashboard's ☰ menu.

## Dashboard

`/` is a React web app (`web/`) that works on a phone as well as a desktop and installs
as an app (PWA, opens offline from the last sync). The original single-file dashboard
stays at `/classic`. Both read the same `/api`. Details in [docs/UI.md](docs/UI.md).

Three tabs: **סקירה** (summary, category breakdown, transactions), **קטגוריות**
(per-category cards with monthly bars) and **תובנות** (trends and anomalies). Everything else — sync, recurring expenses,
merchant rules, category editing, CSV export, the reset — lives in the ☰ drawer.

Reset is behind a typed confirmation and takes a backup first.

## Project structure

```
MaxCrawler/
├── config.py           — credentials and settings from .env
├── crawler.py          — MAX API client (login, sessions, retries)
├── max_categories.py   — fetches MAX's official category list
├── merchants.py        — stable merchant identity
├── database.py         — SQLite storage and queries
├── migrations.py       — ordered schema migrations, backup before each run
├── insights.py         — trends, comparisons, outlier detection
├── api_v1.py           — token-authenticated REST API
├── server.py           — Flask app
├── sync.py             — CLI sync
├── web/                — dashboard web app (React, Vite, Tailwind, PWA)
├── max.html            — classic dashboard at /classic (vanilla JS)
└── docs/               — DATA-MODEL, CATEGORIES, MIGRATIONS, API, UI, INSIGHTS
```

## Demo site

`demo/build.py` generates a synthetic ledger (two invented people, three cards, no real
data), loads it through the real `TransactionDB`, records what the Flask routes answer,
and writes a static site to `site/`: the built web app (and `max.html` under `classic/`)
plus `demo/demo-api.js`, which answers the dashboard's `fetch('/api/…')` calls in the
browser. Without a `web/dist` build it falls back to `max.html` alone. The Pages workflow in
`.github/workflows/pages.yml` rebuilds it on every push to `main`.

```bash
(cd web && npm ci && npm run build)
python demo/build.py && python -m http.server -d site 8000
```

## Development

```bash
python server.py                 # API on :5000
cd web && npm install && npm run dev   # UI on :5173, /api proxied to :5000
```

`npm run build` writes `web/dist/`, which `server.py` serves at `/`. Docker builds it
for you (see `Dockerfile`).

## Data safety

- Migrations back the database up to `.backups/` before running, and so does a reset.
- `raw_json` holds MAX's original response for every transaction and is never modified,
  so any derived field can be rebuilt if a rule turns out to be wrong.
- `.env`, `transactions.db`, `.sessions/` and `.backups/` are gitignored.

## Notes

- MAX session cookies expire after a few hours idle. The crawler detects this and
  re-logs in on its own.
- `MAX_CAV` is the API version string from the `cav` request header in DevTools. Update
  it if authentication starts failing after a MAX app update.
- Manual expenses live in their own table and are never touched by a sync.
