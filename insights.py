"""
Insights — month-over-month movement, category trends, and outlier detection.

Everything here is computed from billed transactions only. Pending authorisations have
no final amount, and including them would move a total that has not happened yet.

Three decisions shape the whole module. Each is a response to something the data
actually does, not a default.

1. Months are compared whole, never extrapolated
   ------------------------------------------------------------------
   MAX bills in batches, not continuously: most charges land on the 8th of
   the month and the rest on the 15th, because each account has its own billing day
   (נועה on the 8th, דני on the 15th). So a month that is "20% elapsed" may already
   hold one account's entire spend and none of the other's.

   Projecting a partial month by day-of-month would therefore be nonsense — on the 10th
   of October the data holds one full account and one empty one, which is neither 32%
   nor 50% of the month. Instead, an incomplete month is excluded from every baseline
   and reported separately, naming which accounts have not billed yet.

2. Baselines are medians, not means
   ------------------------------------------------------------------
   Category spending is heavily skewed. מזון וצריכה has a median charge of ₪45 and a
   mean of ₪140; פנאי, בידור וספורט has a median of ₪10 and a maximum of ₪900. A mean
   baseline would sit above most months and a standard deviation would be dominated by
   the very outliers it is supposed to find.

3. An outlier must be both statistically odd and materially large
   ------------------------------------------------------------------
   A robust z-score alone over-fires. פנאי, בידור וספורט is mostly ₪10 app
   subscriptions, giving a MAD of ₪4 — on that scale an ordinary ₪60 purchase scores
   z ≈ 8 and would be reported as an anomaly. Nobody needs to be told about a ₪60
   charge.

   So every detector below requires a money-terms threshold as well as a statistical
   one, and a minimum sample before it will say anything at all. Fewer, truer flags.
"""
import logging
import statistics
from collections import defaultdict

logger = logging.getLogger(__name__)

# ── thresholds ────────────────────────────────────────────────────────────────
# Collected here rather than scattered through the code: these are judgement calls
# about what is worth someone's attention, and they should be easy to retune.

MIN_MONTHS_FOR_TREND      = 3      # below this, a "trend" is two points and noise
TREND_MATERIAL_PCT        = 0.15   # ignore category moves smaller than this
TREND_MATERIAL_ILS        = 150    # ...and smaller than this in money terms

OUTLIER_MIN_SAMPLE        = 20     # charges needed in a category before scoring one
OUTLIER_Z                 = 3.5    # robust z, via median and MAD
OUTLIER_MIN_ILS           = 200    # never flag a charge smaller than this
OUTLIER_MIN_RATIO         = 3.0    # ...or less than this multiple of the median

MERCHANT_MIN_SAMPLE       = 5      # prior charges needed to know a merchant's normal
MERCHANT_SPIKE_RATIO      = 2.5
MERCHANT_SPIKE_MIN_ILS    = 100    # absolute jump, on top of the ratio

RECURRING_MIN_CHARGES     = 4      # a subscription needs a track record
RECURRING_TOLERANCE       = 0.02   # amounts within 2% count as "the same price"
RECURRING_MIN_DELTA_ILS   = 5
RECURRING_MIN_DELTA_PCT   = 0.05

NEW_MERCHANT_MIN_ILS      = 300    # a first charge worth mentioning

CATEGORY_JUMP_RATIO       = 1.75
CATEGORY_JUMP_MIN_ILS     = 300

# MAD -> standard-deviation-equivalent for a normal distribution.
MAD_TO_SIGMA = 0.6745

# Floor for the MAD scale. Without it a category of near-identical small charges has a
# MAD near zero, every ordinary purchase scores as infinitely unusual, and the detector
# reports noise with great confidence.
MAD_FLOOR_ILS = 25.0


def _median(values):
    return statistics.median(values) if values else 0.0


def _mad(values, med=None):
    """Median absolute deviation — the spread measure that outliers cannot inflate."""
    if not values:
        return 0.0
    med = _median(values) if med is None else med
    return statistics.median([abs(v - med) for v in values])


def _robust_z(value, values):
    """How unusual `value` is against `values`, on a median/MAD scale."""
    med = _median(values)
    scale = max(_mad(values, med), MAD_FLOOR_ILS)
    return MAD_TO_SIGMA * (value - med) / scale, med


def _ym(d: str) -> str:
    return (d or "")[:7]


class Insights:
    """Reads through TransactionDB. Holds no state beyond the rows it loads."""

    def __init__(self, db):
        self.db = db

    # ── loading ───────────────────────────────────────────────────────────────

    def _rows(self, owner=None):
        """Billed rows only, across MAX transactions and manual expenses."""
        res = self.db.query_expenses(status="billed", owner=owner, limit=1000000)
        return [r for r in res["items"] if r.get("activity_date")]

    # ── month completeness ────────────────────────────────────────────────────

    def month_completeness(self, rows) -> dict:
        """Work out which months can be compared, and why the newest one may not be.

        An account bills on its own day, so a month is only comparable once every
        account that normally bills has done so. Rather than guess from the calendar,
        this asks the data: an account is "expected" in a month if it billed in each of
        the three preceding months, and the month is incomplete if such an account is
        missing from it.
        """
        months = sorted({_ym(r["activity_date"]) for r in rows})
        owners_by_month = defaultdict(set)
        for r in rows:
            if r.get("account_owner"):
                owners_by_month[_ym(r["activity_date"])].add(r["account_owner"])

        complete, partial = [], {}
        for i, m in enumerate(months):
            prior = months[max(0, i - 3):i]
            if len(prior) < 3:
                # Not enough history to know who is expected; treat as complete.
                complete.append(m)
                continue
            expected = set.intersection(*(owners_by_month[p] for p in prior)) \
                if all(owners_by_month[p] for p in prior) else set()
            missing = expected - owners_by_month[m]
            if missing:
                partial[m] = sorted(missing)
            else:
                complete.append(m)

        # Note there is deliberately no blanket "the current month is always partial"
        # rule. Because billing lands on the 8th and the 15th, by mid-month both
        # accounts have usually charged and the month really is comparable — marking
        # it partial anyway would throw away the most recent month every time. The
        # owner test above already catches the case that matters: early in a month,
        # when one account has billed and the other has not.

        return {"all_months": months, "complete": complete, "partial": partial}


    @staticmethod
    def _resolve_target(completeness, requested):
        """Which month to report on, and whether it is safe to compare.

        `requested` is a YYYY-MM from the caller, or None for "the most recent month
        worth reporting". A requested month is honoured even when it is incomplete —
        the caller asked for it — but the return value says so, so the UI can label it
        instead of quietly presenting a half month as a full one.

        Returns (month, is_partial, awaiting) or (None, False, []) when there is
        nothing to report.
        """
        comp = completeness["complete"]
        partial = completeness["partial"]
        if requested:
            if requested not in completeness["all_months"]:
                return None, False, []
            return requested, requested in partial, partial.get(requested, [])
        if comp:
            return comp[-1], False, []
        return None, False, []

    # ── overview ──────────────────────────────────────────────────────────────

    def monthly_overview(self, owner=None, months=12, month=None) -> dict:
        """Totals per month, plus how one month compares against its own history.

        `month` selects which month to report on (YYYY-MM); the default is the most
        recent complete one. Any past month can be asked for, so the comparison works
        backwards through the whole history and not only on the newest data.

        Comparisons are against the previous **complete** month and the same month a
        year earlier. Either is reported as `null` when the counterpart is missing or
        itself incomplete — never compared against a partial figure, since a month
        missing one account's billing batch is not a smaller month, it is an unfinished
        one.
        """
        rows = self._rows(owner)
        if not rows:
            return {"months": [], "latest": None,
                    "completeness": {"all_months": [], "complete": [], "partial": {}}}

        completeness = self.month_completeness(rows)
        totals, counts = defaultdict(float), defaultdict(int)
        for r in rows:
            m = _ym(r["activity_date"])
            totals[m] += r["amount"] or 0
            counts[m] += 1

        series = [{
            "month": m,
            "total": round(totals[m], 2),
            "count": counts[m],
            "complete": m in completeness["complete"],
            "awaiting": completeness["partial"].get(m, []),
        } for m in completeness["all_months"]][-months:]

        latest = None
        comp = completeness["complete"]
        cur, is_partial, awaiting = self._resolve_target(completeness, month)
        if cur:
            # Baselines only ever use complete months strictly before the target, so a
            # requested month never compares itself against a later one.
            earlier = [m for m in comp if m < cur]
            prev = earlier[-1] if earlier else None
            year_ago = f"{int(cur[:4]) - 1}{cur[4:]}"
            baseline = [totals[m] for m in earlier[-12:]]
            latest = {
                "month": cur,
                "is_partial": is_partial,
                "awaiting": awaiting,
                "total": round(totals[cur], 2),
                "count": counts[cur],
                "prev_month": prev,
                "prev_total": round(totals[prev], 2) if prev else None,
                "mom_pct": _pct(totals[cur], totals[prev]) if prev else None,
                "year_ago_month": year_ago if year_ago in comp else None,
                "year_ago_total": round(totals[year_ago], 2) if year_ago in comp else None,
                "yoy_pct": _pct(totals[cur], totals[year_ago]) if year_ago in comp else None,
                "median_12m": round(_median(baseline), 2) if baseline else None,
                "vs_median_pct": _pct(totals[cur], _median(baseline)) if baseline else None,
            }

        return {"months": series, "latest": latest, "completeness": completeness}

    # ── category trends ───────────────────────────────────────────────────────

    def category_trends(self, owner=None, lookback=6, month=None) -> list:
        """Per category: one month against its own recent median.

        `month` defaults to the most recent complete month; pass a YYYY-MM to look at
        any earlier one. The baseline always comes from complete months strictly before
        the target, so asking about a past month compares it against what was known
        then, not against everything since.

        The baseline is the median of up to `lookback` preceding complete months, so a
        single unusual month does not reset what "normal" means. Categories with fewer
        than MIN_MONTHS_FOR_TREND months of history are returned with
        `enough_history: false` rather than given a meaningless percentage.
        """
        rows = self._rows(owner)
        if not rows:
            return []
        completeness = self.month_completeness(rows)
        comp = completeness["complete"]
        current, _is_partial, _awaiting = self._resolve_target(completeness, month)
        if not current:
            return []
        earlier = [m for m in comp if m < current]

        by_cat_month = defaultdict(lambda: defaultdict(float))
        names = {}
        for r in rows:
            cid = r.get("category_id") or 0
            by_cat_month[cid][_ym(r["activity_date"])] += r["amount"] or 0
            names[cid] = r.get("category_name") or "לא מסווג"

        out = []
        for cid, per_month in by_cat_month.items():
            history = [per_month.get(m, 0.0) for m in earlier[-lookback:]]
            months_seen = len([m for m in comp if m <= current and per_month.get(m)])
            cur_total = per_month.get(current, 0.0)
            baseline = _median(history) if history else 0.0
            delta = cur_total - baseline
            pct = _pct(cur_total, baseline)

            material = (
                abs(delta) >= TREND_MATERIAL_ILS
                and (pct is None or abs(pct) >= TREND_MATERIAL_PCT * 100)
            )
            enough = months_seen >= MIN_MONTHS_FOR_TREND and len(history) >= MIN_MONTHS_FOR_TREND

            out.append({
                "category_id": cid,
                "category_name": names.get(cid, "לא מסווג"),
                "month": current,
                "total": round(cur_total, 2),
                "baseline_median": round(baseline, 2),
                "delta": round(delta, 2),
                "pct": pct,
                "months_of_history": months_seen,
                "enough_history": enough,
                "direction": ("up" if delta > 0 else "down" if delta < 0 else "flat"),
                "material": bool(material and enough),
                "history": [round(per_month.get(m, 0.0), 2)
                            for m in (earlier[-lookback:] + [current])],
            })

        out.sort(key=lambda d: -abs(d["delta"]))
        return out

    # ── anomalies ─────────────────────────────────────────────────────────────

    def anomalies(self, owner=None, month=None, lookback_months=12) -> list:
        """Charges and category movements worth a second look, most severe first.

        Every detector needs both a statistical signal and a money-terms threshold —
        see the module docstring for why a robust z-score alone is not enough here.
        Refunds are never flagged as overspending; a large credit is good news.
        """
        rows = self._rows(owner)
        if not rows:
            return []
        completeness = self.month_completeness(rows)
        comp = completeness["complete"]
        target, _is_partial, _awaiting = self._resolve_target(completeness, month)
        if not target:
            return []

        charges = [r for r in rows if r.get("txn_type") != "refund" and (r["amount"] or 0) > 0]
        in_month = [r for r in charges if _ym(r["activity_date"]) == target]
        history = [r for r in charges if _ym(r["activity_date"]) < target]

        found = []
        found += self._outliers_in_category(in_month, history)
        found += self._merchant_spikes(in_month, history)
        found += self._recurring_changes(in_month, history)
        found += self._new_merchants(in_month, history)
        found += self._category_jumps(rows, comp, target, lookback_months)

        found.sort(key=lambda a: -a["severity"])
        return found

    def _outliers_in_category(self, in_month, history):
        by_cat = defaultdict(list)
        for r in history:
            by_cat[r.get("category_id") or 0].append(r["amount"])

        out = []
        for r in in_month:
            cid = r.get("category_id") or 0
            prior = by_cat.get(cid, [])
            if len(prior) < OUTLIER_MIN_SAMPLE:
                continue
            amount = r["amount"]
            if amount < OUTLIER_MIN_ILS:
                continue
            z, med = _robust_z(amount, prior)
            if z < OUTLIER_Z or med <= 0 or amount < med * OUTLIER_MIN_RATIO:
                continue
            out.append({
                "type": "large_for_category",
                "severity": round(min(z / OUTLIER_Z, 4.0) * 25, 1),
                "date": r["activity_date"],
                "merchant": r.get("merchant_display") or r.get("merchant_name"),
                "category_name": r.get("category_name"),
                "amount": round(amount, 2),
                "baseline": round(med, 2),
                "z": round(z, 1),
                "message": (f"₪{amount:,.0f} ב{r.get('merchant_display') or ''} — "
                            f"גבוה פי {amount / med:.1f} מהחיוב האופייני בקטגוריה "
                            f"({r.get('category_name')}, חציון ₪{med:,.0f})"),
                "expense_id": r.get("id"),
            })
        return out

    def _merchant_spikes(self, in_month, history):
        by_merchant = defaultdict(list)
        for r in history:
            key = r.get("merchant_key") or r.get("merchant_name")
            if key:
                by_merchant[key].append(r["amount"])

        out = []
        for r in in_month:
            key = r.get("merchant_key") or r.get("merchant_name")
            prior = by_merchant.get(key, [])
            if len(prior) < MERCHANT_MIN_SAMPLE:
                continue
            amount, med = r["amount"], _median(prior)
            if med <= 0:
                continue
            if amount < med * MERCHANT_SPIKE_RATIO or amount - med < MERCHANT_SPIKE_MIN_ILS:
                continue
            out.append({
                "type": "merchant_spike",
                "severity": round(min(amount / med, 8.0) * 10, 1),
                "date": r["activity_date"],
                "merchant": r.get("merchant_display") or r.get("merchant_name"),
                "category_name": r.get("category_name"),
                "amount": round(amount, 2),
                "baseline": round(med, 2),
                "message": (f"₪{amount:,.0f} ב{r.get('merchant_display') or ''} — "
                            f"בדרך כלל ₪{med:,.0f} שם ({len(prior)} חיובים קודמים)"),
                "expense_id": r.get("id"),
            })
        return out

    def _recurring_changes(self, in_month, history):
        """A subscription whose price moved.

        Looks for a merchant charged in several distinct months at a steady amount,
        then a different amount now. Worth surfacing because a standing charge that
        creeps up is exactly the spending nobody re-examines.
        """
        by_merchant = defaultdict(list)
        for r in history:
            key = r.get("merchant_key") or r.get("merchant_name")
            if key:
                by_merchant[key].append(r)

        out = []
        for r in in_month:
            key = r.get("merchant_key") or r.get("merchant_name")
            prior = by_merchant.get(key, [])
            if len(prior) < RECURRING_MIN_CHARGES:
                continue
            if len({_ym(p["activity_date"]) for p in prior}) < 3:
                continue   # several charges in one month is not a subscription

            recent = sorted(prior, key=lambda p: p["activity_date"])[-6:]
            amounts = [p["amount"] for p in recent]
            steady = _median(amounts)
            if steady <= 0:
                continue
            # Every recent charge must sit at the same price for this to be a change.
            if any(abs(a - steady) > steady * RECURRING_TOLERANCE for a in amounts):
                continue

            delta = r["amount"] - steady
            if abs(delta) < RECURRING_MIN_DELTA_ILS or \
               abs(delta) < steady * RECURRING_MIN_DELTA_PCT:
                continue

            direction = "עלה" if delta > 0 else "ירד"
            out.append({
                "type": "recurring_change",
                "severity": round(min(abs(delta) / max(steady, 1) * 100, 60), 1),
                "date": r["activity_date"],
                "merchant": r.get("merchant_display") or r.get("merchant_name"),
                "category_name": r.get("category_name"),
                "amount": round(r["amount"], 2),
                "baseline": round(steady, 2),
                "message": (f"חיוב קבוע ב{r.get('merchant_display') or ''} {direction} "
                            f"מ-₪{steady:,.0f} ל-₪{r['amount']:,.0f} "
                            f"({delta:+,.0f}, {delta / steady * 100:+.0f}%)"),
                "expense_id": r.get("id"),
            })
        return out

    def _new_merchants(self, in_month, history):
        seen = {r.get("merchant_key") or r.get("merchant_name") for r in history}
        out = []
        for r in in_month:
            key = r.get("merchant_key") or r.get("merchant_name")
            if key in seen or r["amount"] < NEW_MERCHANT_MIN_ILS:
                continue
            out.append({
                "type": "new_merchant",
                "severity": round(min(r["amount"] / NEW_MERCHANT_MIN_ILS, 5.0) * 8, 1),
                "date": r["activity_date"],
                "merchant": r.get("merchant_display") or r.get("merchant_name"),
                "category_name": r.get("category_name"),
                "amount": round(r["amount"], 2),
                "baseline": None,
                "message": (f"סוחר חדש: ₪{r['amount']:,.0f} ב"
                            f"{r.get('merchant_display') or ''} — חיוב ראשון ממנו"),
                "expense_id": r.get("id"),
            })
        return out

    def _category_jumps(self, rows, comp, target, lookback):
        by_cat_month = defaultdict(lambda: defaultdict(float))
        names = {}
        for r in rows:
            cid = r.get("category_id") or 0
            by_cat_month[cid][_ym(r["activity_date"])] += r["amount"] or 0
            names[cid] = r.get("category_name") or "לא מסווג"

        prior_months = [m for m in comp if m < target][-lookback:]
        out = []
        for cid, per_month in by_cat_month.items():
            history = [per_month.get(m, 0.0) for m in prior_months]
            if len([h for h in history if h]) < MIN_MONTHS_FOR_TREND:
                continue
            cur, med = per_month.get(target, 0.0), _median(history)
            if med <= 0 or cur < med * CATEGORY_JUMP_RATIO or cur - med < CATEGORY_JUMP_MIN_ILS:
                continue
            out.append({
                "type": "category_jump",
                "severity": round(min(cur / med, 6.0) * 12, 1),
                "date": target,
                "merchant": None,
                "category_name": names.get(cid),
                "amount": round(cur, 2),
                "baseline": round(med, 2),
                "message": (f"{names.get(cid)}: ₪{cur:,.0f} החודש מול חציון "
                            f"₪{med:,.0f} ב-{len(history)} החודשים הקודמים "
                            f"({cur / med:.1f}x)"),
                "expense_id": None,
            })
        return out


def _pct(current, baseline):
    """Percent change, or None when a baseline of zero makes it meaningless."""
    if not baseline:
        return None
    return round((current - baseline) / abs(baseline) * 100, 1)
