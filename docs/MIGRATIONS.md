# Migrations

Schema changes live in `migrations.py` as an ordered list of `(version, name,
function)`. The runner applies each pending one exactly once and records it in
`schema_version`, so calling it on every startup is safe — which is what
`TransactionDB._init()` does.

## What happens on a run

1. `schema_version` is created if absent, and the applied versions are read.
2. If anything is pending, the database file is copied to
   `.backups/transactions.db.<timestamp>.pre-migration.bak` — **once per run**, not per
   migration, because the run is the unit you would roll back to.
3. Each migration runs in its own transaction and is recorded on success.
4. A failure rolls that migration back and stops the run. Earlier migrations in the
   same run stay applied, which is why migrations must be independent.

## Rolling back

There is no down-migration machinery, deliberately: at this size restoring the
pre-migration backup is simpler and harder to get wrong than maintaining reverse
scripts.

```bash
cd /opt/MaxCrawler
docker compose down
cp .backups/transactions.db.<timestamp>.pre-migration.bak transactions.db
docker compose up -d
```

## Adding one

1. Append to `MIGRATIONS` with the next version number. **Never renumber or edit an
   applied migration** — write a new one that corrects it, or databases that already
   ran the old version will silently diverge from fresh ones.
2. Make it tolerant of partial state. `_add_column()` is a no-op when the column
   already exists, so a half-finished run can be re-run.
3. Anything that deletes rows should be reviewable before it runs, and should say in
   its docstring who approved it and when.

## Ordering trap

`TransactionDB._init()` creates the base tables, **then migrates, then seeds**. The
order is not arbitrary: on an existing database the `categories` table predates the
`name_source` column, and `CREATE TABLE IF NOT EXISTS` will not add a column to a table
that already exists. Seeding before migration 1 therefore fails with
`table categories has no column named name_source`. Seeding last also makes a fresh
database and an upgraded one converge on the same schema.

## Applied so far

| # | Name | What it did |
| --- | --- | --- |
| 1 | `category_and_merchant_tables` | Created `merchant_rules`. Added `name_source`, `active`, `parent_id` to `categories`. Corrected the four category names confirmed against MAX's own UI. |
| 2 | `transaction_data_layer` | Added `uid`, `status`, `txn_type`, `table_type`, `merchant_key`, `merchant_number`, `merchant_display`, `max_category_id`, `category_source`. Backfilled every row from `raw_json`, and dated pending rows by `purchase_date` instead of leaving them blank. |
| 3 | `reconcile_pending_duplicates` | **Deleted the duplicate rows.** Pending authorisations whose charge had since been billed. Approved 2026-09-20. |

| 4 | `adopt_max_categories` | **Overwrote category names and cleared every override.** Moved local concepts (חינוך, שכר דירה) to ids 1001/1002 first, then replaced names and colours for ids 1-22 with MAX's own, then reset every per-transaction override to MAX's category. Approved 2026-09-20. |

Migration 4 runs its three steps in a fixed order for a reason: remapping local
categories has to happen *before* ids 1-22 are renamed, or manual expenses sitting on
id 19 (locally "חינוך") silently become קוסמטיקה וטיפוח.

Migration 2 preserved the pre-existing per-transaction category overrides by marking
them `manual`. They were detected as rows whose stored `category_id` differed from
MAX's own `categoryId` — a difference that can only come from a human editing them in
the UI. Without that check, the first merchant rule to sweep those merchants would have
discarded the edits.
