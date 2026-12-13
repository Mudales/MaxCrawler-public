#!/usr/bin/env python3
"""
Build the static GitHub Pages demo into ./site.

    python demo/build.py

1. Generate a synthetic ledger (demo/generate.py) and load it into a throwaway
   SQLite database through the project's own TransactionDB.
2. Start the real Flask app against that database and record what its /api routes
   answer — transactions, categories, merchants, and the insights for every month and
   person, since those are computed by insights.py and are not re-implemented in JS.
3. Publish the dashboard with one injected <script>, demo/demo-api.js, which stands in
   for the server: it answers the dashboard's fetch() calls from the recorded data and
   keeps edits in memory. The web app (web/dist, built by `npm run build` in web/) is
   the site's index; the original max.html is published unchanged at classic/. Without
   a web build, max.html is the index, as before.

No real credentials or data are involved at any point.
"""
import json
import os
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "demo"))

import generate as gen  # noqa: E402


def _inject(html: str, src: str, marker: str) -> str:
    assert marker in html, f"page no longer has {marker!r} to inject the demo API before"
    return html.replace(marker, f'<script src="{src}"></script>\n' + marker, 1)


def _write_pages(site: Path):
    classic = (ROOT / "max.html").read_text(encoding="utf-8")
    web = ROOT / "web" / "dist"
    if (web / "index.html").is_file():
        shutil.copytree(web, site, dirs_exist_ok=True)
        index = (web / "index.html").read_text(encoding="utf-8")
        # Before the module script: demo-api.js must patch fetch() before the app runs.
        (site / "index.html").write_text(
            _inject(index, "demo-api.js", '<script type="module"'), encoding="utf-8")
        (site / "classic").mkdir(exist_ok=True)
        (site / "classic" / "index.html").write_text(
            _inject(classic, "../demo-api.js", "<script>"), encoding="utf-8")
        print("  web app at /, classic dashboard at /classic/")
    else:
        print("  no web/dist build — publishing max.html as the index")
        (site / "index.html").write_text(
            _inject(classic, "demo-api.js", "<script>"), encoding="utf-8")


def main():
    tmp = Path(tempfile.mkdtemp(prefix="maxcrawler-demo-"))
    db_path = tmp / "demo.db"

    # config.load_config() insists on at least one account. These never log in.
    os.environ.update({
        "MAX_USERNAME_1": "danny@example.com", "MAX_PASSWORD_1": "demo",
        "MAX_OWNER_1": gen.OWNER_A,
        "MAX_USERNAME_2": "noa@example.com", "MAX_PASSWORD_2": "demo",
        "MAX_OWNER_2": gen.OWNER_B,
        "DB_PATH": str(db_path),
        "API_TOKEN": "",
    })
    os.chdir(tmp)   # migrations write their .backups/ next to the working directory

    import max_categories
    # Use the bundled snapshot rather than calling MAX, so the build works offline
    # and in CI.
    max_categories.fetch_categories = lambda timeout=20: list(max_categories.FALLBACK_CATEGORIES)

    from database import TransactionDB
    db = TransactionDB(str(db_path))

    ledger = gen.build()
    for owner, txns in ledger.items():
        r = db.upsert(txns, owner=owner)
        print(f"  {owner}: {r['inserted']} transactions")

    for merchant, amount, cat, owner, note, day, start in gen.RECURRING:
        db.add_recurring(merchant, amount, "ILS", cat, owner, note, day, start)
    y, m = map(int, gen.RECURRING[0][6].split("-"))
    while (y, m) <= (gen.TODAY.year, gen.TODAY.month):
        db.generate_recurring(y, m)
        y, m = (y + (m == 12), m % 12 + 1)

    for d, merchant, amount, cat, owner, note in gen.MANUAL:
        db.add_manual(d, merchant, amount, cat, owner, note)
    for key, cat, name in gen.RULES:
        db.set_merchant_category(key, cat, display=name)

    # Importing server runs generate_recurring_up_to_today() against the real clock.
    # The demo is frozen at gen.TODAY, so anything that adds past it is removed.
    import server
    with db._conn() as conn:
        conn.execute("DELETE FROM manual_expenses WHERE activity_date > ?",
                     (gen.TODAY.isoformat(),))
    client = server.app.test_client()

    def get(path):
        resp = client.get(path)
        assert resp.status_code == 200, (path, resp.status_code, resp.data[:200])
        return resp.get_json()

    data = {
        "frozen_at": gen.TODAY.isoformat(),
        "owners": get("/api/owners"),
        "categories": get("/api/categories"),
        "transactions": get("/api/transactions"),
        "recurring": get("/api/recurring"),
        "merchant_rules": get("/api/merchant-rules"),
        "insights": {},
    }

    months = get("/api/insights/overview")["completeness"]["all_months"]
    for owner in ["", gen.OWNER_A, gen.OWNER_B]:
        for month in [""] + months:
            q = "&".join(f"{k}={v}" for k, v in (("owner", owner), ("month", month)) if v)
            qs = f"?{q}" if q else ""
            data["insights"][f"{owner}|{month}"] = {
                "overview": get(f"/api/insights/overview{qs}"),
                "trends": get(f"/api/insights/trends{qs}"),
                "anomalies": get(f"/api/insights/anomalies{qs}"),
            }

    # raw_json is MAX's original response — useful on a real install, dead weight here.
    for t in data["transactions"]:
        t.pop("raw_json", None)

    if SITE.exists():
        shutil.rmtree(SITE)
    SITE.mkdir()
    (SITE / "demo-data.json").write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    shutil.copy(ROOT / "demo" / "demo-api.js", SITE / "demo-api.js")

    _write_pages(SITE)
    (SITE / ".nojekyll").write_text("")

    shutil.rmtree(tmp, ignore_errors=True)
    size = (SITE / "demo-data.json").stat().st_size / 1024
    print(f"Built {SITE} — {len(data['transactions'])} rows, "
          f"{len(data['insights'])} insight snapshots, data {size:.0f} KB")


if __name__ == "__main__":
    main()
