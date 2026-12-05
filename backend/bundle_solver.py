from typing import Any, Dict, List, Tuple
from schemas import BundleResponse, BundleSlot, PersonaType

SLOT_SUBCATEGORIES: Dict[str, Tuple[str, ...]] = {
    "laptop": ("laptop",),
    "monitor": ("monitor",),
    "audio": ("headphones", "earbuds", "speaker"),
    "keyboard": ("keyboard",),
    "mouse": ("mouse",),
    "ergonomics": ("chair", "desk", "lamp", "monitor_arm", "stand"),
}

GOAL_USE_CASES: Dict[str, Tuple[str, ...]] = {
    "coding": ("coding", "docker", "office", "wfh", "ergonomic", "typing"),
    "gaming": ("gaming", "esports", "streaming"),
    "creative": ("video_editing", "photo_editing", "3d_rendering", "music_production", "design"),
    "student": ("students", "study", "notes", "reading", "commute"),
    "gift": ("gift", "travel", "media", "everyday"),
}


def _bundle_item_score(
    item: Dict[str, Any],
    goal: str,
    persona: PersonaType,
    max_slot_price: float,
) -> float:
    score = float(item.get("rating", 4.0)) * 12.0
    uses = set(item.get("use_cases", []))
    target_uses = set(GOAL_USE_CASES.get(goal, ()))
    overlap = len(uses & target_uses)
    score += overlap * 16.0

    price = float(item["price"])
    rel_price = price / max(1.0, max_slot_price)

    if persona == "budget_hunter":
        score += (1.0 - rel_price) * 26.0
    elif persona == "tech_analyst":
        score += rel_price * 18.0
        specs = item.get("specs", {})
        if specs.get("ram_gb", 0) >= 16:
            score += 10.0
        if specs.get("qmk_via") or "4K" in str(specs.get("resolution", "")) or "RTX" in str(specs.get("gpu", "")):
            score += 8.0
    else:  # gift_advisor
        if "gift" in uses:
            score += 16.0
        score += float(item.get("rating", 4.0)) * 6.0
    return score


def _slot_rationale(item: Dict[str, Any], slot: str, goal: str, persona: PersonaType) -> str:
    pro = item.get("pros", ["Balanced specs"])[0]
    con = item.get("known_limitations", ["Standard entry trade-offs"])[0]
    if persona == "budget_hunter":
        return f"Keeps total {slot} spend tight at ₹{item['price']:,}. {pro} (Trade-off: {con})."
    if persona == "tech_analyst":
        return f"High {goal} spec fit ({item['rating']}/5). {pro} (Note: {con})."
    return f"Reliable {item['rating']}/5 pick for {goal}. {pro} (Note: {con})."


def solve_bundle(
    catalog_items: List[Dict[str, Any]],
    total_budget: float,
    goal: str,
    persona: PersonaType,
    slots: List[str],
) -> BundleResponse:
    if not slots:
        return BundleResponse(
            feasible=False,
            total_budget=total_budget,
            total_cost=0,
            remaining_budget=total_budget,
            min_required_budget=0,
            goal=goal,
            persona=persona,
            slots=[],
            summary="Select at least one setup category to build a bundle.",
        )

    slot_candidates: Dict[str, List[Dict[str, Any]]] = {}
    selected: Dict[str, Dict[str, Any]] = {}
    min_total = 0.0

    for slot in slots:
        subs = SLOT_SUBCATEGORIES.get(slot, (slot,))
        cands = [i for i in catalog_items if i.get("sub_category") in subs and i.get("in_stock", True)]
        if not cands:
            continue
        cands_sorted_price = sorted(cands, key=lambda x: x["price"])
        slot_candidates[slot] = cands_sorted_price
        selected[slot] = cands_sorted_price[0]
        min_total += float(cands_sorted_price[0]["price"])

    if min_total > total_budget:
        shortfall = int(min_total - total_budget)
        return BundleResponse(
            feasible=False,
            total_budget=total_budget,
            total_cost=0,
            remaining_budget=total_budget,
            min_required_budget=min_total,
            goal=goal,
            persona=persona,
            slots=[],
            summary=(
                f"Minimum catalog cost for these {len(selected)} categories is ₹{int(min_total):,} "
                f"(₹{shortfall:,} over your ₹{int(total_budget):,} limit). Raise the budget or uncheck a slot."
            ),
        )

    current_cost = min_total
    slot_scores: Dict[str, Dict[str, float]] = {}
    for slot, cands in slot_candidates.items():
        max_p = max(float(c["price"]) for c in cands)
        slot_scores[slot] = {
            c["sku_id"]: _bundle_item_score(c, goal, persona, max_p) for c in cands
        }

    # Greedy marginal-gain upgrades within remaining budget
    while True:
        remaining = total_budget - current_cost
        best_upgrade: Tuple[float, str, Dict[str, Any], float] | None = None

        for slot, cands in slot_candidates.items():
            cur = selected[slot]
            cur_score = slot_scores[slot][cur["sku_id"]]
            cur_price = float(cur["price"])

            for cand in cands:
                if cand["sku_id"] == cur["sku_id"]:
                    continue
                delta_cost = float(cand["price"]) - cur_price
                if delta_cost > remaining:
                    continue
                delta_score = slot_scores[slot][cand["sku_id"]] - cur_score
                if delta_score <= 0:
                    continue
                efficiency = delta_score / max(100.0, delta_cost) if delta_cost > 0 else delta_score * 10.0
                if best_upgrade is None or efficiency > best_upgrade[0]:
                    best_upgrade = (efficiency, slot, cand, delta_cost)

        if best_upgrade is None:
            break

        _, target_slot, new_item, delta_cost = best_upgrade
        selected[target_slot] = new_item
        current_cost += delta_cost

    remaining_final = round(total_budget - current_cost, 2)
    built_slots: List[BundleSlot] = []
    for slot in slots:
        if slot not in selected:
            continue
        cur = selected[slot]
        max_allowed_for_slot = float(cur["price"]) + remaining_final
        alts = [
            c
            for c in sorted(
                slot_candidates[slot],
                key=lambda x: slot_scores[slot][x["sku_id"]],
                reverse=True,
            )
            if c["sku_id"] != cur["sku_id"] and float(c["price"]) <= max_allowed_for_slot
        ][:4]
        built_slots.append(
            BundleSlot(
                slot=slot,
                selected=cur,
                rationale=_slot_rationale(cur, slot, goal, persona),
                alternatives=alts,
            )
        )

    return BundleResponse(
        feasible=True,
        total_budget=total_budget,
        total_cost=current_cost,
        remaining_budget=remaining_final,
        min_required_budget=min_total,
        goal=goal,
        persona=persona,
        slots=built_slots,
        summary=(
            f"Built a {len(built_slots)}-piece {goal} setup for ₹{int(current_cost):,} "
            f"(₹{int(remaining_final):,} saved under your ₹{int(total_budget):,} cap)."
        ),
    )
