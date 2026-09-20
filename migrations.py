"""
Schema migrations — ordered, recorded, and backed up before they run.

Design
------
Every migration is an (version, name, function) triple in MIGRATIONS, applied in
version order exactly once. The `schema_version` table records what has run, so the
runner is safe to call on every startup: already-applied migrations are skipped.

Before the first pending migration of a run, the whole database file is copied to
`.backups/transactions.db.<timestamp>.pre-migration.bak`. One backup per run, not per
migration — the run is the unit you would roll back to.

Each migration runs inside its own transaction. If it raises, that migration is rolled
back and the run stops; earlier migrations in the same run stay applied and recorded,
which is why migrations must be independent and idempotent where cheap.

Adding a migration
------------------
1. Append to MIGRATIONS with the next version number. Never renumber or edit an
   applied migration — write a new one that corrects it.
2. Make it tolerant of partial state (`_add_column` below is a no-op if the column
   exists), so a half-finished run can be re-run.
3. Note in the docstring what it cannot undo. Anything that deletes rows should be
   reviewable first — see migration 3.

Rolling back
------------
There is no down-migration machinery on purpose: at this size, restoring the
pre-migration backup is simpler and less error-prone than maintaining reverse scripts.
    docker compose down
    cp .backups/transactions.db.<timestamp>.pre-migration.bak transactions.db
    docker compose up -d
"""
import json
import logging
import os
import shutil
import sqlite3
from datetime import datetime, timezone

from merchants import merchant_key_from_row
from max_categories import (
    fetch_categories, emoji_for, LOCAL_CATEGORY_BASE,
)

logger = logging.getLogger(__name__)

BACKUP_DIR = ".backups"


# ── helpers ───────────────────────────────────────────────────────────────────

def _columns(conn, table: str) -> set:
    return {r[1] for r in conn.execute(f"PRAGMA table_info({table})")}


def _add_column(conn, table: str, column: str, definition: str) -> bool:
    """Add a column unless it is already there. Returns True if it was added."""
    if column in _columns(conn, table):
        return False
    conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
    return True


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def backup_database(db_path: str, suffix: str = "bak") -> str:
    """Copy the database file next to it under .backups/. Returns the backup path."""
    directory = os.path.dirname(os.path.abspath(db_path))
    backup_dir = os.path.join(directory, BACKUP_DIR)
    os.makedirs(backup_dir, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    name = f"{os.path.basename(db_path)}.{stamp}.{suffix}"
    target = os.path.join(backup_dir, name)
    shutil.copy2(db_path, target)
    logger.info("Database backed up to %s", target)
    return target


# ── migration 1 ───────────────────────────────────────────────────────────────

def _m001_category_and_merchant_tables(conn):
    """Merchant rules, and honesty about where a category name came from.

    `categories.name_source` exists because the names in this table were previously
    guessed and did not match MAX's own labels — cat 7 was stored as "קניות כלליות"
    while MAX calls it "מזון וצריכה". Recording the provenance means the UI can show
    which names are confirmed and which still need a human to look at them, instead of
    presenting every guess with equal confidence.

    `categories.active` supports collapsing the list: an unused or redundant category
    is deactivated, never deleted, so historical rows keep resolving.

    `categories.parent_id` is unused today. It is here so grouping categories later is
    an UPDATE rather than a migration of every reference.
    """
    conn.execute("""
        CREATE TABLE IF NOT EXISTS merchant_rules (
            merchant_key  TEXT PRIMARY KEY,
            category_id   INTEGER NOT NULL,
            display_name  TEXT,
            note          TEXT,
            created_at    TEXT,
            updated_at    TEXT
        )
    """)
    _add_column(conn, "categories", "name_source", "TEXT DEFAULT 'inferred'")
    _add_column(conn, "categories", "active", "INTEGER DEFAULT 1")
    _add_column(conn, "categories", "parent_id", "INTEGER")

    # Names confirmed against MAX's own web UI on 2026-09-20. Everything else keeps
    # whatever name it has and stays marked 'inferred' until a human confirms it.
    confirmed = {
        7:  ("🛒", "מזון וצריכה"),
        10: ("🚗", "תחבורה ורכבים"),
        13: ("📞", "שירותי תקשורת"),
        17: ("🏦", "העברת כספים"),
    }
    for cat_id, (icon, name) in confirmed.items():
        conn.execute(
            "UPDATE categories SET name = ?, icon = ?, name_source = 'max' WHERE id = ?",
            (name, icon, cat_id),
        )


# ── migration 2 ───────────────────────────────────────────────────────────────

def _m002_transaction_data_layer(conn):
    """Derive the fields the dashboard needs from raw_json, and record them.

    Nothing here is invented: every value is read out of `raw_json`, which is never
    modified. Re-running the backfill after changing the rules is therefore safe, and
    is the intended way to correct a derivation mistake.

    Columns added to `transactions`:

      uid            MAX's own transaction id. Present on most rows. It is
                     assigned at authorisation and kept when the charge is billed,
                     which is what lets a pending row be reconciled to its billed one
                     (migration 3). NOT unique on its own: a charge and its later
                     cancellation share a uid, so it is never used as a primary key.
      status         'billed' or 'pending'. MAX marks unbilled authorisations with
                     tableType=10, amount=NULL and paymentDate=NULL. Those rows were
                     previously stored with an empty activity_date and amount 0.0,
                     putting them in a phantom month; they are now dated by
                     purchase_date and excluded from totals by status.
      txn_type       'charge' or 'refund'. A few dozen rows carry a negative amount. The sign is
                     left exactly as it is; this only labels it so refunds can be shown
                     as refunds instead of silently shrinking a category.
      table_type     MAX's raw tableType, kept so the status derivation is auditable.
      merchant_key   Stable merchant identity — see merchants.py.
      merchant_number
      merchant_display
      max_category_id  MAX's original categoryId, copied verbatim and never written to
                     again. `category_id` stays the effective, possibly overridden
                     value; this is what it would be without any override, so an
                     override can always be undone.
      category_source  'max', 'merchant_rule' or 'manual' — which layer decided the
                     effective category.

    On money: `amount` is the ILS amount charged, `original_amount` is the amount in
    `currency` (a few dozen rows are USD). They are deliberately not merged.
    """
    for column, definition in [
        ("uid",              "TEXT"),
        ("status",           "TEXT DEFAULT 'billed'"),
        ("txn_type",         "TEXT DEFAULT 'charge'"),
        ("table_type",       "INTEGER"),
        ("merchant_key",     "TEXT"),
        ("merchant_number",  "TEXT"),
        ("merchant_display", "TEXT"),
        ("max_category_id",  "INTEGER"),
        ("category_source",  "TEXT DEFAULT 'max'"),
    ]:
        _add_column(conn, "transactions", column, definition)

    _add_column(conn, "manual_expenses", "category_source", "TEXT DEFAULT 'manual'")

    rows = conn.execute("SELECT id, raw_json, amount, category_id FROM transactions").fetchall()
    updated = 0
    for txn_id, raw, amount, category_id in rows:
        try:
            txn = json.loads(raw)
        except (TypeError, ValueError):
            logger.warning("Row %s has unreadable raw_json; left as-is", txn_id)
            continue

        md = txn.get("merchantData") or {}
        table_type = txn.get("tableType")
        is_pending = table_type == 10

        # A pending authorisation has no payment date; date it by when it happened.
        activity_date = (txn.get("paymentDate") or "")[:10]
        if is_pending and not activity_date:
            activity_date = (txn.get("purchaseDate") or "")[:10]

        commercial = (md.get("merchantCommercialName") or "").strip()

        # A stored category_id that differs from MAX's own categoryId can only have
        # got there one way: someone recategorised that charge in the UI before this
        # migration existed. Labelling it 'max' would discard that decision the first
        # time a merchant rule swept the merchant, so it is recognised as 'manual'.
        raw_category = txn.get("categoryId", 0)
        source = "manual" if (category_id is not None
                              and category_id != raw_category) else "max"

        conn.execute(
            """UPDATE transactions SET
                   uid = ?, status = ?, txn_type = ?, table_type = ?,
                   merchant_key = ?, merchant_number = ?, merchant_display = ?,
                   max_category_id = ?, category_source = ?,
                   activity_date = ?
               WHERE id = ?""",
            (
                txn.get("uid") or None,
                "pending" if is_pending else "billed",
                "refund" if (amount or 0) < 0 else "charge",
                table_type,
                merchant_key_from_row(md.get("merchantNumber", ""), txn.get("merchantName", "")),
                (md.get("merchantNumber") or "").strip() or None,
                commercial or (txn.get("merchantName") or "").strip(),
                raw_category,
                source,
                activity_date,
                txn_id,
            ),
        )
        updated += 1

    conn.execute("CREATE INDEX IF NOT EXISTS idx_txn_merchant_key ON transactions(merchant_key)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_txn_uid          ON transactions(uid)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_txn_activity     ON transactions(activity_date)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_txn_status       ON transactions(status)")
    logger.info("Backfilled %d transactions", updated)


# ── migration 3 ───────────────────────────────────────────────────────────────

def _m003_reconcile_pending_duplicates(conn):
    """Delete pending rows whose charge has since been billed.

    THIS DELETES ROWS. Reviewed and approved on 2026-09-20; see docs/DATA-MODEL.md.

    A pending authorisation carries no `arn` and no `refNbr`, so `_row_id()` fell
    through to a composite key built from an empty date and a NULL amount. When the
    charge was billed weeks later it arrived with a real `arn`, hashed differently, and
    was inserted as a second row rather than recognised as the same purchase.

    The two rows are matched on `uid`, which MAX keeps stable from authorisation to
    billing. That matters: matching on merchant name and purchase date instead would
    have missed three of them, because the merchant name itself changes between the two
    ("florist" billed as "פרחי", "סטודיו אור ופרח" billed as "ORPERACH").

    The billed row is authoritative — it has the final amount and the billing date — so
    the pending copy is the one that goes. Rows with no billed counterpart stay.

    Charge/refund pairs also share a uid, so the match is deliberately restricted to
    pending-against-billed and can never collapse a refund into its charge.
    """
    victims = conn.execute("""
        SELECT p.id, p.merchant_name, p.uid
        FROM transactions p
        WHERE p.status = 'pending'
          AND p.uid IS NOT NULL
          AND EXISTS (
              SELECT 1 FROM transactions b
              WHERE b.uid = p.uid AND b.status = 'billed'
          )
    """).fetchall()

    for txn_id, merchant, uid in victims:
        logger.info("Removing reconciled pending row: %s (uid %s)", merchant, uid)
    conn.executemany(
        "DELETE FROM transactions WHERE id = ?", [(v[0],) for v in victims]
    )
    logger.info("Deleted %d reconciled pending duplicates", len(victims))


# ── migration 4 ───────────────────────────────────────────────────────────────

# Concepts MAX has no category for. They only ever appear on manually entered
# expenses. Ids sit above LOCAL_CATEGORY_BASE so MAX can add categories 23, 24, ...
# without ever colliding with them.
LOCAL_CATEGORIES = [
    (LOCAL_CATEGORY_BASE + 1, "🎓", "חינוך וגנים"),
    (LOCAL_CATEGORY_BASE + 2, "🏠", "שכר דירה"),
]

# Local category ids that were squatting inside MAX's range, and where they go.
# 19 was "חינוך" locally; MAX calls 19 קוסמטיקה וטיפוח, so leaving גן הילדים there would
# file tens of thousands of shekels of childcare under cosmetics.
LOCAL_REMAP = {
    19: LOCAL_CATEGORY_BASE + 1,   # חינוך      -> local חינוך וגנים
    26: LOCAL_CATEGORY_BASE + 2,   # שכר דירה   -> local שכר דירה
}


def _m004_adopt_max_categories(conn):
    """Replace every category name with MAX's own, and drop local overrides.

    THIS OVERWRITES USER DATA. Requested explicitly on 2026-09-20: take the categories
    exactly as the card issuer supplies them, and correct by merchant rule afterwards.

    Three things happen, in this order, and the order matters.

    1. Local concepts move out of MAX's id range. `manual_expenses` and
       `recurring_expenses` rows sitting on ids 19 and 26 are remapped to ids above
       LOCAL_CATEGORY_BASE first, *before* those ids are renamed. Skipping this would
       silently refile childcare entries as קוסמטיקה וטיפוח and rent entries as
       whatever MAX puts at 26 next.

    2. Categories 1-22 are overwritten with MAX's names and colours, fetched live from
       `/api/contents/getCategories`. Local guesses are gone: category 7 stops being
       "קניות כלליות" and becomes מזון וצריכה, 1 stops being "מזון וסופרמרקטים" and
       becomes ביטוח.

    3. Per-transaction overrides are cleared — `category_id` returns to
       `max_category_id` and `category_source` to 'max'.

    Step 3 is deliberate, not collateral. All the overrides were compensating for the
    wrong names: dozens of charges at סופר השכונה צפון had been moved by hand from MAX's category 7
    to category 1 because 7 was mislabelled "קניות כלליות" and 1 was mislabelled
    "מזון וסופרמרקטים". With the real names in place those edits are not corrections
    any more, they are errors. The previous values are recoverable from the
    pre-migration backup, and the rows affected are listed in the log.
    """
    _add_column(conn, "categories", "color", "TEXT")

    # 1. Move local concepts out of MAX's range, before any renaming.
    for local_id, icon, name in LOCAL_CATEGORIES:
        conn.execute(
            "INSERT INTO categories (id, icon, name, name_source, active) "
            "VALUES (?,?,?,'user',1) ON CONFLICT(id) DO UPDATE SET "
            "name = excluded.name, icon = excluded.icon",
            (local_id, icon, name),
        )
    for old_id, new_id in LOCAL_REMAP.items():
        for table in ("manual_expenses", "recurring_expenses"):
            cur = conn.execute(
                f"UPDATE {table} SET category_id = ? WHERE category_id = ?",
                (new_id, old_id),
            )
            if cur.rowcount:
                logger.info("Remapped %d %s rows: category %d -> %d",
                            cur.rowcount, table, old_id, new_id)

    # Two manual cash entries for a supermarket sat on category 1 for the same reason the
    # transaction overrides did. Under MAX's names category 1 is ביטוח; these are food.
    cur = conn.execute(
        "UPDATE manual_expenses SET category_id = 7 "
        "WHERE category_id = 1 AND merchant_name LIKE '%סופר השכונה%'"
    )
    if cur.rowcount:
        logger.info("Moved %d manual cash entries from category 1 to 7", cur.rowcount)

    # 2. Adopt MAX's names and colours.
    for cat_id, name, color in fetch_categories():
        conn.execute(
            "INSERT INTO categories (id, icon, name, color, name_source, active) "
            "VALUES (?,?,?,?,'max',1) ON CONFLICT(id) DO UPDATE SET "
            "name = excluded.name, icon = excluded.icon, color = excluded.color, "
            "name_source = 'max', active = 1",
            (cat_id, emoji_for(cat_id), name, color),
        )

    # Id 0 is not a MAX category. It stays as the fallback for anything unresolvable,
    # but inactive so it does not clutter a category picker.
    conn.execute(
        "INSERT INTO categories (id, icon, name, name_source, active) "
        "VALUES (0,'📦','לא מסווג','user',0) ON CONFLICT(id) DO UPDATE SET "
        "name = 'לא מסווג', active = 0"
    )

    # Leftover local placeholders inside MAX's range that nothing references any more.
    for stale in (23, 24, 25, 26):
        in_use = conn.execute(
            "SELECT (SELECT COUNT(*) FROM transactions WHERE category_id = ?) "
            "     + (SELECT COUNT(*) FROM manual_expenses WHERE category_id = ?) "
            "     + (SELECT COUNT(*) FROM recurring_expenses WHERE category_id = ?)",
            (stale, stale, stale),
        ).fetchone()[0]
        if in_use:
            logger.warning("Category %d still has %d rows; keeping it", stale, in_use)
        else:
            conn.execute("DELETE FROM categories WHERE id = ?", (stale,))

    # 3. Clear per-transaction overrides.
    overrides = conn.execute(
        """SELECT merchant_name, category_id, max_category_id, COUNT(*)
           FROM transactions WHERE category_source = 'manual'
           GROUP BY merchant_name, category_id, max_category_id
           ORDER BY COUNT(*) DESC"""
    ).fetchall()
    for merchant, was, now, count in overrides:
        logger.info("Clearing override: %s x%d (was %s, MAX says %s)",
                    merchant, count, was, now)
    cur = conn.execute(
        "UPDATE transactions SET category_id = max_category_id, category_source = 'max' "
        "WHERE category_source = 'manual'"
    )
    logger.info("Cleared %d per-transaction overrides", cur.rowcount)


MIGRATIONS = [
    (1, "category_and_merchant_tables",   _m001_category_and_merchant_tables),
    (2, "transaction_data_layer",         _m002_transaction_data_layer),
    (3, "reconcile_pending_duplicates",   _m003_reconcile_pending_duplicates),
    (4, "adopt_max_categories",           _m004_adopt_max_categories),
]


# ── runner ────────────────────────────────────────────────────────────────────

def _applied_versions(conn) -> set:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS schema_version (
            version     INTEGER PRIMARY KEY,
            name        TEXT NOT NULL,
            applied_at  TEXT NOT NULL
        )
    """)
    return {r[0] for r in conn.execute("SELECT version FROM schema_version")}


def pending_migrations(db_path: str) -> list:
    """Which migrations would run, without running them."""
    conn = sqlite3.connect(db_path)
    try:
        applied = _applied_versions(conn)
        conn.commit()
    finally:
        conn.close()
    return [(v, n) for v, n, _ in MIGRATIONS if v not in applied]


def run_migrations(db_path: str) -> list:
    """Apply every pending migration in order. Returns the names of those applied.

    Backs the database up once before the first pending migration. Each migration is
    committed separately; a failure stops the run and leaves earlier ones applied.
    """
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA foreign_keys = ON")
    applied_now = []
    try:
        applied = _applied_versions(conn)
        conn.commit()
        outstanding = [(v, n, fn) for v, n, fn in MIGRATIONS if v not in applied]
        if not outstanding:
            return []

        backup_database(db_path, suffix="pre-migration.bak")

        for version, name, fn in outstanding:
            logger.info("Applying migration %d: %s", version, name)
            try:
                fn(conn)
                conn.execute(
                    "INSERT INTO schema_version (version, name, applied_at) VALUES (?,?,?)",
                    (version, name, _utc_now()),
                )
                conn.commit()
                applied_now.append(f"{version}:{name}")
            except Exception:
                conn.rollback()
                logger.exception("Migration %d (%s) failed; run stopped", version, name)
                raise
    finally:
        conn.close()
    return applied_now
