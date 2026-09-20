"""
SQLite persistence for MAX transactions, manual expenses and recurring rules.

Category model
--------------
MAX's own `categoryId` is the default source of truth. It is right for the large
majority of charges, so the dashboard trusts it rather than maintaining a parallel
taxonomy. Where MAX is wrong, a merchant rule overrides it for every charge from that
shop at once, and a per-transaction override beats both.

Resolution order, highest priority first:

    1. manual        a user categorised this one transaction
    2. merchant_rule a user categorised everything from this merchant
    3. max           MAX's own categoryId

`category_id` always holds the resolved, effective value, so every query and sum can
read it directly. `category_source` records which of the three layers decided it, and
`max_category_id` keeps MAX's original untouched, so any override can be undone.

Money
-----
`amount`          the ILS amount actually charged. This is what every total sums.
`original_amount` the amount in `currency` — equal to `amount` for ILS rows, the
                  foreign-currency figure for the USD rows.
Negative amounts are refunds. The sign is preserved and `txn_type` labels them.

Dates
-----
`activity_date`  the billing date (MAX's `paymentDate`). Monthly figures are grouped by
                 this, matching what the bank actually debits.
`purchase_date`  when the purchase happened. Often a different month — a 13 June
                 purchase can be billed on 10 July.
For a pending authorisation there is no payment date yet, so `activity_date` is set
from `purchase_date` and the row is excluded from totals by `status`.
"""
import sqlite3
import json
import logging
from datetime import datetime, timezone

from merchants import merchant_key, display_name
from max_categories import (
    fetch_categories, emoji_for, FALLBACK_CATEGORIES, LOCAL_CATEGORY_BASE,
)
from migrations import run_migrations, backup_database

logger = logging.getLogger(__name__)


CREATE_TRANSACTIONS = """
CREATE TABLE IF NOT EXISTS transactions (
    id              TEXT PRIMARY KEY,
    card_number     TEXT,
    activity_date   TEXT,
    purchase_date   TEXT,
    merchant_name   TEXT,
    amount          REAL,
    original_amount REAL,
    currency        TEXT,
    plan_name       TEXT,
    category_id     INTEGER,
    installments    INTEGER,
    account_owner   TEXT,
    note            TEXT,
    raw_json        TEXT
);
"""

CREATE_MANUAL = """
CREATE TABLE IF NOT EXISTS manual_expenses (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_date   TEXT,
    merchant_name   TEXT,
    amount          REAL,
    currency        TEXT DEFAULT 'ILS',
    category_id     INTEGER DEFAULT 0,
    account_owner   TEXT,
    note            TEXT,
    recurring_id    INTEGER
);
"""

CREATE_RECURRING = """
CREATE TABLE IF NOT EXISTS recurring_expenses (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    merchant_name TEXT NOT NULL,
    amount        REAL NOT NULL,
    currency      TEXT DEFAULT 'ILS',
    category_id   INTEGER DEFAULT 0,
    account_owner TEXT,
    note          TEXT,
    day_of_month  INTEGER DEFAULT 1,
    active        INTEGER DEFAULT 1,
    start_ym      TEXT,
    end_ym        TEXT
);
"""

CREATE_CATEGORIES = """
CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY,
    icon        TEXT,
    name        TEXT,
    name_source TEXT DEFAULT 'inferred',
    active      INTEGER DEFAULT 1,
    parent_id   INTEGER,
    color       TEXT
);
"""

# Seed categories, used only when creating a fresh database. Ids 1-22 are MAX's own
# and their names come from MAX (see max_categories.py) — never guessed here. The
# snapshot is the fallback; migration 4 refreshes them from the live endpoint.
#
# Ids above LOCAL_CATEGORY_BASE are ours, for concepts MAX has no category for. They
# sit outside MAX's range so MAX can add categories 23, 24, ... without colliding.
#
# name_source tells the UI how much to trust a name:
#   'max'   straight from MAX's category endpoint
#   'user'  a local category, or one a human renamed
DEFAULT_CATEGORIES = (
    [(0, "📦", "לא מסווג", "user", None, 0)]
    + [(cid, emoji_for(cid), name, "max", color, 1)
       for cid, name, color in FALLBACK_CATEGORIES]
    + [(LOCAL_CATEGORY_BASE + 1, "🎓", "חינוך וגנים", "user", None, 1),
       (LOCAL_CATEGORY_BASE + 2, "🏠", "שכר דירה",    "user", None, 1)]
)


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _row_id(txn: dict) -> str:
    """Stable unique ID for a MAX transaction.

    The chain is ordered by how durable each reference is:

      arn     the card network's Acquirer Reference Number — globally unique, assigned
              by the acquirer, never regenerated. Present on nearly every row.
      refNbr  the acquirer's own reference, for rows with no ARN.
      uid     MAX's internal id. Note it is NOT unique on its own — a charge and its
              cancellation share one — so it sits below the two that are.
      composite  last resort for rows with none of the above.

    `runtimeReference.id` is deliberately absent: MAX regenerates it on every API call,
    so using it as a key would insert every transaction again on every sync.
    """
    if txn.get("arn"):
        return str(txn["arn"])
    ref = (txn.get("dealData") or {}).get("refNbr", "")
    if ref:
        return str(ref)
    uid = txn.get("uid")
    if uid:
        return f"uid:{uid}"
    card = txn.get("shortCardNumber", "")
    d = (txn.get("paymentDate") or txn.get("purchaseDate") or "")[:10]
    merchant = txn.get("merchantName", "")
    amount = txn.get("actualPaymentAmount", "")
    return f"{card}_{d}_{merchant}_{amount}"


def _parse(txn: dict, owner: str = "") -> dict:
    """Flatten one MAX transaction into the columns we store.

    Returns a dict rather than a tuple so callers cannot silently mis-order fields as
    the schema grows.
    """
    deal = txn.get("dealData") or {}
    md = txn.get("merchantData") or {}
    table_type = txn.get("tableType")
    is_pending = table_type == 10

    activity_date = (txn.get("paymentDate") or "")[:10]
    if is_pending and not activity_date:
        # A pending authorisation has no billing date yet; date it by the purchase so
        # it lands in a real month instead of an empty one.
        activity_date = (txn.get("purchaseDate") or "")[:10]

    amount = txn.get("actualPaymentAmount")
    if amount is None:
        amount = txn.get("amount") or 0.0
    category_id = txn.get("categoryId", 0)

    return {
        "id":               _row_id(txn),
        "card_number":      txn.get("shortCardNumber", ""),
        "activity_date":    activity_date,
        "purchase_date":    (txn.get("purchaseDate") or "")[:10],
        "merchant_name":    txn.get("merchantName", ""),
        "amount":           amount,
        "original_amount":  txn.get("originalAmount") or amount,
        "currency":         txn.get("originalCurrency", "ILS"),
        "plan_name":        txn.get("planName", ""),
        "category_id":      category_id,
        "max_category_id":  category_id,
        "category_source":  "max",
        "installments":     deal.get("originalTerm") or 1,
        "account_owner":    owner,
        "note":             None,
        "uid":              txn.get("uid") or None,
        "status":           "pending" if is_pending else "billed",
        "txn_type":         "refund" if (amount or 0) < 0 else "charge",
        "table_type":       table_type,
        "merchant_key":     merchant_key(txn),
        "merchant_number":  (md.get("merchantNumber") or "").strip() or None,
        "merchant_display": display_name(txn),
        "raw_json":         json.dumps(txn, ensure_ascii=False),
    }


class TransactionDB:
    def __init__(self, db_path: str = "transactions.db"):
        self.path = db_path
        self._init()

    def _init(self):
        """Create the base tables, migrate, then seed.

        Order matters. On an existing database the `categories` table predates the
        `name_source` column, and `CREATE TABLE IF NOT EXISTS` will not add it — so the
        seed has to wait until migration 1 has run. Seeding last also means a fresh
        database and an upgraded one converge on the same schema.
        """
        with self._conn() as conn:
            conn.execute(CREATE_TRANSACTIONS)
            conn.execute(CREATE_MANUAL)
            conn.execute(CREATE_CATEGORIES)
            conn.execute(CREATE_RECURRING)

        # Schema evolution lives in migrations.py, which backs the file up first.
        run_migrations(self.path)

        # INSERT OR IGNORE: seeds a new database, never overwrites an existing name.
        with self._conn() as conn:
            conn.executemany(
                "INSERT OR IGNORE INTO categories "
                "(id, icon, name, name_source, color, active) VALUES (?,?,?,?,?,?)",
                DEFAULT_CATEGORIES,
            )

    def _conn(self):
        return sqlite3.connect(self.path)

    def backup(self, suffix: str = "manual.bak") -> str:
        """Copy the database to .backups/. Used before destructive operations."""
        return backup_database(self.path, suffix=suffix)

    # ── categories ────────────────────────────────────────────────────────────

    def get_categories(self, include_inactive: bool = True) -> list:
        sql = ("SELECT id, icon, name, name_source, active, parent_id, color "
               "FROM categories")
        if not include_inactive:
            sql += " WHERE active = 1"
        sql += " ORDER BY id"
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute(sql).fetchall()]

    def update_category(self, cat_id: int, name: str, icon: str,
                        active: bool = None) -> bool:
        """Rename a category. Any human edit marks the name as confirmed."""
        with self._conn() as conn:
            conn.execute(
                "INSERT INTO categories (id, icon, name, name_source, active) "
                "VALUES (?,?,?,'user',1) "
                "ON CONFLICT(id) DO UPDATE SET "
                "  name = excluded.name, icon = excluded.icon, name_source = 'user'",
                (cat_id, icon, name),
            )
            if active is not None:
                conn.execute(
                    "UPDATE categories SET active = ? WHERE id = ?",
                    (1 if active else 0, cat_id),
                )
            return True

    def refresh_categories(self) -> dict:
        """Re-fetch MAX's category names and colours and store them.

        MAX can rename a category or add one. This keeps ids 1-22 in step without
        touching local categories (ids above LOCAL_CATEGORY_BASE) or any name a human
        has edited — `name_source = 'user'` wins over MAX.
        """
        fetched = fetch_categories()
        updated = added = 0
        with self._conn() as conn:
            existing = {
                r[0]: r[1] for r in conn.execute(
                    "SELECT id, name_source FROM categories"
                )
            }
            for cat_id, name, color in fetched:
                if existing.get(cat_id) == "user":
                    continue
                if cat_id in existing:
                    updated += 1
                else:
                    added += 1
                conn.execute(
                    "INSERT INTO categories (id, icon, name, color, name_source, active) "
                    "VALUES (?,?,?,?,'max',1) ON CONFLICT(id) DO UPDATE SET "
                    "name = excluded.name, color = excluded.color, name_source = 'max'",
                    (cat_id, emoji_for(cat_id), name, color),
                )
        return {"fetched": len(fetched), "updated": updated, "added": added}

    def category_usage(self) -> list:
        """Per category: how many transactions and how much, for deciding what to merge.

        Refunds are netted into the sum but not counted as transactions, and pending
        rows are excluded entirely — they have no amount yet.
        """
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute("""
                SELECT c.id, c.name, c.icon, c.name_source, c.active,
                       COUNT(t.id)                                        AS txn_count,
                       COALESCE(SUM(t.amount), 0)                         AS total,
                       SUM(CASE WHEN t.txn_type = 'refund' THEN 1 ELSE 0 END) AS refunds
                FROM categories c
                LEFT JOIN transactions t
                       ON t.category_id = c.id AND t.status = 'billed'
                GROUP BY c.id
                ORDER BY total DESC
            """).fetchall()]

    # ── merchant rules ────────────────────────────────────────────────────────

    def get_merchant_rules(self) -> list:
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute(
                "SELECT * FROM merchant_rules ORDER BY display_name"
            ).fetchall()]

    def set_merchant_category(self, key: str, cat_id: int,
                              display: str = "", note: str = "") -> int:
        """Categorise every charge from one merchant, now and in future syncs.

        Per-transaction overrides are left alone: a row whose `category_source` is
        'manual' was deliberately set by a human on that one charge, and a merchant-wide
        rule is the weaker statement of the two.

        Returns the number of existing transactions the rule moved.
        """
        now = _utc_now()
        with self._conn() as conn:
            conn.execute(
                """INSERT INTO merchant_rules
                       (merchant_key, category_id, display_name, note, created_at, updated_at)
                   VALUES (?,?,?,?,?,?)
                   ON CONFLICT(merchant_key) DO UPDATE SET
                       category_id = excluded.category_id,
                       display_name = excluded.display_name,
                       note = excluded.note,
                       updated_at = excluded.updated_at""",
                (key, cat_id, display, note, now, now),
            )
            cur = conn.execute(
                """UPDATE transactions
                   SET category_id = ?, category_source = 'merchant_rule'
                   WHERE merchant_key = ? AND category_source != 'manual'""",
                (cat_id, key),
            )
            return cur.rowcount

    def delete_merchant_rule(self, key: str) -> int:
        """Drop a rule and return affected transactions to MAX's own category."""
        with self._conn() as conn:
            conn.execute("DELETE FROM merchant_rules WHERE merchant_key = ?", (key,))
            cur = conn.execute(
                """UPDATE transactions
                   SET category_id = max_category_id, category_source = 'max'
                   WHERE merchant_key = ? AND category_source = 'merchant_rule'""",
                (key,),
            )
            return cur.rowcount

    def get_merchants(self, limit: int = 0) -> list:
        """Every merchant with its spend, category spread and current rule.

        `distinct_categories` > 1 means MAX itself filed this merchant under more than
        one category — the clearest signal that a rule is worth setting.
        """
        sql = """
            SELECT t.merchant_key,
                   MAX(t.merchant_display)             AS display_name,
                   COUNT(*)                            AS txn_count,
                   COALESCE(SUM(t.amount), 0)          AS total,
                   COUNT(DISTINCT t.max_category_id)   AS distinct_categories,
                   MIN(t.activity_date)                AS first_seen,
                   MAX(t.activity_date)                AS last_seen,
                   r.category_id                       AS rule_category_id
            FROM transactions t
            LEFT JOIN merchant_rules r ON r.merchant_key = t.merchant_key
            WHERE t.status = 'billed'
            GROUP BY t.merchant_key
            ORDER BY total DESC
        """
        if limit:
            sql += f" LIMIT {int(limit)}"
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute(sql).fetchall()]

    def set_transaction_category(self, txn_id: str, cat_id: int,
                                 source: str = "max") -> bool:
        """Override one transaction's category. `source` selects the table, not the layer."""
        table = "transactions" if source == "max" else "manual_expenses"
        with self._conn() as conn:
            if table == "transactions":
                cur = conn.execute(
                    "UPDATE transactions SET category_id = ?, category_source = 'manual' "
                    "WHERE id = ?",
                    (cat_id, txn_id),
                )
            else:
                cur = conn.execute(
                    "UPDATE manual_expenses SET category_id = ? WHERE id = ?",
                    (cat_id, txn_id),
                )
            return cur.rowcount > 0

    def clear_transaction_override(self, txn_id: str) -> bool:
        """Undo a per-transaction override, falling back to rule or MAX."""
        with self._conn() as conn:
            rule = conn.execute(
                """SELECT r.category_id FROM transactions t
                   JOIN merchant_rules r ON r.merchant_key = t.merchant_key
                   WHERE t.id = ?""",
                (txn_id,),
            ).fetchone()
            if rule:
                cur = conn.execute(
                    "UPDATE transactions SET category_id = ?, category_source = 'merchant_rule' "
                    "WHERE id = ?",
                    (rule[0], txn_id),
                )
            else:
                cur = conn.execute(
                    "UPDATE transactions SET category_id = max_category_id, "
                    "category_source = 'max' WHERE id = ?",
                    (txn_id,),
                )
            return cur.rowcount > 0

    # ── notes ─────────────────────────────────────────────────────────────────

    def update_note(self, txn_id: str, note: str, source: str = "max") -> bool:
        table = "transactions" if source == "max" else "manual_expenses"
        with self._conn() as conn:
            cur = conn.execute(
                f"UPDATE {table} SET note=? WHERE id=?", (note, txn_id)
            )
            return cur.rowcount > 0

    # ── MAX transactions ──────────────────────────────────────────────────────

    def upsert(self, transactions: list, owner: str = "") -> dict:
        """Insert new MAX transactions, reconciling pending rows into billed ones.

        Returns {"inserted": n, "reconciled": n}.

        Reconciliation: when a billed charge arrives carrying a `uid` that an existing
        pending row also has, the pending row is that same purchase before it settled.
        It is removed so the settled row replaces it, rather than both being kept — the
        bug that previously left phantom rows in the database.

        The match is restricted to pending rows on purpose. A charge and its refund also
        share a uid, and those are two real transactions that must both survive.

        A merchant rule, if one exists, is applied at insert time so a newly synced
        charge from a known merchant is categorised immediately.
        """
        inserted = reconciled = 0
        with self._conn() as conn:
            rules = {
                k: v for k, v in conn.execute(
                    "SELECT merchant_key, category_id FROM merchant_rules"
                )
            }
            for txn in transactions:
                row = _parse(txn, owner)

                rule_category = rules.get(row["merchant_key"])
                if rule_category is not None:
                    row["category_id"] = rule_category
                    row["category_source"] = "merchant_rule"

                if row["uid"] and row["status"] == "billed":
                    cur = conn.execute(
                        "DELETE FROM transactions WHERE uid = ? AND status = 'pending'",
                        (row["uid"],),
                    )
                    reconciled += cur.rowcount

                columns = ", ".join(row.keys())
                placeholders = ", ".join("?" for _ in row)
                cur = conn.execute(
                    f"INSERT OR IGNORE INTO transactions ({columns}) VALUES ({placeholders})",
                    tuple(row.values()),
                )
                inserted += cur.rowcount
        return {"inserted": inserted, "reconciled": reconciled}

    def all_transactions(self, include_pending: bool = True) -> list:
        sql = "SELECT *, 'max' AS source FROM transactions"
        if not include_pending:
            sql += " WHERE status = 'billed'"
        sql += " ORDER BY activity_date DESC"
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute(sql).fetchall()]

    # ── manual expenses ───────────────────────────────────────────────────────

    def add_manual(self, activity_date: str, merchant_name: str, amount: float,
                   category_id: int, account_owner: str, note: str = "",
                   currency: str = "ILS") -> int:
        with self._conn() as conn:
            cur = conn.execute(
                """INSERT INTO manual_expenses
                   (activity_date, merchant_name, amount, currency,
                    category_id, account_owner, note)
                   VALUES (?,?,?,?,?,?,?)""",
                (activity_date, merchant_name, amount, currency,
                 category_id, account_owner, note),
            )
            return cur.lastrowid

    def delete_manual(self, expense_id: int) -> bool:
        with self._conn() as conn:
            cur = conn.execute(
                "DELETE FROM manual_expenses WHERE id = ?", (expense_id,)
            )
            return cur.rowcount > 0

    def all_manual(self) -> list:
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute(
                "SELECT *, 'manual' AS source FROM manual_expenses "
                "ORDER BY activity_date DESC"
            ).fetchall()
        return [dict(r) for r in rows]

    # ── combined ──────────────────────────────────────────────────────────────

    def all(self) -> list:
        return self.all_transactions() + self.all_manual()

    def stats(self) -> dict:
        with self._conn() as conn:
            total = conn.execute(
                "SELECT COUNT(*) FROM transactions WHERE status='billed'"
            ).fetchone()[0]
            pending = conn.execute(
                "SELECT COUNT(*) FROM transactions WHERE status='pending'"
            ).fetchone()[0]
            refunds = conn.execute(
                "SELECT COUNT(*) FROM transactions WHERE txn_type='refund'"
            ).fetchone()[0]
            earliest = conn.execute(
                "SELECT MIN(activity_date) FROM transactions WHERE status='billed'"
            ).fetchone()[0]
            latest = conn.execute(
                "SELECT MAX(activity_date) FROM transactions WHERE status='billed'"
            ).fetchone()[0]
        return {"total": total, "pending": pending, "refunds": refunds,
                "earliest": earliest, "latest": latest}

    # ── query surface for the API ─────────────────────────────────────────────
    #
    # MAX transactions and manual expenses live in separate tables but are one thing
    # to a caller, so these read across both and stamp each row with its source. Ids
    # are namespaced as "max:<arn>" / "manual:<n>" — the two tables have overlapping
    # id spaces and a single API cannot leave that ambiguous.

    _EXPENSE_SELECT = """
        SELECT 'max' AS source, t.id AS raw_id, t.activity_date, t.purchase_date,
               t.merchant_name, t.merchant_display, t.merchant_key, t.amount,
               t.original_amount, t.currency, t.category_id, t.max_category_id,
               t.category_source, t.account_owner, t.note, t.status, t.txn_type,
               t.card_number, t.plan_name
        FROM transactions t
        UNION ALL
        SELECT 'manual', CAST(m.id AS TEXT), m.activity_date, m.activity_date,
               -- Manual entries get their own merchant_key namespace. Leaving it NULL
               -- collapsed every manual expense into one group in a merchant summary,
               -- so rent, childcare and cash purchases reported as a single merchant.
               m.merchant_name, m.merchant_name,
               'manual:' || lower(trim(m.merchant_name)), m.amount,
               m.amount, m.currency, m.category_id, NULL,
               'manual', m.account_owner, m.note, 'billed',
               CASE WHEN m.amount < 0 THEN 'refund' ELSE 'charge' END,
               NULL, NULL
        FROM manual_expenses m
    """

    def query_expenses(self, date_from=None, date_to=None, owner=None,
                       category_id=None, merchant_key=None, source=None,
                       status=None, txn_type=None, q=None,
                       limit=100, offset=0) -> dict:
        """Filtered, paginated read across both tables.

        Returns {"items": [...], "total": n, "limit": n, "offset": n}. `total` is the
        count matching the filter, not the page, so a caller can page without guessing.
        """
        where, params = [], []
        if date_from:    where.append("activity_date >= ?"); params.append(date_from)
        if date_to:      where.append("activity_date <= ?"); params.append(date_to)
        if owner:        where.append("account_owner = ?");  params.append(owner)
        if category_id is not None:
            where.append("category_id = ?");                 params.append(int(category_id))
        if merchant_key: where.append("merchant_key = ?");   params.append(merchant_key)
        if source:       where.append("source = ?");         params.append(source)
        if status:       where.append("status = ?");         params.append(status)
        if txn_type:     where.append("txn_type = ?");       params.append(txn_type)
        if q:
            where.append("(merchant_name LIKE ? OR merchant_display LIKE ? OR note LIKE ?)")
            params += [f"%{q}%"] * 3

        clause = (" WHERE " + " AND ".join(where)) if where else ""
        base = f"SELECT * FROM ({self._EXPENSE_SELECT}){clause}"

        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            total = conn.execute(
                f"SELECT COUNT(*) FROM ({base})", params
            ).fetchone()[0]
            rows = conn.execute(
                f"{base} ORDER BY activity_date DESC, raw_id LIMIT ? OFFSET ?",
                (*params, int(limit), int(offset)),
            ).fetchall()
            cats = {c["id"]: c for c in self.get_categories()}

        items = []
        for r in rows:
            d = dict(r)
            d["id"] = f"{d['source']}:{d.pop('raw_id')}"
            cat = cats.get(d.get("category_id") or 0)
            d["category_name"] = cat["name"] if cat else None
            items.append(d)
        return {"items": items, "total": total, "limit": int(limit), "offset": int(offset)}

    def get_expense(self, expense_id: str):
        """One expense by its namespaced id. Returns None if the id does not resolve."""
        if ":" not in expense_id:
            return None
        source, raw = expense_id.split(":", 1)
        if source not in ("max", "manual"):
            return None
        res = self.query_expenses(source=source, limit=1000000)
        for item in res["items"]:
            if item["id"] == expense_id:
                return item
        return None

    def update_manual(self, expense_id: int, **fields) -> bool:
        allowed = {"activity_date", "merchant_name", "amount", "currency",
                   "category_id", "account_owner", "note"}
        updates = {k: v for k, v in fields.items() if k in allowed}
        if not updates:
            return False
        sql = ", ".join(f"{k}=?" for k in updates)
        with self._conn() as conn:
            cur = conn.execute(
                f"UPDATE manual_expenses SET {sql} WHERE id=?",
                (*updates.values(), int(expense_id)),
            )
            return cur.rowcount > 0

    def summary(self, group_by: str = "category", date_from=None, date_to=None,
                owner=None) -> list:
        """Totals grouped one way. Pending rows are excluded — they have no amount yet.

        Refunds keep their negative sign and so net out of each group, which is the
        figure you actually spent. `refunds` reports how many are folded in.
        """
        columns = {
            "category": "category_id",
            "merchant": "merchant_key",
            "owner":    "account_owner",
            "month":    "substr(activity_date, 1, 7)",
        }
        if group_by not in columns:
            raise ValueError(f"group_by must be one of {sorted(columns)}")
        col = columns[group_by]

        where, params = ["status = 'billed'"], []
        if date_from: where.append("activity_date >= ?"); params.append(date_from)
        if date_to:   where.append("activity_date <= ?"); params.append(date_to)
        if owner:     where.append("account_owner = ?");  params.append(owner)
        clause = " WHERE " + " AND ".join(where)

        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute(
                f"""SELECT {col} AS key, COUNT(*) AS count,
                           COALESCE(SUM(amount), 0) AS total,
                           SUM(CASE WHEN txn_type='refund' THEN 1 ELSE 0 END) AS refunds,
                           MAX(merchant_display) AS label
                    FROM ({self._EXPENSE_SELECT}){clause}
                    GROUP BY {col} ORDER BY total DESC""",
                params,
            ).fetchall()
            cats = {c["id"]: c["name"] for c in self.get_categories()}

        out = []
        for r in rows:
            d = dict(r)
            if group_by == "category":
                d["label"] = cats.get(d["key"], "לא מסווג")
            elif group_by in ("owner", "month"):
                d["label"] = d["key"]
            out.append(d)
        return out

    # ── idempotency ───────────────────────────────────────────────────────────

    def idempotent_lookup(self, key: str):
        """Return the stored response for an Idempotency-Key, or None."""
        with self._conn() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS idempotency_keys (
                    key         TEXT PRIMARY KEY,
                    response    TEXT NOT NULL,
                    created_at  TEXT NOT NULL
                )
            """)
            row = conn.execute(
                "SELECT response FROM idempotency_keys WHERE key = ?", (key,)
            ).fetchone()
        return json.loads(row[0]) if row else None

    def idempotent_store(self, key: str, response: dict) -> None:
        with self._conn() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO idempotency_keys (key, response, created_at) "
                "VALUES (?,?,?)",
                (key, json.dumps(response, ensure_ascii=False), _utc_now()),
            )

    # ── reset ─────────────────────────────────────────────────────────────────

    def reset_db(self, keep_categories: bool = False) -> dict:
        """Drop and recreate transaction/manual tables.

        Always takes a backup first — this is the one operation that cannot be undone
        from inside the app, and the UI guards it behind a typed confirmation.
        Merchant rules survive: they are user work, not synced data, and re-syncing
        should re-apply them rather than lose them.
        """
        backup_path = self.backup(suffix="pre-reset.bak")
        with self._conn() as conn:
            conn.execute("DROP TABLE IF EXISTS transactions")
            conn.execute("DROP TABLE IF EXISTS manual_expenses")
            if not keep_categories:
                conn.execute("DROP TABLE IF EXISTS categories")
            conn.execute(CREATE_TRANSACTIONS)
            conn.execute(CREATE_MANUAL)
            if not keep_categories:
                conn.execute(CREATE_CATEGORIES)
                conn.executemany(
                    "INSERT INTO categories "
                    "(id, icon, name, name_source, color, active) VALUES (?,?,?,?,?,?)",
                    DEFAULT_CATEGORIES,
                )
        # The recreated tables are at the base schema; re-apply the column migrations.
        with self._conn() as conn:
            conn.execute("DELETE FROM schema_version WHERE version IN (2, 3)")
        run_migrations(self.path)
        return {"ok": True, "kept_categories": keep_categories, "backup": backup_path}

    # ── recurring expenses ────────────────────────────────────────────────────

    def get_recurring(self) -> list:
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            return [dict(r) for r in conn.execute(
                "SELECT * FROM recurring_expenses ORDER BY id"
            ).fetchall()]

    def add_recurring(self, merchant_name: str, amount: float, currency: str,
                      category_id: int, account_owner: str, note: str,
                      day_of_month: int, start_ym: str, end_ym: str = "") -> int:
        with self._conn() as conn:
            cur = conn.execute(
                """INSERT INTO recurring_expenses
                   (merchant_name, amount, currency, category_id, account_owner,
                    note, day_of_month, active, start_ym, end_ym)
                   VALUES (?,?,?,?,?,?,?,1,?,?)""",
                (merchant_name, amount, currency, category_id, account_owner,
                 note, day_of_month, start_ym, end_ym or None),
            )
            return cur.lastrowid

    def update_recurring(self, rec_id: int, **fields) -> bool:
        allowed = {"merchant_name", "amount", "currency", "category_id",
                   "account_owner", "note", "day_of_month", "active",
                   "start_ym", "end_ym"}
        updates = {k: v for k, v in fields.items() if k in allowed}
        if not updates:
            return False
        sql = ", ".join(f"{k}=?" for k in updates)
        with self._conn() as conn:
            cur = conn.execute(
                f"UPDATE recurring_expenses SET {sql} WHERE id=?",
                (*updates.values(), rec_id),
            )
            return cur.rowcount > 0

    def delete_recurring(self, rec_id: int) -> bool:
        with self._conn() as conn:
            conn.execute(
                "DELETE FROM manual_expenses WHERE recurring_id=?", (rec_id,)
            )
            cur = conn.execute(
                "DELETE FROM recurring_expenses WHERE id=?", (rec_id,)
            )
            return cur.rowcount > 0

    def generate_recurring(self, year: int, month: int) -> int:
        """Insert manual_expense entries for active recurring rules that haven't
        been generated yet for the given month. Returns number of new entries."""
        import calendar as _cal
        ym = f"{year}-{month:02d}"
        last_day = _cal.monthrange(year, month)[1]
        generated = 0
        with self._conn() as conn:
            conn.row_factory = sqlite3.Row
            rules = conn.execute(
                """SELECT * FROM recurring_expenses
                   WHERE active=1
                     AND (start_ym IS NULL OR start_ym <= ?)
                     AND (end_ym   IS NULL OR end_ym   >= ?)""",
                (ym, ym),
            ).fetchall()
            for r in rules:
                already = conn.execute(
                    "SELECT 1 FROM manual_expenses WHERE recurring_id=? "
                    "AND activity_date LIKE ?",
                    (r["id"], f"{ym}%"),
                ).fetchone()
                if already:
                    continue
                day = min(r["day_of_month"], last_day)
                activity_date = f"{ym}-{day:02d}"
                conn.execute(
                    """INSERT INTO manual_expenses
                       (activity_date, merchant_name, amount, currency,
                        category_id, account_owner, note, recurring_id)
                       VALUES (?,?,?,?,?,?,?,?)""",
                    (activity_date, r["merchant_name"], r["amount"], r["currency"],
                     r["category_id"], r["account_owner"], r["note"], r["id"]),
                )
                generated += 1
        return generated

    def generate_recurring_up_to_today(self) -> int:
        """Generate recurring entries for all months from the earliest start_ym
        up to the current month."""
        from datetime import date as _date
        today = _date.today()
        with self._conn() as conn:
            row = conn.execute(
                "SELECT MIN(start_ym) FROM recurring_expenses WHERE active=1"
            ).fetchone()[0]
        if not row:
            return 0
        y, m = map(int, row.split("-"))
        total = 0
        while (y, m) <= (today.year, today.month):
            total += self.generate_recurring(y, m)
            m += 1
            if m > 12:
                m = 1
                y += 1
        return total
