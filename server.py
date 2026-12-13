#!/usr/bin/env python3
"""
Flask server — serves the MAX dashboard.

Run with:  python server.py
Open:      http://localhost:5000
"""
import os
import subprocess
import sys
import logging
from pathlib import Path

from flask import Flask, abort, jsonify, request, send_file, send_from_directory

import api_v1
from config import load_config
from database import TransactionDB
from insights import Insights

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

app = Flask(__name__)

try:
    cfg = load_config()
    db = TransactionDB(cfg.db_path)
except ValueError as e:
    logging.error(str(e))
    db = None
    cfg = None

_default_owner = cfg.accounts[0].owner if cfg and cfg.accounts else ""
_insights = Insights(db) if db is not None else None

# API v1 — token-authenticated, for agents and scripts. The unauthenticated /api
# routes above it stay as they are: the dashboard runs in a browser with no token to
# send, and embedding one in the page would not make it a secret.
if db is not None:
    app.register_blueprint(api_v1.init(db))
    if os.getenv("API_TOKEN", "").strip():
        logging.info("API v1 enabled at /api/v1")
    else:
        logging.warning("API_TOKEN is not set — /api/v1 will refuse every request")

# Generate recurring expenses for the current month on startup
if db is not None:
    try:
        db.generate_recurring_up_to_today()
    except Exception as e:
        logging.warning("generate_recurring on startup failed: %s", e)


def _enrich(row: dict, cat_lookup: dict) -> dict:
    """Attach display fields a client would otherwise have to join for itself.

    `category_source` and `max_category_id` travel with every row so the UI can show
    why a charge sits where it does, and offer to undo an override. Manual expenses
    have no MAX category, so those keys are absent rather than faked.
    """
    cat_id = int(row.get("category_id") or 0)
    cat = cat_lookup.get(cat_id, {"icon": "📦", "name": "אחר"})
    row["category_icon"] = cat["icon"]
    row["category_name"] = cat["name"]

    max_cat_id = row.get("max_category_id")
    if max_cat_id is not None:
        max_cat = cat_lookup.get(int(max_cat_id), {"icon": "📦", "name": "אחר"})
        row["max_category_name"] = max_cat["name"]

    if not row.get("account_owner"):
        row["account_owner"] = _default_owner
    return row


# ── routes ─────────────────────────────────────────────────────────────────

# The dashboard. `web/` builds to a static app (see docs/UI.md); when that build is
# present it is served at "/", and the original single-file dashboard stays at
# /classic. Without a build, "/" falls back to max.html so a checkout that never ran
# `npm run build` still works. WEB_DIST lets the Docker image keep its build outside
# the bind-mounted project directory.
_HERE = Path(__file__).resolve().parent
WEB_DIST = Path(os.getenv("WEB_DIST") or _HERE / "web" / "dist")
_CLASSIC = _HERE / "max.html"


def _has_web_build() -> bool:
    return (WEB_DIST / "index.html").is_file()


@app.route("/")
def index():
    if _has_web_build():
        resp = send_from_directory(WEB_DIST, "index.html")
        resp.headers["Cache-Control"] = "no-cache"
        return resp
    return send_file(_CLASSIC)


@app.route("/classic")
@app.route("/classic/")
def classic():
    return send_file(_CLASSIC)


@app.route("/<path:filename>")
def web_static(filename):
    """Files of the web build: hashed assets, the service worker, manifest, icons.

    Registered last and matched only when no /api route did, so it never shadows the
    API. send_from_directory refuses paths that escape WEB_DIST.
    """
    if not _has_web_build() or filename.startswith("api/"):
        abort(404)
    resp = send_from_directory(WEB_DIST, filename)
    if filename.startswith("assets/"):
        resp.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif filename in ("sw.js", "registerSW.js", "manifest.webmanifest"):
        resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.route("/api/owners")
def owners():
    if cfg is None:
        return jsonify([])
    return jsonify([{"name": a.owner, "username": a.username} for a in cfg.accounts])


@app.route("/api/categories", methods=["GET"])
def get_categories():
    if db is None:
        return jsonify([])
    return jsonify(db.get_categories())


@app.route("/api/categories/<int:cat_id>", methods=["PATCH"])
def patch_category(cat_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    name = body.get("name", "").strip()
    icon = body.get("icon", "📦").strip()
    if not name:
        return jsonify({"error": "name required"}), 400
    db.update_category(cat_id, name, icon)
    return jsonify({"ok": True})


@app.route("/api/transactions")
def transactions():
    if db is None:
        return jsonify({"error": "No database — check .env"}), 500
    cats = {c["id"]: c for c in db.get_categories()}
    rows = [_enrich(r, cats) for r in db.all()]
    return jsonify(rows)


@app.route("/api/transaction/<txn_id>/category", methods=["PATCH"])
def patch_txn_category(txn_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    cat_id = body.get("category_id")
    source = body.get("source", "max")
    if cat_id is None:
        return jsonify({"error": "category_id required"}), 400
    ok = db.set_transaction_category(txn_id, int(cat_id), source)
    return jsonify({"ok": ok})


@app.route("/api/transaction/<txn_id>/note", methods=["PATCH"])
def patch_note(txn_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    source = body.get("source", "max")
    note = body.get("note", "")
    ok = db.update_note(txn_id, note, source)
    return jsonify({"ok": ok})


@app.route("/api/manual", methods=["POST"])
def add_manual():
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    missing = [f for f in ("activity_date", "merchant_name", "amount", "account_owner")
               if not body.get(f)]
    if missing:
        return jsonify({"error": f"Missing: {missing}"}), 400
    new_id = db.add_manual(
        activity_date=body["activity_date"],
        merchant_name=body["merchant_name"],
        amount=float(body["amount"]),
        category_id=int(body.get("category_id", 0)),
        account_owner=body["account_owner"],
        note=body.get("note", ""),
        currency=body.get("currency", "ILS"),
    )
    return jsonify({"ok": True, "id": new_id})


@app.route("/api/manual/<int:expense_id>", methods=["DELETE"])
def delete_manual(expense_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    ok = db.delete_manual(expense_id)
    return jsonify({"ok": ok})


@app.route("/api/recurring", methods=["GET"])
def get_recurring():
    if db is None:
        return jsonify([])
    return jsonify(db.get_recurring())


@app.route("/api/recurring", methods=["POST"])
def add_recurring():
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    missing = [f for f in ("merchant_name", "amount", "account_owner", "start_ym")
               if not body.get(f)]
    if missing:
        return jsonify({"error": f"Missing: {missing}"}), 400
    new_id = db.add_recurring(
        merchant_name=body["merchant_name"],
        amount=float(body["amount"]),
        currency=body.get("currency", "ILS"),
        category_id=int(body.get("category_id", 0)),
        account_owner=body["account_owner"],
        note=body.get("note", ""),
        day_of_month=int(body.get("day_of_month", 1)),
        start_ym=body["start_ym"],
        end_ym=body.get("end_ym", ""),
    )
    db.generate_recurring_up_to_today()
    return jsonify({"ok": True, "id": new_id})


@app.route("/api/recurring/<int:rec_id>", methods=["PATCH"])
def patch_recurring(rec_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    ok = db.update_recurring(rec_id, **body)
    if ok:
        db.generate_recurring_up_to_today()
    return jsonify({"ok": ok})


@app.route("/api/recurring/<int:rec_id>", methods=["DELETE"])
def delete_recurring(rec_id):
    if db is None:
        return jsonify({"error": "No database"}), 500
    ok = db.delete_recurring(rec_id)
    return jsonify({"ok": ok})


@app.route("/api/recurring/generate", methods=["POST"])
def generate_recurring():
    if db is None:
        return jsonify({"error": "No database"}), 500
    n = db.generate_recurring_up_to_today()
    return jsonify({"ok": True, "generated": n})


@app.route("/api/stats")
def stats():
    if db is None:
        return jsonify({"error": "No database"}), 500
    return jsonify(db.stats())


@app.route("/api/categories/refresh", methods=["POST"])
def refresh_categories():
    """Re-fetch category names and colours from MAX. Local and user-edited names win."""
    if db is None:
        return jsonify({"error": "No database"}), 500
    return jsonify(db.refresh_categories())


@app.route("/api/categories/usage")
def categories_usage():
    """Per-category transaction count and total — the basis for merging categories."""
    if db is None:
        return jsonify([])
    return jsonify(db.category_usage())


@app.route("/api/merchants")
def merchants():
    """Merchants ranked by spend.

    `distinct_categories` > 1 flags a merchant MAX has filed under more than one
    category, which is where a merchant rule pays for itself.
    """
    if db is None:
        return jsonify([])
    limit = int(request.args.get("limit", 0) or 0)
    return jsonify(db.get_merchants(limit=limit))


@app.route("/api/merchant-rules", methods=["GET"])
def get_merchant_rules():
    if db is None:
        return jsonify([])
    return jsonify(db.get_merchant_rules())


@app.route("/api/merchant-rules", methods=["POST"])
def set_merchant_rule():
    """Categorise every charge from one merchant. Returns how many rows moved."""
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    key = (body.get("merchant_key") or "").strip()
    cat_id = body.get("category_id")
    if not key or cat_id is None:
        return jsonify({"error": "merchant_key and category_id required"}), 400
    affected = db.set_merchant_category(
        key, int(cat_id),
        display=body.get("display_name", ""),
        note=body.get("note", ""),
    )
    return jsonify({"ok": True, "affected": affected})


@app.route("/api/merchant-rules/<path:key>", methods=["DELETE"])
def delete_merchant_rule(key):
    """Drop a rule; affected charges revert to MAX's own category."""
    if db is None:
        return jsonify({"error": "No database"}), 500
    affected = db.delete_merchant_rule(key)
    return jsonify({"ok": True, "affected": affected})


@app.route("/api/transaction/<txn_id>/category", methods=["DELETE"])
def clear_txn_category(txn_id):
    """Undo a per-transaction override, falling back to rule or MAX."""
    if db is None:
        return jsonify({"error": "No database"}), 500
    return jsonify({"ok": db.clear_transaction_override(txn_id)})


@app.route("/api/insights/overview")
def insights_overview():
    """Monthly totals, and how the latest complete month compares.

    `completeness` says which months are whole. A month missing an account's billing
    batch is reported but never used as a baseline — see insights.py for why a partial
    month cannot simply be scaled up.
    """
    if _insights is None:
        return jsonify({"error": "No database"}), 500
    owner = request.args.get("owner") or None
    months = int(request.args.get("months", 12))
    month = request.args.get("month") or None
    return jsonify(_insights.monthly_overview(owner=owner, months=months, month=month))


@app.route("/api/insights/trends")
def insights_trends():
    """Per category: the latest complete month against its own recent median."""
    if _insights is None:
        return jsonify([])
    owner = request.args.get("owner") or None
    lookback = int(request.args.get("lookback", 6))
    month = request.args.get("month") or None
    return jsonify(_insights.category_trends(owner=owner, lookback=lookback, month=month))


@app.route("/api/insights/anomalies")
def insights_anomalies():
    """Charges and category movements worth a second look, most severe first."""
    if _insights is None:
        return jsonify([])
    owner = request.args.get("owner") or None
    month = request.args.get("month") or None
    return jsonify(_insights.anomalies(owner=owner, month=month))


@app.route("/api/reset", methods=["POST"])
def reset_db():
    if db is None:
        return jsonify({"error": "No database"}), 500
    body = request.get_json(silent=True) or {}
    keep_categories = bool(body.get("keep_categories", False))
    result = db.reset_db(keep_categories=keep_categories)
    return jsonify(result)


@app.route("/api/sync", methods=["POST"])
def sync():
    body = request.get_json(silent=True) or {}
    months = int(body.get("months", 6))
    from_month = body.get("from_month", "")
    owner = body.get("owner", "")

    args = [sys.executable, "sync.py"]
    args += ["--from", from_month] if from_month else ["--months", str(months)]
    if owner:
        args += ["--owner", owner]

    result = subprocess.run(args, capture_output=True, text=True, cwd=".")
    return jsonify({"ok": result.returncode == 0, "log": result.stdout + result.stderr})


if __name__ == "__main__":
    host = os.getenv("FLASK_HOST", "0.0.0.0")
    port = int(os.getenv("FLASK_PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "0") == "1"
    app.run(host=host, port=port, debug=debug)
