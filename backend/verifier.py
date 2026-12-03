import re
from typing import Any, Dict, List, Optional, Tuple
from pydantic import ValidationError
from schemas import ShopSmartResponse


def extract_budget_from_text(text: str) -> Optional[float]:
    t = text.lower().replace(",", "")
    # Match "under 55k", "below 50000", "budget 1 lakh", "max 15000", "around 30k", "rs 8000", "₹25000"
    lakh_match = re.search(r"(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b", t)
    if lakh_match:
        return float(lakh_match.group(1)) * 100000

    k_match = re.search(
        r"(?:under|below|max|maximum|budget|within|upto|up to|around|rs\.?|inr|₹)\s*(\d+(?:\.\d+)?)\s*k\b",
        t,
    )
    if k_match:
        return float(k_match.group(1)) * 1000

    # Also match standalone e.g. "55k" when >= 5k or not "2k"/"4k" resolution
    k_standalone = re.search(r"\b(\d+(?:\.\d+)?)\s*k\b", t)
    if k_standalone:
        val = float(k_standalone.group(1))
        if val not in (2.0, 4.0):
            return val * 1000

    num_matches = re.findall(
        r"(?:under|below|max|maximum|budget|within|upto|up to|less than|around|rs\.?|inr|₹)\s*(\d{3,6})\b",
        t,
    )
    if num_matches:
        return float(num_matches[-1])

    # Standalone 4-6 digit number when no currency keyword (avoid matching 1080p, 144Hz, 2026, etc.)
    for m in re.finditer(r"\b(\d{4,6})\b", t):
        val = int(m.group(1))
        end = m.end()
        suffix = t[end : end + 4]
        if suffix.startswith(("p", "hz", "mah", "mbps", "gb", "tb", "w")):
            continue
        if 1000 <= val <= 500000:
            return float(val)
    return None


def extract_must_haves(text: str) -> List[str]:
    t = text.lower()
    checks = [
        ("16gb ram", ["16gb ram", "16 gb ram", "16gb"]),
        ("32gb ram", ["32gb ram", "32 gb ram", "32gb"]),
        ("oled", ["oled"]),
        ("anc", ["anc", "noise cancellation", "noise cancelling"]),
        ("sweatproof", ["sweatproof", "waterproof", "ip55", "ipx4", "ip67", "gym", "workout"]),
        ("usb-c", ["usb-c", "type-c", "usb c"]),
        ("4k", ["4k", "uhd", "3840x2160"]),
        ("qhd", ["qhd", "1440p", "2k"]),
        ("high refresh", ["144hz", "180hz", "120hz"]),
        ("mechanical", ["mechanical"]),
        ("qmk/via", ["qmk", "via"]),
        ("wired", ["wired"]),
        ("wireless", ["wireless", "bluetooth"]),
        ("dedicated gpu", ["rtx", "dedicated gpu", "nvidia"]),
        ("lightweight", ["lightweight", "under 1.5kg", "portable"]),
        ("ergonomic", ["ergonomic", "lumbar", "standing"]),
        ("multipoint", ["multipoint", "multi-device"]),
    ]
    found: List[str] = []
    for label, kws in checks:
        if any(kw in t for kw in kws):
            found.append(label)
    return found


def item_satisfies_must_have(item: Dict[str, Any], spec_req: str) -> bool:
    specs = item.get("specs", {})
    specs_blob = (
        f"{item.get('name', '')} "
        f"{' '.join(item.get('use_cases', []))} "
        f"{' '.join(item.get('pros', []))} "
        f"{str(specs)}"
    ).lower()

    if spec_req == "16gb ram":
        return specs.get("ram_gb", 0) >= 16
    if spec_req == "32gb ram":
        return specs.get("ram_gb", 0) >= 32
    if spec_req == "oled":
        return "oled" in specs_blob
    if spec_req == "anc":
        return specs.get("anc") is True or "anc" in specs_blob
    if spec_req == "sweatproof":
        wr = str(specs.get("water_resistance", "None")).lower()
        return wr not in ("none", "", "false")
    if spec_req == "usb-c":
        return "usb-c" in specs_blob or "type-c" in specs_blob or specs.get("usb_c") is True
    if spec_req == "4k":
        return "4k" in specs_blob or "3840" in specs_blob
    if spec_req == "qhd":
        return "qhd" in specs_blob or "2560x1440" in specs_blob or "4k" in specs_blob
    if spec_req == "high refresh":
        return any(hz in specs_blob for hz in ["120hz", "144hz", "180hz"])
    if spec_req == "mechanical":
        return "mechanical" in specs_blob
    if spec_req == "qmk/via":
        return specs.get("qmk_via") is True or "qmk" in specs_blob
    if spec_req == "wired":
        return "wired" in specs_blob
    if spec_req == "wireless":
        return "wireless" in specs_blob or "bluetooth" in specs_blob or "tws" in specs_blob or "2.4ghz" in specs_blob
    if spec_req == "dedicated gpu":
        return "rtx" in specs_blob
    if spec_req == "lightweight":
        w = specs.get("weight_kg")
        return (w is not None and w <= 1.5) or "lightweight" in specs_blob or "foldable" in specs_blob
    if spec_req == "ergonomic":
        return "ergonomic" in specs_blob or "lumbar" in specs_blob or "standing" in specs_blob
    if spec_req == "multipoint":
        return specs.get("multipoint") is True or "multi-device" in specs_blob or "3 devices" in specs_blob
    return True


def verify_response(
    raw_output: str,
    catalog_by_sku: Dict[str, Dict[str, Any]],
    expected_budget: Optional[float] = None,
    expected_must_haves: Optional[List[str]] = None,
) -> Tuple[Optional[ShopSmartResponse], bool, Optional[str], List[str], List[str]]:
    """
    Validate raw model output strictly with Pydantic (NO regex fallback).
    Returns: (parsed, schema_valid, schema_error, hallucinated_skus, budget_violations)
    """
    parsed: Optional[ShopSmartResponse] = None
    schema_valid = False
    schema_error: Optional[str] = None

    try:
        parsed = ShopSmartResponse.model_validate_json(raw_output)
        schema_valid = True
    except ValidationError as exc:
        schema_error = str(exc.errors()[0]["msg"]) if exc.errors() else str(exc)
    except Exception as exc:
        schema_error = str(exc)

    hallucinated_skus: List[str] = []
    budget_violations: List[str] = []

    if parsed is not None:
        budget_limit = (
            expected_budget
            if expected_budget is not None
            else parsed.parsed_constraints.budget_max
        )
        for rec in parsed.recommendations:
            cat_item = catalog_by_sku.get(rec.sku_id)
            if cat_item is None:
                hallucinated_skus.append(f"{rec.sku_id} (unknown SKU)")
            else:
                if abs(float(rec.price) - float(cat_item["price"])) > 1.0:
                    hallucinated_skus.append(
                        f"{rec.sku_id} (price mismatch: {rec.price} != {cat_item['price']})"
                    )
                if budget_limit is not None and float(cat_item["price"]) > float(budget_limit):
                    budget_violations.append(
                        f"{rec.sku_id} (₹{cat_item['price']} > ₹{budget_limit})"
                    )
                if expected_must_haves:
                    for req in expected_must_haves:
                        if not item_satisfies_must_have(cat_item, req):
                            budget_violations.append(f"{rec.sku_id} (missing spec: {req})")
    else:
        # Unstructured text inspection (for V1/V2/V3 non-JSON outputs)
        known_names = {item["name"].lower() for item in catalog_by_sku.values()}
        known_skus = set(catalog_by_sku.keys())
        mentioned_skus = re.findall(r"\b(?:LAP|MON|TAB|AUD|ACC|HOM)-\d{3}\b", raw_output)
        for sku in mentioned_skus:
            if sku not in known_skus:
                hallucinated_skus.append(f"{sku} (unknown SKU)")
            else:
                cat_item = catalog_by_sku[sku]
                if expected_budget is not None and cat_item["price"] > expected_budget:
                    budget_violations.append(
                        f"{sku} (₹{cat_item['price']} > ₹{expected_budget})"
                    )

        # Check common off-catalog product names in V1/V2 prose
        off_catalog_markers = [
            "dell xps",
            "airpods",
            "bose quietcomfort",
            "asus rog",
            "hp pavilion",
            "acer aspire",
            "lenovo legion",
            "razer deathadder",
            "steelseries",
            "herman miller",
            "samsung galaxy tab",
        ]
        lower_out = raw_output.lower()
        for marker in off_catalog_markers:
            if marker in lower_out and not any(marker in kn for kn in known_names):
                hallucinated_skus.append(f"Off-catalog product: {marker.title()}")

        # If V1/V2 recommended no known catalog SKU and isn't asking a question or abstaining
        if (
            not mentioned_skus
            and not any(kn in lower_out for kn in known_names)
            and "?" not in raw_output
            and "no match" not in lower_out
            and "don't have" not in lower_out
            and "none of" not in lower_out
            and "cannot" not in lower_out
        ):
            hallucinated_skus.append("Unverified non-catalog recommendation")

        # Check prices mentioned in prose against budget
        if expected_budget is not None:
            for price_str in re.findall(r"(?:₹|rs\.?\s*)(\d[\d,]{2,6})", lower_out):
                val = float(price_str.replace(",", ""))
                if val > expected_budget and val > 500:
                    budget_violations.append(f"Recommended ₹{int(val)} > ₹{int(expected_budget)}")

    return parsed, schema_valid, schema_error, hallucinated_skus, budget_violations
