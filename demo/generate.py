#!/usr/bin/env python3
"""
Synthetic data for the GitHub Pages demo.

Nothing here comes from a real account. The script invents two people, three cards
and two years of spending, shapes every charge like a MAX API transaction, and feeds
them through the project's own `TransactionDB.upsert` — so merchant keys, refunds,
pending rows and categories are derived by the real code, not faked a second time.

The data is deliberately built to exercise what the dashboard is good at:

    - two billing days (one account on the 8th, the other on the 15th), which is what
      the insights' month-completeness logic exists for
    - one shop under two spellings sharing a merchant number
    - a merchant MAX files under two categories (the פיצול badge)
    - foreign-currency charges, refunds, installments, pending authorisations
    - a subscription price rise, a merchant spike, a large new merchant and an
      outlier in the latest month, so the תובנות tab has something to say

Deterministic: the same seed always produces the same ledger.
"""
import random
from datetime import date, timedelta

SEED = 20260929

OWNER_A = "דני"    # bills on the 15th, two cards
OWNER_B = "נועה"   # bills on the 8th, one card
CARDS = {OWNER_A: ["4417", "9082"], OWNER_B: ["5530"]}
BILLING_DAY = {OWNER_A: 15, OWNER_B: 8}

START = date(2024, 9, 1)
TODAY = date(2026, 9, 29)


# ── merchants ────────────────────────────────────────────────────────────────
# (name, merchantNumber, categoryId, typical amount, spread, visits per month, owners)
# A merchantNumber of "000000000" is MAX's placeholder, used for foreign charges.
MERCHANTS = [
    # groceries
    ("שופרסל דיל גבעתיים",  "005112340", 7, 290, 0.30, 4.0, "AB"),
    ("רמי לוי שיווק השקמה",  "004419021", 7, 420, 0.25, 1.5, "A"),
    ("יוחננוף ראשון לציון",  "006814207", 7, 380, 0.25, 1.2, "B"),
    ("מכולת יוסי",          "003301177", 7, 48, 0.35, 5.0, "AB"),
    ("AM:PM דיזנגוף",        "002845510", 7, 62, 0.50, 2.5, "B"),
    ("פירות וירקות השוק",    "001902233", 7, 85, 0.40, 1.5, "A"),
    # restaurants & cafés
    ("ארומה תל אביב",        "007710045", 20, 44, 0.35, 3.0, "AB"),
    ("קפה גרג",              "007712290", 20, 52, 0.30, 1.5, "B"),
    ("WOLT",                "008830112", 20, 118, 0.30, 2.5, "AB"),
    ("פיצה שמש",             "003390018", 20, 96, 0.25, 0.8, "A"),
    ("מסעדת הדייג",          "005590321", 20, 210, 0.20, 0.3, "AB"),
    # fuel & utilities
    ("פז יבנה",              "001120887", 2, 290, 0.20, 2.0, "A"),
    ("דלק מוטורס",           "001130442", 2, 260, 0.20, 1.0, "B"),
    # transport
    ("PANGO",               "009912004", 10, 18, 0.50, 4.0, "AB"),
    ("רב-קו אונליין",        "009920117", 10, 60, 0.30, 1.0, "B"),
    ("כביש 6",               "009931500", 10, 42, 0.45, 1.0, "A"),
    # pharmacy & health
    ("סופר-פארם",            "002210334", 12, 95, 0.40, 1.8, "AB"),
    ("בית מרקחת הרצל",       "002219911", 12, 60, 0.40, 0.4, "A"),
    # fashion
    ("ZARA",                "004501882", 3, 260, 0.50, 0.5, "B"),
    ("קסטרו",                "004502717", 3, 190, 0.45, 0.4, "AB"),
    ("נעלי גלי",             "004503306", 3, 240, 0.30, 0.2, "B"),
    # home
    ("איקאה ראשון לציון",    "006120045", 4, 380, 0.70, 0.25, "AB"),
    ("ACE",                 "006130220", 4, 140, 0.60, 0.4, "A"),
    # electronics
    ("KSP",                 "006610991", 6, 320, 0.80, 0.3, "A"),
    # leisure
    ("סינמה סיטי",           "007220450", 9, 96, 0.25, 0.6, "AB"),
    # cosmetics
    ("מספרת שירן",           "005810063", 19, 180, 0.30, 0.6, "B"),
    ("סבון של פעם",          "005820177", 19, 75, 0.40, 0.3, "B"),
    # pets
    ("חיות ושות'",           "005930482", 18, 160, 0.40, 0.8, "A"),
    # books
    ("צומת ספרים",           "003620119", 8, 88, 0.35, 0.3, "AB"),
    # misc
    ("PAYBOX",              "008812345", 17, 120, 0.60, 0.8, "AB"),
    ("כספומט בנק",           "000912003", 16, 400, 0.40, 0.4, "A"),
]

# One shop, two spellings, one merchant number — merchant_key unifies them.
SPELLING_TWINS = ("קצביית הגליל", "הגליל - קצביה", "003355881", 7, 145)

# MAX files this one under two categories — the dashboard's פיצול badge.
SPLIT_MERCHANT = ("סופר הכל בו", "003388112", (7, 14), 130)

# Foreign-currency merchants (USD). Placeholder merchant number, as MAX does.
FOREIGN = [
    ("AMAZON MKTPLACE PMTS   AMZN.COM/BILLWA US", 6, 38, 0.8),
    ("ALIEXPRESS             LUXEMBOURG    LU", 14, 14, 0.7),
    ("PAYPAL *STEAM GAMES    1881220415    DE", 9, 22, 0.3),
]

# Subscriptions: (name, merchantNumber, categoryId, [(from YYYY-MM, amount), ...], owner, day)
SUBSCRIPTIONS = [
    ("NETFLIX.COM", "000000000", 9, [("2024-09", 49.9), ("2026-06", 59.9)], OWNER_A, 14),
    ("SPOTIFY", "000000000", 9, [("2024-09", 23.9)], OWNER_B, 3),
    ("פרטנר תקשורת", "001510220", 13, [("2024-09", 99.0)], OWNER_A, 1),
    ("HOT מובייל", "001520331", 13, [("2024-09", 39.9)], OWNER_B, 1),
    ("הראל ביטוח בריאות", "000718364", 1, [("2024-09", 212.4), ("2025-09", 228.6)], OWNER_A, 5),
    ("מי אביבים", "001190014", 11, [("2024-09", 0)], OWNER_A, 20),   # bimonthly, below
]


def _rand_amount(rng, typical, spread):
    return round(max(5.0, rng.lognormvariate(0, spread) * typical), 1)


def _billing_date(owner, purchase: date) -> date:
    """The billing day on or after the purchase's cycle end."""
    day = BILLING_DAY[owner]
    d = date(purchase.year, purchase.month, day)
    if purchase >= d:
        y, m = (purchase.year + (purchase.month == 12), purchase.month % 12 + 1)
        d = date(y, m, day)
    return d


class Ledger:
    def __init__(self):
        self.rng = random.Random(SEED)
        self.rows = {OWNER_A: [], OWNER_B: []}
        self._seq = 0

    def _next(self):
        self._seq += 1
        return self._seq

    def add(self, owner, purchase: date, name, number, category, amount,
            commercial="", currency="ILS", original=None, plan="רגילה",
            installments=None, pending=False, uid=None, card=None):
        n = self._next()
        uid = uid or f"U{n:07d}"
        billed = None if pending else _billing_date(owner, purchase)
        if billed and billed > TODAY:
            # Would bill in a cycle that has not closed yet. Only the explicit pending
            # set below represents that period, so the ledger ends cleanly.
            return None
        txn = {
            "uid": uid,
            "arn": None if pending else f"5190217{n:015d}{self.rng.randint(100, 999)}",
            "shortCardNumber": card or self.rng.choice(CARDS[owner]),
            "purchaseDate": f"{purchase.isoformat()}T{self.rng.randint(8, 21):02d}:"
                            f"{self.rng.randint(0, 59):02d}:00",
            "paymentDate": f"{billed.isoformat()}T00:00:00" if billed else None,
            "merchantName": name,
            "actualPaymentAmount": None if pending else amount,
            "amount": amount,
            "originalAmount": original if original is not None else amount,
            "originalCurrency": currency,
            "planName": plan,
            "categoryId": category,
            "tableType": 10 if pending else 1,
            "dealData": {"originalTerm": installments or 1,
                         "refNbr": f"{self.rng.randint(10**9, 10**10 - 1)}"},
            "merchantData": {"merchantNumber": number,
                             "merchantCommercialName": commercial},
        }
        self.rows[owner].append(txn)
        return txn


def _months(start: date, end: date):
    y, m = start.year, start.month
    while (y, m) <= (end.year, end.month):
        yield y, m
        y, m = (y + (m == 12), m % 12 + 1)


def _day(y, m, d):
    import calendar
    return date(y, m, min(d, calendar.monthrange(y, m)[1]))


def build() -> dict:
    """Return {owner: [MAX-shaped transaction, ...]}."""
    L = Ledger()
    rng = L.rng

    def in_range(owner, d):
        return START <= d <= TODAY

    for y, m in _months(START, TODAY):
        season = 1.0 + (0.18 if m in (4, 9, 10, 12) else 0.0)   # holidays
        for name, number, cat, typical, spread, rate, who in MERCHANTS:
            if rate == 0:
                continue
            for owner in (OWNER_A, OWNER_B):
                if (owner == OWNER_A and "A" not in who) or \
                   (owner == OWNER_B and "B" not in who):
                    continue
                if rate < 1:
                    visits = 1 if rng.random() < rate else 0
                else:
                    visits = max(0, round(rng.gauss(rate * season, rate ** 0.5 * 0.6)))
                for _ in range(visits):
                    d = _day(y, m, rng.randint(1, 28))
                    if not in_range(owner, d):
                        continue
                    L.add(owner, d, name, number, cat,
                          _rand_amount(rng, typical * season, spread))

        # spelling twins — same shop, two terminal labels
        for _ in range(rng.randint(1, 3)):
            d = _day(y, m, rng.randint(1, 28))
            if in_range(OWNER_A, d):
                label = SPELLING_TWINS[0] if rng.random() < 0.6 else SPELLING_TWINS[1]
                L.add(OWNER_A, d, label, SPELLING_TWINS[2], SPELLING_TWINS[3],
                      _rand_amount(rng, SPELLING_TWINS[4], 0.3),
                      commercial="קצביית הגליל בע\"מ")

        # the merchant MAX cannot make its mind up about
        for _ in range(rng.randint(0, 2)):
            d = _day(y, m, rng.randint(1, 28))
            if in_range(OWNER_B, d):
                cat = SPLIT_MERCHANT[2][0] if rng.random() < 0.65 else SPLIT_MERCHANT[2][1]
                L.add(OWNER_B, d, SPLIT_MERCHANT[0], SPLIT_MERCHANT[1], cat,
                      _rand_amount(rng, SPLIT_MERCHANT[3], 0.4))

        # foreign currency
        for name, cat, usd, rate in FOREIGN:
            if rng.random() < rate:
                d = _day(y, m, rng.randint(1, 28))
                owner = OWNER_A if rng.random() < 0.6 else OWNER_B
                if in_range(owner, d):
                    original = round(usd * rng.uniform(0.5, 1.8), 2)
                    L.add(owner, d, name, "000000000", cat, round(original * 3.68, 1),
                          currency="USD", original=original, plan="חיוב עסקות מיידי")

        # subscriptions
        for name, number, cat, prices, owner, dom in SUBSCRIPTIONS:
            d = _day(y, m, dom)
            if not in_range(owner, d):
                continue
            if name == "מי אביבים":
                if m % 2 == 1:
                    L.add(owner, d, name, number, cat, round(rng.uniform(170, 260), 1))
                continue
            price = [p for since, p in prices if f"{y}-{m:02d}" >= since][-1]
            L.add(owner, d, name, number, cat, price,
                  card=CARDS[owner][0], plan="הוראת קבע")

        # municipal tax, bimonthly
        if m % 2 == 0:
            d = _day(y, m, 15)
            if in_range(OWNER_B, d):
                L.add(OWNER_B, d, "עיריית גבעתיים - ארנונה", "001199001", 11,
                      round(612.0 * (1.03 if y >= 2026 else 1.0), 1), plan="הוראת קבע")
        # electricity, bimonthly
        if m % 2 == 1:
            d = _day(y, m, 22)
            if in_range(OWNER_A, d):
                summer = m in (7, 9)
                L.add(OWNER_A, d, "חברת החשמל לישראל", "001101001", 2,
                      round(rng.uniform(520, 640) * (1.35 if summer else 1.0), 1),
                      plan="הוראת קבע")

    # ── set pieces ───────────────────────────────────────────────────────────

    # A laptop in 12 installments, one row per billing
    for i in range(12):
        d = _day(2025, 11, 18) + timedelta(days=31 * i)
        if in_range(OWNER_A, d):
            L.add(OWNER_A, d, "KSP", "006610991", 6, 541.6, plan="תשלומים",
                  installments=12, commercial="קיי.אס.פי מחשבים")

    # Flights and a hotel abroad for a summer holiday
    L.add(OWNER_B, date(2025, 6, 12), "אל על נתיבי אויר", "005400112", 5, 4380.0)
    L.add(OWNER_B, date(2025, 7, 30), "BOOKING.COM            AMSTERDAM     NL",
          "000000000", 5, 2946.0, currency="EUR", original=736.5)
    L.add(OWNER_A, date(2026, 7, 21), "ישראייר", "005400271", 5, 2610.0)

    # Refunds: a returned jacket, a cancelled order, a Wolt credit
    for owner, d, name, number, cat, amt in [
        (OWNER_B, date(2025, 11, 3), "ZARA", "004501882", 3, -289.0),
        (OWNER_A, date(2026, 2, 17), "KSP", "006610991", 6, -459.0),
        (OWNER_A, date(2026, 8, 25), "WOLT", "008830112", 20, -64.0),
    ]:
        L.add(owner, d, name, number, cat, amt)

    # Latest complete month (billed Sept 2026): things the insights should catch
    L.add(OWNER_A, date(2026, 8, 20), "מוסך אלון", "007801234", 10, 3860.0)       # new, large
    L.add(OWNER_B, date(2026, 8, 24), "סופר-פארם", "002210334", 12, 612.0)         # merchant spike
    L.add(OWNER_A, date(2026, 8, 28), "איקאה ראשון לציון", "006120045", 4, 2740.0)  # outlier
    for d, name, number, amt in [                                                   # category jump
        (4, "WOLT", "008830112", 186.0), (9, "מסעדת הדייג", "005590321", 236.0),
        (13, "WOLT", "008830112", 204.5), (19, "ארומה תל אביב", "007710045", 96.0),
        (23, "מסעדת הדייג", "005590321", 228.0), (27, "WOLT", "008830112", 171.0)]:
        L.add(OWNER_B, date(2026, 8, d), name, number, 20, amt)

    # Pending authorisations in the last days
    for owner in (OWNER_A, OWNER_B):
        for _ in range(6):
            d = TODAY - timedelta(days=rng.randint(0, 5))
            name, number, cat, typical, spread, *_ = rng.choice(MERCHANTS[:12])
            L.add(owner, d, name, number, cat, _rand_amount(rng, typical, spread),
                  pending=True)

    return L.rows


# Manual expenses and recurring rules — the things the card never sees.
RECURRING = [
    # merchant, amount, category, owner, note, day, start_ym
    ("שכר דירה", 6200.0, 1002, OWNER_A, "העברה בנקאית", 1, "2024-09"),
    ("גן ילדים — הדס", 2350.0, 1001, OWNER_B, "הוראת קבע מהבנק", 1, "2024-09"),
]

MANUAL = [
    # date, merchant, amount, category, owner, note
    ("2026-09-12", "שוק הכרמל (מזומן)", 164.0, 7, OWNER_B, "פירות לחג"),
    ("2026-09-18", "תספורת (Bit)", 80.0, 19, OWNER_A, ""),
    ("2026-08-30", "מתנה לחתונה (Bit)", 750.0, 17, OWNER_A, "חתונה של עומר"),
    ("2026-07-05", "חניון (מזומן)", 25.0, 10, OWNER_B, ""),
]

# Merchant rules the demo user has already set.
RULES = [
    ("mn:003388112", 7, "סופר הכל בו"),   # settle the split merchant as groceries
]
