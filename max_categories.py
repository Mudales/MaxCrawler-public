"""
MAX's official category list — fetched from MAX, not invented here.

Endpoint
--------
    GET https://www.max.co.il/api/contents/getCategories

Public, no authentication. Returns 22 categories with `id`, `name` and `color`. The
`id` is the same `categoryId` that appears on every transaction, so this is the
authoritative name for a category — the only one.

Finding it took some digging and is worth recording. The transaction table renders a
category through `getCategoryName(categoryId)`, which reads a cached
`transactionService.categories`; that cache is filled by `/contents/getCategories`.
A different method, `getCategories()` in the main bundle, calls `/CardCategories` —
that one 404s and is a dead path for *credit card* categories, not transaction ones.
Neither the names nor the ids appear anywhere in the JavaScript bundles.

Local categories
----------------
MAX has no category for things like rent or childcare, which only exist as manually
entered expenses here. Those live at ids >= LOCAL_CATEGORY_BASE so MAX can add
categories 23, 24, ... without ever colliding with them.
"""
import logging

import requests

logger = logging.getLogger(__name__)

CATEGORIES_URL = "https://www.max.co.il/api/contents/getCategories"

# Local categories start here. MAX currently uses 1-22; leaving a wide gap means a new
# MAX category can be adopted by id without renumbering anything local.
LOCAL_CATEGORY_BASE = 1000

# Emoji per MAX category id. MAX ships PNG icons and a colour; the colour is stored and
# used, but the dashboard's cards are built around emoji, so these stand in for the
# images. Presentation only — no logic depends on them.
CATEGORY_EMOJI = {
    1:  "🛡️",   # ביטוח
    2:  "⛽",   # דלק, חשמל וגז
    3:  "👗",   # אופנה
    4:  "🛋️",   # עיצוב הבית
    5:  "✈️",   # טיסות ותיירות
    6:  "💻",   # חשמל ומחשבים
    7:  "🛒",   # מזון וצריכה
    8:  "📚",   # ספרים ודפוס
    9:  "🎭",   # פנאי, בידור וספורט
    10: "🚗",   # תחבורה ורכבים
    11: "🏛️",   # עירייה וממשלה
    12: "💊",   # רפואה ובתי מרקחת
    13: "📞",   # שירותי תקשורת
    14: "📦",   # שונות
    15: "💳",   # מוצרי אשראי max
    16: "🏧",   # משיכת מזומן
    17: "🏦",   # העברת כספים
    18: "🐾",   # חיות מחמד
    19: "💄",   # קוסמטיקה וטיפוח
    20: "🍽️",   # מסעדות, קפה וברים
    21: "💱",   # מט"ח
    22: "💳",   # מוצרי max
}

DEFAULT_EMOJI = "📦"

# Snapshot taken 2026-09-20, used when MAX is unreachable so a fresh install still gets
# real names. `fetch_categories()` is the source of truth; this is only a fallback.
FALLBACK_CATEGORIES = [
    (1,  "ביטוח",                 "#2550ff"),
    (2,  "דלק, חשמל וגז",         "#3dc0e9"),
    (3,  "אופנה",                 "#00a3ad"),
    (4,  "עיצוב הבית",            "#c20017"),
    (5,  "טיסות ותיירות",         "#b200df"),
    (6,  "חשמל ומחשבים",          "#7800f7"),
    (7,  "מזון וצריכה",           "#ff3f9b"),
    (8,  "ספרים ודפוס",           "#ff2a11"),
    (9,  "פנאי, בידור וספורט",    "#ff7121"),
    (10, "תחבורה ורכבים",         "#009950"),
    (11, "עירייה וממשלה",         "#f9b300"),
    (12, "רפואה ובתי מרקחת",      "#879aff"),
    (13, "שירותי תקשורת",         "#b6c700"),
    (14, "שונות",                 "#ecd400"),
    (15, "מוצרי אשראי max",       "#002aa9"),
    (16, "משיכת מזומן",           "#1bc200"),
    (17, "העברת כספים",           "#aa82ff"),
    (18, "חיות מחמד",             "#922108"),
    (19, "קוסמטיקה וטיפוח",       "#ff8dab"),
    (20, "מסעדות, קפה וברים",     "#13e2bf"),
    (21, 'מט"ח',                  "#d9a364"),
    (22, "מוצרי max",             "#002aa9"),
]

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36"
)


def fetch_categories(timeout: int = 20) -> list:
    """Fetch MAX's category list. Returns [(id, name, color), ...].

    Falls back to the snapshot above if MAX is unreachable or answers with anything
    unexpected — a sync should not fail because a name lookup did.
    """
    try:
        resp = requests.get(
            CATEGORIES_URL,
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
            timeout=timeout,
        )
        resp.raise_for_status()
        result = resp.json().get("result") or []
        categories = [
            (int(c["id"]), c["name"].strip(), (c.get("color") or "").strip())
            for c in result
            if c.get("id") is not None and c.get("name")
        ]
        if not categories:
            raise ValueError("empty category list")
        logger.info("Fetched %d categories from MAX", len(categories))
        return categories
    except Exception as e:
        logger.warning("Could not fetch categories from MAX (%s); using snapshot", e)
        return list(FALLBACK_CATEGORIES)


def emoji_for(cat_id: int) -> str:
    return CATEGORY_EMOJI.get(cat_id, DEFAULT_EMOJI)
