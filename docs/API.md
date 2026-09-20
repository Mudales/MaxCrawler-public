# API v1

A token-authenticated REST surface over the expense data, so an agent or script can
read what is recorded and add manual expenses without driving the web UI.

Base URL: `/api/v1`. Machine-readable spec at `GET /api/v1/openapi.json`.

## Authentication

Every route except `/health` requires:

```
Authorization: Bearer <API_TOKEN>
```

`API_TOKEN` is set in `.env`. **If it is unset, every `/api/v1` request is refused
with 503** — a wide-open endpoint over financial data is a worse default than a broken
one. Tokens are compared with `hmac.compare_digest`, so a wrong token takes the same
time as a right one and cannot be guessed a byte at a time.

Generate one with:

```bash
python3 -c "import secrets; print(secrets.token_urlsafe(36))"
```

Responses distinguish the two failure modes: **503 `api_not_configured`** means no
token is set on the server, **401 `unauthorized`** means the token sent was wrong or
missing. An operator can tell from the response which of the two to fix.

### Why the older routes are not authenticated

The `/api/...` routes the dashboard uses are deliberately left open. The browser has no
token to send, and embedding one in the page would not make it a secret — it would just
look like security. Those routes are LAN-only by deployment. `/api/v1` is the interface
for anything that is not the dashboard.

## Ids

MAX transactions and manual expenses live in separate tables with overlapping id
spaces, so every id here is namespaced:

```
max:51902170000000000000123
manual:117
```

Only `manual:` expenses can be edited freely or deleted. A `max:` transaction is a
record of what the card issuer charged: its `category_id` and `note` can be changed
because those are ours, but anything else is rejected with 400 rather than silently
ignored, and a delete returns 400 — the next sync would bring it straight back.

## Amounts and dates

`amount` is ILS. **Positive is money spent, negative is a refund.** `original_amount`
with `currency` carries the foreign-currency figure on the USD rows.

`activity_date` is the **billing** date, and everything groups by it. `purchase_date`
is when the purchase happened, often a different month — a 13 June purchase can bill on
10 July.

Rows with `status: "pending"` are authorisations MAX has not billed yet. They have no
final amount and are excluded from `/summary`. Filter them with `?status=billed` if you
want only settled charges.

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/health` | No auth. Reports whether a token is configured, never what it is |
| GET | `/expenses` | Filter and page |
| POST | `/expenses` | Create a manual expense |
| GET | `/expenses/{id}` | One expense |
| PATCH | `/expenses/{id}` | `manual:` fully editable; `max:` only `category_id` and `note` |
| DELETE | `/expenses/{id}` | `manual:` only |
| GET | `/categories` | As supplied by MAX |
| GET | `/merchants` | Ranked by spend |
| PUT | `/merchants/{key}/category` | Categorise every charge from one merchant |
| DELETE | `/merchants/{key}/category` | Remove the rule; charges revert to MAX |
| GET | `/summary` | Totals grouped by `category`, `merchant`, `owner` or `month` |
| GET | `/stats` | Row counts and date range |
| GET | `/openapi.json` | The spec |

### Filtering `/expenses`

`from`, `to` (YYYY-MM-DD, on `activity_date`) · `owner` · `category_id` ·
`merchant_key` · `source` (`max`/`manual`) · `status` (`billed`/`pending`) ·
`type` (`charge`/`refund`) · `q` (substring on merchant name or note) ·
`limit` (max 1000, default 100) · `offset`.

The response carries `total` — the count matching the filter, not the page — plus
`next_offset`, which is `null` on the last page. Page with those rather than guessing.

## Creating an expense

```bash
curl -X POST http://server:5000/api/v1/expenses \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"activity_date":"2026-09-20","merchant_name":"מכולת","amount":48.9,
       "account_owner":"דני","category_id":7,"note":"מזומן"}'
```

Required: `activity_date`, `merchant_name`, `amount`, `account_owner`.
Optional: `category_id`, `note`, `currency` (default `ILS`).

### Idempotency

Send an `Idempotency-Key` header. The first request with that key is executed and its
response stored; **any repeat returns the same response without creating a second
expense**, flagged with `idempotent_replay: true`.

This matters for agents specifically. An agent that retries after a timeout has no way
to know whether the first attempt landed; without an idempotency key, the safe-looking
retry silently double-posts to your ledger. Use a fresh UUID per logical expense, not
per HTTP attempt.

## Example: what did we spend on food this quarter

```bash
curl -s -H "Authorization: Bearer $API_TOKEN" \
  "http://server:5000/api/v1/summary?group_by=category&from=2026-07-01&to=2026-09-30"
```

Each row carries `key`, `label`, `count`, `total` and `refunds`. Refunds keep their
negative sign and so net out of `total` — the figure is what was actually spent, and
`refunds` says how many credits are folded into it.
