# Categories

## The decision

**MAX's own `categoryId` is the default source of truth.** The dashboard does not
maintain a parallel taxonomy.

This was measured before it was decided. Across several hundred merchants, only **about 2%** ever receive
more than one category from MAX, and most of those are a single outlier charge against
a long consistent history:

| Merchant | MAX's categories |
| --- | --- |
| חנות ריהוט | 4 ×30, 20 ×2 |
| שירות ענן | 9 ×20, 6 ×1 |
| מנוי אפליקציה | 9 ×24, 6 ×1 |
| העברה ב-BIT | 17 ×50, 14 ×1 |
| תחבורה ציבורית | 10 ×30, 11 ×1 |

That is ~98% per-merchant consistency, which is good enough to trust and correct by
exception.

### What the earlier analysis got wrong

An initial pass reported about twice as many inconsistent merchants, including `סופר השכונה צפון` split roughly in half
across two categories. That was measured on `category_id` — the *effective* value,
which already included the user's own edits — not on MAX's raw `categoryId`. MAX had in
fact filed all of those charges under category 7, consistently.

All such overrides were cleared by migration 4, on the instruction to take the
issuer's categories as given and correct by merchant rule instead. Those edits had
a cause: the local `categories` table had been filled with guessed
names, and category 7 was labelled "קניות כלליות" while category 1 was labelled
"מזון וסופרמרקטים". Supermarket charges were being moved by hand from 7 to 1 to
compensate for a naming bug. MAX calls category 7 **מזון וצריכה**.

## Resolution order

`category_id` always holds the resolved, effective value, so queries and sums read it
directly. `category_source` records which layer decided it.

| Priority | `category_source` | Set by |
| --- | --- | --- |
| 1 | `manual` | A human categorised this one transaction |
| 2 | `merchant_rule` | A human categorised every charge from this merchant |
| 3 | `max` | MAX's own `categoryId` |

`max_category_id` keeps MAX's original untouched, so every override is reversible:

- `DELETE /api/transaction/<id>/category` drops a per-transaction override and falls
  back to the merchant rule, or to MAX.
- `DELETE /api/merchant-rules/<key>` drops a rule and returns every affected charge to
  `max_category_id` — except rows marked `manual`, which are the stronger statement and
  are left alone.

A merchant rule is applied at insert time during a sync, so a new charge from a known
merchant is categorised immediately rather than appearing under MAX's category first.

## Merchant identity

A rule keys on `merchant_key`, not on the display name, because MAX writes the same
shop's name several different ways:

```
merchant_key = "mn:<merchantNumber>"   when MAX supplied a real merchant number
             = "nm:<normalised name>"  otherwise (about one row in nine)
```

Real cases from this database that name matching would have split in two:

| `merchant_key` | Names seen |
| --- | --- |
| `mn:004417730` | `חולון SUNNY`, `חולון SUNNI` |
| `mn:000718364` | `ORION ביטוח חיים / בריאות`, `אוריון ביטוח חיים` |
| `mn:005902118` | `ORPERACH`, `סטודיו אור ופרח` |

`normalise_name()` is deliberately conservative. It strips what provably varies between
charges at one shop — the trailing country code and processor reference on foreign
transactions, company-form suffixes, punctuation — and nothing else. It does **not**
strip branch or city names: `סופר השכונה צפון` and `סופר השכונה דרום` stay distinct,
because those are different shops you may want to budget separately.

Changing these rules is safe. `merchant_key` is derived from `raw_json` and can be
rebuilt. A rule keyed on a stale key stops matching; it is not corrupted.

## Category names come from MAX

All 22 names, colours and ids are fetched from MAX, not written here:

    GET https://www.max.co.il/api/contents/getCategories

Public, unauthenticated, and returns `id`, `name` and `color` per category. The `id` is
the same `categoryId` on every transaction, so this is the authoritative name.

Finding it was not obvious and is worth recording. The transaction table renders a
category through `getCategoryName(categoryId)`, which reads a cached
`transactionService.categories`; that cache is filled from `/contents/getCategories`.
A different method in the main bundle, `getCategories()`, calls `/CardCategories` —
that one 404s and refers to *credit card* categories, not transaction ones. Neither the
names nor the ids appear anywhere in the JavaScript bundles, so grepping for them finds
nothing.

`max_categories.py` fetches the list and keeps a dated snapshot as a fallback, so a
sync never fails because a name lookup did. `POST /api/categories/refresh` re-fetches
on demand; ids 1-22 are updated, anything a human renamed (`name_source = 'user'`) is
left alone.

### The 22

| ID | Name | ID | Name |
| --- | --- | --- | --- |
| 1 | ביטוח | 12 | רפואה ובתי מרקחת |
| 2 | דלק, חשמל וגז | 13 | שירותי תקשורת |
| 3 | אופנה | 14 | שונות |
| 4 | עיצוב הבית | 15 | מוצרי אשראי max |
| 5 | טיסות ותיירות | 16 | משיכת מזומן |
| 6 | חשמל ומחשבים | 17 | העברת כספים |
| 7 | מזון וצריכה | 18 | חיות מחמד |
| 8 | ספרים ודפוס | 19 | קוסמטיקה וטיפוח |
| 9 | פנאי, בידור וספורט | 20 | מסעדות, קפה וברים |
| 10 | תחבורה ורכבים | 21 | מט"ח |
| 11 | עירייה וממשלה | 22 | מוצרי max |

Adopting them removed the duplicates the guessed names had created: "מזון וסופרמרקטים",
"קניות כלליות" and "סופרמרקט" were three labels for what MAX calls one category,
מזון וצריכה — now a single group of several hundred transactions.

## Local categories

MAX has no category for rent or childcare, which exist here only as manually entered
expenses. Those live at ids at or above `LOCAL_CATEGORY_BASE` (1000), so MAX can add
categories 23, 24, ... without ever colliding with them.

| ID | Name | Why |
| --- | --- | --- |
| 1001 | חינוך וגנים | manual entries and recurring rules for a kindergarten |
| 1002 | שכר דירה | manual entries and a recurring rule |

Both previously squatted inside MAX's range, at 19 and 26. Migration 4 moved them out
**before** renaming ids 1-22 — otherwise tens of thousands of shekels of childcare would have been refiled
as קוסמטיקה וטיפוח, which is what MAX calls category 19.

Id 0 is not a MAX category. It remains as the fallback for anything unresolvable, but
inactive so it does not appear in a category picker.

## Reducing the number of categories

`GET /api/categories/usage` returns each category with its transaction count and total,
which is the basis for deciding what to merge. `categories.active` exists so an unused
or redundant category can be hidden without being deleted — historical rows keep
resolving, which a delete would break.

`categories.parent_id` is unused today. It is there so grouping categories under
parents later is an UPDATE rather than a migration of every reference.
