"""
API v1 — a token-authenticated REST surface over the expense data.

Purpose
-------
Built so an agent (or any script) can read what is already recorded and add manual
expenses of its own, without driving the web UI.

Authentication
--------------
Every route below `/api/v1` except `/health` requires:

    Authorization: Bearer <token>

The token comes from `API_TOKEN` in `.env`. If it is unset the API refuses every
request with 503 rather than running open — a wide-open endpoint over financial data
is a worse default than a broken one. Comparison uses `hmac.compare_digest`, so a
wrong token takes the same time as a right one and cannot be guessed a byte at a time.

The older `/api/...` routes that the dashboard itself uses are deliberately left
unauthenticated: the browser has no token to send, and adding one would mean shipping
it inside the page, where it is not a secret. Those routes are LAN-only by deployment.
Treat `/api/v1` as the interface for anything that is not the dashboard.

Ids
---
MAX transactions and manual expenses have overlapping id spaces, so every id in this
API is namespaced: `max:51902170000000000000123`, `manual:117`. Only `manual:` ids can
be updated or deleted — a MAX transaction is a record of what the card issuer charged,
and the API will not pretend otherwise. Its category and note *can* be changed, since
those are ours.

Idempotency
-----------
`POST /expenses` accepts an `Idempotency-Key` header. The first request with a given
key is executed and its response stored; any repeat returns that same response without
creating a second expense. An agent that retries on a timeout therefore cannot double
-post, which is the failure mode that matters when something else is writing your
ledger.
"""
import hmac
import logging
import os
from functools import wraps

from flask import Blueprint, jsonify, request

from insights import Insights

logger = logging.getLogger(__name__)

API_VERSION = "1.0.0"

bp = Blueprint("api_v1", __name__, url_prefix="/api/v1")

_db = None
_insights = None


def init(db):
    """Bind the blueprint to a TransactionDB. Called once from server.py."""
    global _db, _insights
    _db = db
    _insights = Insights(db)
    return bp


def _token() -> str:
    return os.getenv("API_TOKEN", "").strip()


def require_token(fn):
    """Bearer-token gate. 503 when unconfigured, 401 when wrong — they are different
    problems and an operator should be able to tell them apart from the response."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        expected = _token()
        if not expected:
            return jsonify({
                "error": "api_not_configured",
                "detail": "Set API_TOKEN in .env and restart to enable /api/v1.",
            }), 503
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({
                "error": "unauthorized",
                "detail": "Send 'Authorization: Bearer <token>'.",
            }), 401
        if not hmac.compare_digest(header[7:].strip(), expected):
            return jsonify({"error": "unauthorized"}), 401
        if _db is None:
            return jsonify({"error": "no_database"}), 500
        return fn(*args, **kwargs)
    return wrapper


def _int_arg(name, default=None):
    raw = request.args.get(name)
    if raw in (None, ""):
        return default
    try:
        return int(raw)
    except ValueError:
        raise ValueError(f"{name} must be an integer")


# ── meta ──────────────────────────────────────────────────────────────────────

@bp.route("/health")
def health():
    """Unauthenticated liveness check. Reports whether a token is configured, never
    what it is."""
    return jsonify({
        "ok": True,
        "version": API_VERSION,
        "auth_configured": bool(_token()),
        "database": _db is not None,
    })


@bp.route("/openapi.json")
@require_token
def openapi():
    """Machine-readable spec, so an agent can discover the surface rather than be told."""
    return jsonify(_spec())


# ── expenses ──────────────────────────────────────────────────────────────────

@bp.route("/expenses", methods=["GET"])
@require_token
def list_expenses():
    try:
        limit = min(_int_arg("limit", 100), 1000)
        offset = _int_arg("offset", 0)
        result = _db.query_expenses(
            date_from=request.args.get("from"),
            date_to=request.args.get("to"),
            owner=request.args.get("owner"),
            category_id=_int_arg("category_id"),
            merchant_key=request.args.get("merchant_key"),
            source=request.args.get("source"),
            status=request.args.get("status"),
            txn_type=request.args.get("type"),
            q=request.args.get("q"),
            limit=limit,
            offset=offset,
        )
    except ValueError as e:
        return jsonify({"error": "bad_request", "detail": str(e)}), 400

    nxt = offset + limit
    result["next_offset"] = nxt if nxt < result["total"] else None
    return jsonify(result)


@bp.route("/expenses/<path:expense_id>", methods=["GET"])
@require_token
def get_expense(expense_id):
    item = _db.get_expense(expense_id)
    if item is None:
        return jsonify({"error": "not_found", "id": expense_id}), 404
    return jsonify(item)


@bp.route("/expenses", methods=["POST"])
@require_token
def create_expense():
    """Create a manual expense.

    Required: activity_date (YYYY-MM-DD), merchant_name, amount, account_owner.
    Optional: category_id, note, currency.

    A positive amount is money spent; a negative amount is a refund.
    """
    idem = request.headers.get("Idempotency-Key", "").strip()
    if idem:
        prior = _db.idempotent_lookup(idem)
        if prior is not None:
            return jsonify({**prior, "idempotent_replay": True}), 200

    body = request.get_json(silent=True) or {}
    missing = [f for f in ("activity_date", "merchant_name", "amount", "account_owner")
               if body.get(f) in (None, "")]
    if missing:
        return jsonify({"error": "bad_request",
                        "detail": f"Missing required fields: {missing}"}), 400
    try:
        amount = float(body["amount"])
    except (TypeError, ValueError):
        return jsonify({"error": "bad_request", "detail": "amount must be a number"}), 400

    date = str(body["activity_date"])
    if len(date) != 10 or date[4] != "-" or date[7] != "-":
        return jsonify({"error": "bad_request",
                        "detail": "activity_date must be YYYY-MM-DD"}), 400

    new_id = _db.add_manual(
        activity_date=date,
        merchant_name=str(body["merchant_name"]),
        amount=amount,
        category_id=int(body.get("category_id", 0) or 0),
        account_owner=str(body["account_owner"]),
        note=str(body.get("note", "") or ""),
        currency=str(body.get("currency", "ILS") or "ILS"),
    )
    response = {"ok": True, "id": f"manual:{new_id}"}
    if idem:
        _db.idempotent_store(idem, response)
    return jsonify(response), 201


@bp.route("/expenses/<path:expense_id>", methods=["PATCH"])
@require_token
def patch_expense(expense_id):
    """Update an expense.

    A `manual:` expense is fully editable. A `max:` transaction is a record of what the
    issuer charged, so only `category_id` and `note` — the fields that are ours — can
    be changed; anything else is rejected rather than silently ignored.
    """
    if ":" not in expense_id:
        return jsonify({"error": "bad_request",
                        "detail": "id must be 'max:<id>' or 'manual:<n>'"}), 400
    source, raw = expense_id.split(":", 1)
    body = request.get_json(silent=True) or {}
    if not body:
        return jsonify({"error": "bad_request", "detail": "empty body"}), 400

    if source == "max":
        disallowed = set(body) - {"category_id", "note"}
        if disallowed:
            return jsonify({
                "error": "read_only_field",
                "detail": f"A MAX transaction only accepts category_id and note; "
                          f"rejected {sorted(disallowed)}",
            }), 400
        done = False
        if "category_id" in body:
            done |= _db.set_transaction_category(raw, int(body["category_id"]), "max")
        if "note" in body:
            done |= _db.update_note(raw, str(body["note"]), "max")
        if not done:
            return jsonify({"error": "not_found", "id": expense_id}), 404
        return jsonify({"ok": True, "id": expense_id})

    if source == "manual":
        try:
            manual_id = int(raw)
        except ValueError:
            return jsonify({"error": "bad_request", "detail": "manual id must be numeric"}), 400
        if not _db.update_manual(manual_id, **body):
            return jsonify({"error": "not_found", "id": expense_id}), 404
        return jsonify({"ok": True, "id": expense_id})

    return jsonify({"error": "bad_request", "detail": f"unknown source '{source}'"}), 400


@bp.route("/expenses/<path:expense_id>", methods=["DELETE"])
@require_token
def delete_expense(expense_id):
    """Delete a manual expense. MAX transactions cannot be deleted through the API —
    they are re-created by the next sync, so a delete would be a lie."""
    if not expense_id.startswith("manual:"):
        return jsonify({
            "error": "read_only",
            "detail": "Only manual: expenses can be deleted. A MAX transaction would "
                      "return on the next sync.",
        }), 400
    try:
        manual_id = int(expense_id.split(":", 1)[1])
    except ValueError:
        return jsonify({"error": "bad_request", "detail": "manual id must be numeric"}), 400
    if not _db.delete_manual(manual_id):
        return jsonify({"error": "not_found", "id": expense_id}), 404
    return jsonify({"ok": True, "id": expense_id})


# ── reference data ────────────────────────────────────────────────────────────

@bp.route("/categories")
@require_token
def categories():
    return jsonify(_db.get_categories(
        include_inactive=request.args.get("include_inactive") == "true"))


@bp.route("/merchants")
@require_token
def merchants():
    try:
        limit = _int_arg("limit", 0)
    except ValueError as e:
        return jsonify({"error": "bad_request", "detail": str(e)}), 400
    return jsonify(_db.get_merchants(limit=limit))


@bp.route("/merchants/<path:merchant_key>/category", methods=["PUT"])
@require_token
def set_merchant_category(merchant_key):
    """Categorise every charge from one merchant, past and future."""
    body = request.get_json(silent=True) or {}
    if body.get("category_id") is None:
        return jsonify({"error": "bad_request", "detail": "category_id required"}), 400
    affected = _db.set_merchant_category(
        merchant_key, int(body["category_id"]),
        display=body.get("display_name", ""), note=body.get("note", ""))
    return jsonify({"ok": True, "affected": affected})


@bp.route("/merchants/<path:merchant_key>/category", methods=["DELETE"])
@require_token
def clear_merchant_category(merchant_key):
    affected = _db.delete_merchant_rule(merchant_key)
    return jsonify({"ok": True, "affected": affected})


@bp.route("/summary")
@require_token
def summary():
    """Totals grouped by category, merchant, owner or month."""
    try:
        rows = _db.summary(
            group_by=request.args.get("group_by", "category"),
            date_from=request.args.get("from"),
            date_to=request.args.get("to"),
            owner=request.args.get("owner"),
        )
    except ValueError as e:
        return jsonify({"error": "bad_request", "detail": str(e)}), 400
    return jsonify({"group_by": request.args.get("group_by", "category"), "rows": rows})


@bp.route("/insights/overview")
@require_token
def insights_overview():
    """Monthly totals plus how the latest complete month compares.

    Read `completeness` before using any figure: a month missing an account's billing
    batch is reported but is not a valid baseline, and is never used as one here.

    `?month=YYYY-MM` reports on any past month rather than the latest complete one.
    A requested month is honoured even if incomplete; `latest.is_partial` says so.
    """
    return jsonify(_insights.monthly_overview(
        owner=request.args.get("owner") or None,
        months=_int_arg("months", 12),
        month=request.args.get("month") or None))


@bp.route("/insights/trends")
@require_token
def insights_trends():
    """Per category: latest complete month against its own recent median.

    Rows carry `enough_history` and `material`. A row with `enough_history: false` has
    too few months behind it for the percentage to mean anything — it is returned for
    completeness, not as a finding.

    `?month=YYYY-MM` works backwards through the history; the baseline is always built
    from complete months strictly before the target.
    """
    return jsonify(_insights.category_trends(
        owner=request.args.get("owner") or None,
        lookback=_int_arg("lookback", 6),
        month=request.args.get("month") or None))


@bp.route("/insights/anomalies")
@require_token
def insights_anomalies():
    """Unusual charges and category movements, most severe first."""
    return jsonify(_insights.anomalies(
        owner=request.args.get("owner") or None,
        month=request.args.get("month") or None))


@bp.route("/stats")
@require_token
def stats():
    return jsonify(_db.stats())


# ── spec ──────────────────────────────────────────────────────────────────────

def _spec() -> dict:
    param = lambda n, d, t="string": {
        "name": n, "in": "query", "description": d, "schema": {"type": t}}
    expense_filters = [
        param("from", "Earliest activity_date, YYYY-MM-DD"),
        param("to", "Latest activity_date, YYYY-MM-DD"),
        param("owner", "Account owner name"),
        param("category_id", "Category id", "integer"),
        param("merchant_key", "Stable merchant key"),
        param("source", "'max' or 'manual'"),
        param("status", "'billed' or 'pending'"),
        param("type", "'charge' or 'refund'"),
        param("q", "Substring match on merchant name or note"),
        param("limit", "Page size, max 1000 (default 100)", "integer"),
        param("offset", "Rows to skip (default 0)", "integer"),
    ]
    return {
        "openapi": "3.0.3",
        "info": {
            "title": "MaxCrawler API",
            "version": API_VERSION,
            "description": (
                "Read expenses and add manual ones. Ids are namespaced 'max:<id>' or "
                "'manual:<n>'; only manual expenses can be edited or deleted. Amounts "
                "are ILS, positive for spend and negative for refunds. Dates group by "
                "billing date (activity_date)."
            ),
        },
        "servers": [{"url": "/api/v1"}],
        "components": {
            "securitySchemes": {
                "bearerAuth": {"type": "http", "scheme": "bearer"}
            }
        },
        "security": [{"bearerAuth": []}],
        "paths": {
            "/health": {"get": {"summary": "Liveness; no auth required",
                                "security": [], "responses": {"200": {"description": "ok"}}}},
            "/expenses": {
                "get": {"summary": "List expenses", "parameters": expense_filters,
                        "responses": {"200": {"description": "Page of expenses"}}},
                "post": {"summary": "Create a manual expense",
                         "parameters": [{"name": "Idempotency-Key", "in": "header",
                                         "schema": {"type": "string"},
                                         "description": "Repeat-safe; a replay returns "
                                                        "the original response"}],
                         "requestBody": {"required": True, "content": {"application/json": {
                             "schema": {
                                 "type": "object",
                                 "required": ["activity_date", "merchant_name",
                                              "amount", "account_owner"],
                                 "properties": {
                                     "activity_date": {"type": "string", "example": "2026-09-20"},
                                     "merchant_name": {"type": "string"},
                                     "amount": {"type": "number"},
                                     "account_owner": {"type": "string"},
                                     "category_id": {"type": "integer"},
                                     "note": {"type": "string"},
                                     "currency": {"type": "string", "default": "ILS"},
                                 }}}}},
                         "responses": {"201": {"description": "Created"}}},
            },
            "/expenses/{id}": {
                "get": {"summary": "One expense", "responses": {"200": {"description": "ok"}}},
                "patch": {"summary": "Update; max: accepts only category_id and note",
                          "responses": {"200": {"description": "ok"}}},
                "delete": {"summary": "Delete a manual expense",
                           "responses": {"200": {"description": "ok"}}},
            },
            "/categories": {"get": {"summary": "Categories, as supplied by MAX"}},
            "/merchants": {"get": {"summary": "Merchants ranked by spend"}},
            "/merchants/{key}/category": {
                "put": {"summary": "Categorise every charge from this merchant"},
                "delete": {"summary": "Remove the rule; charges revert to MAX"},
            },
            "/summary": {"get": {"summary": "Totals grouped one way", "parameters": [
                param("group_by", "category | merchant | owner | month"),
                param("from", "YYYY-MM-DD"), param("to", "YYYY-MM-DD"),
                param("owner", "Account owner name"),
            ]}},
            "/stats": {"get": {"summary": "Row counts and date range"}},
            "/insights/overview": {"get": {"summary": "Monthly totals and month-over-month comparison"}},
            "/insights/trends": {"get": {"summary": "Per-category movement vs its own median"}},
            "/insights/anomalies": {"get": {"summary": "Unusual charges, most severe first"}},
        },
    }
