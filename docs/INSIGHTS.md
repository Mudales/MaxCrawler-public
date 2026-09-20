# Insights

Month-over-month movement, category trends and outlier detection, in `insights.py`.
Computed from **billed transactions only** — a pending authorisation has no final
amount, and counting it would move a total that has not happened yet.

Three decisions shape everything here. Each answers something this data actually does.

## 1. Months are compared whole, never extrapolated

MAX bills in batches, not continuously. **Most charges land on the 8th of
the month and the rest on the 15th**, because each account has its own billing day:

| Account | Billing day |
| --- | --- |
| נועה | 8th |
| דני | 15th |

So a month that is "20% elapsed" by the calendar may already hold one account's entire
spend and none of the other's. On 10 October the data held one account's whole bill — not a third of October,
but 100% of one account and 0% of the other. Scaling that by days elapsed would produce
a confident, wrong number.

Instead an incomplete month is **excluded from every baseline** and reported separately,
naming which accounts have not billed yet:

```json
"partial": { "2026-10": ["דני"] }
```

### Deciding completeness

Rather than guess from the calendar, the code asks the data. An account is *expected*
in a month if it billed in each of the three preceding months; the month is incomplete
if such an account is missing from it.

There is deliberately **no** blanket "the current month is always partial" rule. Because
billing lands on the 8th and the 15th, by mid-month both accounts have usually charged
and the month genuinely is comparable — the blanket rule would discard the most recent
month every single time. On 20 September, September was complete and October was not.

## 2. Baselines are medians, not means

Category spending is heavily skewed:

| Category | Median charge | Mean charge | Max |
| --- | --- | --- | --- |
| מזון וצריכה | ₪45 | ₪140 | ₪1,100 |
| פנאי, בידור וספורט | ₪10 | ₪60 | ₪900 |
| העברת כספים | ₪50 | ₪140 | ₪2,000 |

A mean baseline sits above most months, and a standard deviation is dominated by the
very outliers it is meant to find. Every baseline here is a median, and spread is
measured with MAD (median absolute deviation).

## 3. An outlier must be statistically odd **and** materially large

A robust z-score on its own over-fires. פנאי, בידור וספורט is mostly ₪10 app
subscriptions, giving a MAD of ₪4 — on that scale an ordinary ₪60 purchase scores
z ≈ 8 and gets reported. Nobody needs to be told about a ₪60 charge.

So every detector requires a money-terms threshold as well as a statistical one, plus a
minimum sample before it says anything. There is also a **MAD floor of ₪25**: without
it, a category of near-identical small charges has a MAD near zero and every ordinary
purchase scores as infinitely unusual.

The result is 2–14 flags per month on this dataset rather than hundreds.

## Detectors

| Type | Fires when | Thresholds |
| --- | --- | --- |
| `large_for_category` | One charge is unusual for its category | z ≥ 3.5, ≥ ₪200, ≥ 3× the category median, category has ≥ 20 charges |
| `merchant_spike` | A charge far above what this merchant usually costs | ≥ 2.5× and ≥ ₪100 above the merchant median, ≥ 5 prior charges |
| `recurring_change` | A standing charge changed price | ≥ 4 charges across ≥ 3 months, all previous within 2% of each other, change ≥ ₪5 and ≥ 5% |
| `new_merchant` | First-ever charge from a merchant | ≥ ₪300 |
| `category_jump` | A category's month total jumped | ≥ 1.75× and ≥ ₪300 above its median, ≥ 3 months of history |

`recurring_change` is the one worth calling out: a subscription that creeps up is
exactly the spending nobody re-examines, and it is invisible in a monthly total.

Refunds are never flagged as overspending — a large credit is good news. They still net
into category totals, because that is what was actually spent.

All thresholds are constants at the top of `insights.py`, collected there because they
are judgement calls about what deserves attention, not facts.

## Trends

`category_trends()` compares the latest complete month against the **median of up to 6
preceding complete months**, so one unusual month does not reset what normal means.

A row is `material` only if the change clears both ₪150 and 15%. A category with fewer
than 3 months of history returns `enough_history: false` instead of a percentage that
would read as a finding.

`pct` is `null` when the baseline is zero — a category that was dormant and now has
spending. The UI shows that as "חדש" rather than a division by zero dressed up as
infinity.

## Any month, not just the latest

All three endpoints take `?month=YYYY-MM` and default to the most recent complete
month. The dashboard wires this to the header's month selector, so the whole page
talks about the same month; "כל הזמן" means the latest complete one.

Baselines are always built from complete months **strictly before** the target, so
asking about June 2024 compares it against May 2024 and June 2023 — never against
anything that happened afterwards.

A requested month is honoured even when it is incomplete, because the caller asked for
it, but the response says so:

```json
"latest": { "month": "2026-10", "is_partial": true, "awaiting": ["דני"] }
```

The UI labels that month "(חלקי)" and warns that comparisons against it are not
reliable, rather than presenting a half month as a full one.

## API

| Endpoint | Returns |
| --- | --- |
| `GET /api/insights/overview` | Monthly series, completeness, and the latest complete month vs previous month / same month last year / 12-month median |
| `GET /api/insights/trends` | Per-category movement against its own median |
| `GET /api/insights/anomalies` | Flags, most severe first |

All three take `?owner=` to scope to one account and `?month=YYYY-MM` to pick the
month reported on. The same three exist under
`/api/v1/insights/...` behind the bearer token — see [API.md](API.md).

**Read `completeness` before using any figure.** A month listed under `partial` is
reported for visibility and is never used as a baseline.
