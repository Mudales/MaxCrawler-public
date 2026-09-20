# Data model

How a MAX transaction becomes a row, what each field means, and which fields are
derived (safe to rebuild) versus authoritative (never overwritten).

## The one rule

`raw_json` holds MAX's response for a transaction, exactly as received, and is **never
modified**. Every other column on `transactions` is derived from it. If a derivation
turns out to be wrong, the fix is to change the rule and re-run the backfill — no data
is lost, because the source is still there.

Two columns are the exception and hold human decisions, not derivations:
`category_id` (when `category_source = 'manual'`) and `note`.

## `transactions`

| Column | Source | Meaning |
| --- | --- | --- |
| `id` | derived | Primary key. See *Identity* below. |
| `uid` | `uid` | MAX's own transaction id. **Not unique** — see *Identity*. |
| `card_number` | `shortCardNumber` | Last 4 digits. |
| `activity_date` | `paymentDate` | **Billing date.** Monthly totals group by this. |
| `purchase_date` | `purchaseDate` | When the purchase happened. Often a different month. |
| `merchant_name` | `merchantName` | The terminal's label. Varies between charges. |
| `merchant_display` | `merchantCommercialName` or `merchantName` | Best human-readable name. |
| `merchant_number` | `merchantData.merchantNumber` | Israeli merchant registration, or NULL. |
| `merchant_key` | derived | Stable shop identity. See `merchants.py`. |
| `amount` | `actualPaymentAmount` | **ILS charged.** Every total sums this. Negative = refund. |
| `original_amount` | `originalAmount` | Amount in `currency`. Equals `amount` for ILS rows. |
| `currency` | `originalCurrency` | `ILS`, or `USD` on a few dozen rows. |
| `plan_name` | `planName` | רגילה / תשלומים / חיוב חודשי / חיוב עסקות מיידי. |
| `installments` | `dealData.originalTerm` | **Always 1 — see *Known gaps*.** |
| `category_id` | resolved | The **effective** category. Read this. |
| `max_category_id` | `categoryId` | MAX's own, verbatim. Never written after insert. |
| `category_source` | derived | `max`, `merchant_rule` or `manual`. |
| `status` | derived from `tableType` | `billed` or `pending`. |
| `txn_type` | derived from sign | `charge` or `refund`. |
| `table_type` | `tableType` | Kept raw so the `status` derivation stays auditable. |
| `account_owner` | sync | Which configured account this came from. |
| `note` | human | Free text. |
| `raw_json` | MAX | The whole response object. |

## Identity

`id` is assigned by `_row_id()` from the most durable reference available:

1. **`arn`** — the card network's Acquirer Reference Number. Globally unique, assigned
   by the acquirer, never regenerated. Covers nearly every row.
2. **`refNbr`** — the acquirer's own reference.
3. **`uid:<uid>`** — MAX's internal id.
4. A composite of card, date, merchant and amount.

`runtimeReference.id` looks like an id and is not one: MAX regenerates it on every API
call, so keying on it would re-insert every transaction on every sync.

**`uid` is not unique.** A charge and its later cancellation share one — three such
pairs exist in this database. That is why `uid` sits below `arn` and `refNbr` in the
chain, and why reconciliation (below) is restricted to pending rows.

## Pending authorisations

MAX returns not-yet-billed authorisations with `tableType = 10`, `amount = NULL` and
`paymentDate = NULL`. They are real future charges and are kept, with:

- `status = 'pending'`
- `activity_date` taken from `purchase_date`, so they land in a real month
- exclusion from totals by `status`, since they have no final amount

**Reconciliation.** When the charge is finally billed it arrives with a real `arn`,
which hashes to a different `id` than the pending row had — so it used to be inserted
*beside* the pending row rather than replacing it. 16 such duplicate pairs had
accumulated and were removed by migration 3.

`upsert()` now prevents this: before inserting a billed row it deletes any **pending**
row with the same `uid`. Matching on `uid` rather than on merchant and date matters —
the merchant name itself changes between authorisation and billing:

    "florist"                 billed as  "פרחי"
    "סטודיו אור ופרח"     billed as  "ORPERACH"

A pending row with no `uid` at all can never be reconciled automatically. There is one
such row today; it will simply sit as pending until deleted by hand.

## Money

`amount` is the ILS figure and is what every total sums. `original_amount` with
`currency` is the foreign-currency figure for the USD rows. They are deliberately
kept apart: merging them would make `SUM(amount)` meaningless.

Refunds keep their negative sign so they net out of totals correctly. `txn_type`
exists so they can also be *shown* as refunds rather than silently shrinking a
category — a few dozen rows.

## Known gaps

- **`installments` is always 1.** It reads `dealData.originalTerm`, which MAX returns
  as `null` on every row in this database, including the seven with
  `planName = 'תשלומים'`. The real signal is `dealData.amountLeft` (the balance still
  to be charged) combined with `originalAmount` vs `actualPaymentAmount`. Deriving
  instalment counts from those is not done yet.
- **`merchant_number` is a placeholder on about one row in nine**, mostly foreign transactions with
  no Israeli registration. Those fall back to a normalised name for `merchant_key`.
