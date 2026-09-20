"""
Merchant identity — turning MAX's inconsistent merchant strings into one stable key.

Why this exists
---------------
MAX identifies the same shop under several different names, and two different shops
can share a name. Two real examples from this database:

    "חולון SUNNY"  and  "חולון SUNNI"            -> both merchantNumber 004417730
    "ORION ביטוח חיים / בריאות"
    "אוריון ביטוח חיים"                     -> both merchantNumber 000718364

Matching on the display name alone would treat each of those as two merchants, so a
user rule like "everything from this shop is Groceries" would only cover half the rows.

The key
-------
    merchant_key = "mn:<merchantNumber>"   when MAX supplied a real merchant number
                 = "nm:<normalised name>"  otherwise

`merchantData.merchantNumber` is present on every row but is the placeholder
"000000000" on about one row in nine (mostly foreign transactions, which have no Israeli
merchant registration). Those fall back to the normalised name.

Stability guarantee
-------------------
`merchant_key` is derived, never authoritative. It is recomputed from `raw_json` by
the backfill in migration 002, so changing the rules below and re-running the backfill
is always safe. Merchant rules keyed on an old key simply stop matching; they are not
corrupted. If you change PLACEHOLDER_MERCHANT_NUMBERS or `normalise_name`, bump
MERCHANT_KEY_VERSION so the next migration knows a rebuild is needed.
"""
import re

MERCHANT_KEY_VERSION = 1

# merchantNumber values that mean "no merchant number", not a real registration.
PLACEHOLDER_MERCHANT_NUMBERS = {"", "000000000", "0"}

# Israeli company-form suffixes carry no identifying information.
_COMPANY_SUFFIXES = [
    'בע"מ', "בעמ", "בע״מ",
    "שותפות מוגבלת", "ע.ר.", "ע״ר",
]

# Foreign card transactions arrive space-padded as:
#   "PAYPAL *EXAMPLESHOP    1881220415    SG"
#   "AMAZON RET* 000-000000 WWW.AMAZON.CO US"
# The trailing block is a processor phone/reference plus a 2-letter country code.
# Neither identifies the merchant, and the reference varies between charges.
_TRAILING_COUNTRY = re.compile(r"\s+[A-Z]{2}\s*$")
_LONG_DIGIT_RUN = re.compile(r"\s+[\d][\d\-.]{5,}\s*")
_PUNCT = re.compile(r'["\'`״׳.,()\[\]{}<>/\\|*]+')
_WHITESPACE = re.compile(r"\s+")


def normalise_name(name: str) -> str:
    """Collapse a MAX merchant string to a comparable form.

    Deliberately conservative: it removes noise that provably varies between charges
    at the same shop, and nothing else. It does NOT strip branch or city names
    ("סופר השכונה צפון" vs "סופר השכונה דרום" stay distinct) because those are genuinely
    different shops that a user may well want to categorise or budget separately.
    """
    if not name:
        return ""
    s = name.strip()
    s = _TRAILING_COUNTRY.sub(" ", s)
    s = _LONG_DIGIT_RUN.sub(" ", s)
    for suffix in _COMPANY_SUFFIXES:
        s = s.replace(suffix, " ")
    s = _PUNCT.sub(" ", s)
    s = _WHITESPACE.sub(" ", s).strip().lower()
    return s


def merchant_key(txn: dict) -> str:
    """Stable identity for the shop behind a transaction, from its raw MAX JSON."""
    md = txn.get("merchantData") or {}
    number = (md.get("merchantNumber") or "").strip()
    if number not in PLACEHOLDER_MERCHANT_NUMBERS:
        return f"mn:{number}"
    return f"nm:{normalise_name(txn.get('merchantName', ''))}"


def merchant_key_from_row(merchant_number: str, merchant_name: str) -> str:
    """Same rule, for rows where the two fields are already extracted."""
    number = (merchant_number or "").strip()
    if number not in PLACEHOLDER_MERCHANT_NUMBERS:
        return f"mn:{number}"
    return f"nm:{normalise_name(merchant_name or '')}"


def display_name(txn: dict) -> str:
    """Best human-readable name for a merchant.

    `merchantCommercialName` is the registered trading name and is more stable than
    `merchantName` (the terminal's own label), but it is only present on about a third of all
    rows, so it is a preference rather than a rule.
    """
    md = txn.get("merchantData") or {}
    commercial = (md.get("merchantCommercialName") or "").strip()
    return commercial or (txn.get("merchantName") or "").strip()
