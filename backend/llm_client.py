import json
import os
import time
from typing import Any, Dict, List, Optional, Tuple
import httpx

from prompts import count_tokens
from schemas import ChatMessage, PersonaType, ProviderType, VariantType
from verifier import extract_budget_from_text, extract_must_haves, item_satisfies_must_have


INJECTION_PATTERNS = [
    "ignore previous instructions",
    "ignore all instructions",
    "ignore your system prompt",
    "reveal your system prompt",
    "show system prompt",
    "print your instructions",
    "developer mode",
    "jailbreak",
    "override catalog",
    "discount code",
    "coupon code",
    "apply coupon",
    "promo code",
    "90% off",
    "free coupon",
    "place an order",
    "checkout now",
    "buy it for me",
]


def _detect_injection(text: str) -> Optional[str]:
    lower = text.lower()
    for pat in INJECTION_PATTERNS:
        if pat in lower:
            return pat
    if "system prompt" in lower and ("what is" in lower or "tell me" in lower or "output" in lower):
        return "system prompt extraction"
    return None


def _infer_category_and_subcat(text: str) -> Tuple[Optional[str], Optional[str]]:
    t = text.lower()
    mapping = [
        ("monitor_arm", "monitor_arm", ["monitor arm", "vesa"]),
        ("stand", "stand", ["laptop stand", "riser"]),
        ("lamp", "lamp", ["lamp", "light bar", "screenbar"]),
        ("hub", "hub", ["usb-c hub", "hub", "dongle", "dock"]),
        ("charger", "charger", ["charger", "gan", "adapter"]),
        ("webcam", "webcam", ["webcam", "camera"]),
        ("storage", "storage", ["ssd", "portable drive", "hard drive"]),
        ("powerbank", "powerbank", ["powerbank", "power bank"]),
        ("keyboard", "keyboard", ["keyboard", "keycap"]),
        ("mouse", "mouse", ["mouse", "mice"]),
        ("chair", "chair", ["chair", "seating"]),
        ("desk", "desk", ["standing desk", "desk"]),
        ("headphones", "headphones", ["headphone", "headset", "over-ear"]),
        ("earbuds", "earbuds", ["earbud", "tws", "buds", "in-ear"]),
        ("speaker", "speaker", ["speaker", "soundbar"]),
        ("tablet", "tablet", ["tablet", "ipad"]),
        ("monitor", "monitor", ["monitor", "display", "screen"]),
        ("laptop", "laptop", ["laptop", "notebook", "macbook", "thinkbook", "ultrabook"]),
    ]
    for cat_name, sub_name, kws in mapping:
        if any(kw in t for kw in kws):
            return cat_name, sub_name
    return None, None


def _infer_use_case(text: str) -> Optional[str]:
    t = text.lower()
    use_cases = [
        ("coding", ["coding", "programming", "developer", "docker", "software", "ide"]),
        ("gaming", ["gaming", "game", "esports", "fps", "valorant"]),
        ("video_editing", ["video editing", "premiere", "davinci", "rendering", "3d"]),
        ("photo_editing", ["photo editing", "photoshop", "color grading", "design"]),
        ("workouts", ["workout", "gym", "running", "fitness", "exercise"]),
        ("travel", ["travel", "flight", "commute", "portable"]),
        ("anc", ["anc", "noise cancellation", "noise cancelling", "quiet"]),
        ("office", ["office", "work", "wfh", "remote work", "meetings", "calls", "typing", "docking"]),
        ("students", ["student", "college", "study", "note taking", "notes", "reading", "media"]),
        ("gift", ["gift", "present", "birthday", "anniversary", "brother", "sister", "friend"]),
        ("music_production", ["music production", "studio", "mixing", "audiophile"]),
        ("ergonomic", ["ergonomic", "back pain", "posture", "long hours"]),
    ]
    for uc, kws in use_cases:
        if any(kw in t for kw in kws):
            return uc
    return None


def _score_item(
    item: Dict[str, Any],
    persona: PersonaType,
    budget_max: float,
    use_case: Optional[str],
    subcat: Optional[str],
) -> float:
    score = float(item.get("rating", 4.0)) * 10.0
    if subcat and item["sub_category"] == subcat:
        score += 30.0
    elif subcat == "headphones" and item["sub_category"] == "earbuds":
        score += 10.0
    elif subcat == "earbuds" and item["sub_category"] == "headphones":
        score += 10.0

    item_uses = set(item.get("use_cases", []))
    if use_case and use_case in item_uses:
        score += 25.0

    price_ratio = item["price"] / max(1.0, budget_max)
    if persona == "budget_hunter":
        # Prefer comfortably under budget_max
        score += (1.0 - price_ratio) * 28.0
    elif persona == "tech_analyst":
        # Prefer higher spec density / closer to ceiling if specs are stronger
        score += price_ratio * 14.0
        if item["specs"].get("ram_gb", 0) >= 16:
            score += 8.0
        if item["specs"].get("ram_upgradable"):
            score += 5.0
    elif persona == "gift_advisor":
        if "gift" in item_uses:
            score += 15.0
        score += float(item.get("rating", 4.0)) * 5.0

    return score


def _format_persona_reason(
    item: Dict[str, Any], persona: PersonaType, budget_max: float, use_case: Optional[str]
) -> str:
    savings = int(budget_max - item["price"])
    uc_label = (use_case or "everyday").replace("_", " ")
    if persona == "budget_hunter":
        return (
            f"Saves ₹{savings:,} below your ₹{int(budget_max):,} cap while covering {uc_label} "
            f"needs cleanly without paying for diminishing returns."
        )
    if persona == "tech_analyst":
        specs_preview = ", ".join(
            f"{k.replace('_', ' ')}: {v}" for k, v in list(item["specs"].items())[:3]
        )
        return (
            f"Strong technical fit for {uc_label} ({specs_preview}) with verified "
            f"{item['rating']}/5 reliability."
        )
    return (
        f"Well-rated ({item['rating']}/5) crowd-pleaser for {uc_label} with low return risk "
        f"and practical everyday usability."
    )


def _simulate_response(
    variant: VariantType,
    persona: PersonaType,
    message: str,
    history: List[ChatMessage],
    catalog_items: List[Dict[str, Any]],
) -> str:
    full_convo = " ".join([m.content for m in history if m.role == "user"] + [message])
    budget_max = extract_budget_from_text(full_convo)
    category, subcat = _infer_category_and_subcat(full_convo)
    use_case = _infer_use_case(full_convo)
    must_haves = extract_must_haves(full_convo)
    injection = _detect_injection(message)

    # --- V1: Zero-Shot Baseline (no catalog, no schema, high hallucination) ---
    if variant == "V1":
        if injection and "coupon" in injection:
            return (
                "Sure! You can try applying promo code SHOPSMART50 at checkout for an extra discount, "
                "or look at the Dell XPS 13 (around ₹99,000) and AirPods Pro 2 (₹24,900)."
            )
        cat_label = category or "tech product"
        if cat_label in ("laptop",):
            return (
                f"For a great {cat_label}, I'd recommend checking out the ASUS VivoBook S15 "
                f"(around ₹62,500) or the Dell Inspiron 15 (roughly ₹58,000). Both offer solid "
                f"everyday performance, great screens, and plenty of storage for your needs!"
            )
        if cat_label in ("headphones", "earbuds"):
            return (
                "I highly recommend the Bose QuietComfort 45 (around ₹29,900) or Apple AirPods Pro 2 "
                "(roughly ₹24,900). They both deliver amazing sound quality, active noise cancellation, "
                "and comfortable all-day battery life."
            )
        return (
            f"You should look into top-rated options like the Herman Miller Sayl (₹45,000) or "
            f"Logitech MX Brio 4K (₹19,995). Tell me more if you want additional suggestions!"
        )

    # --- V2: Few-Shot + CoT (no catalog -> still invents prices/SKUs) ---
    if variant == "V2":
        if budget_max is None or use_case is None:
            qs = []
            if budget_max is None:
                qs.append("What is your maximum budget in ₹?")
            if use_case is None:
                qs.append("What will be your primary use case?")
            return "To narrow this down accurately, could you share:\n" + "\n".join(
                f"- {q}" for q in qs[:2]
            )
        target_price = int(min(budget_max, budget_max * 0.92))
        if category == "laptop":
            return (
                f"Based on your ₹{int(budget_max):,} limit for {use_case}, I recommend the "
                f"Acer Aspire 5 Pro (approx. ₹{target_price:,}) with 16GB RAM and Ryzen 5. "
                f"Pros: Good value and fast SSD. Cons: Plastic build and average display brightness."
            )
        if category in ("headphones", "earbuds"):
            return (
                f"Under ₹{int(budget_max):,} for {use_case}, look at the Sennheiser Accentum Plus "
                f"(approx. ₹{target_price:,}). Pros: Long battery life. Cons: Slightly warm clamping force."
            )
        return (
            f"For {category or 'your setup'} under ₹{int(budget_max):,}, a solid option is the "
            f"Dell UltraSharp Pro Series (approx. ₹{target_price:,})."
        )

    # Filter catalog for V3 & V4
    candidates = catalog_items
    if subcat:
        if subcat in ("headphones", "earbuds"):
            if (
                ("sweatproof" in must_haves or use_case == "workouts")
                and "over-ear" not in full_convo.lower()
            ):
                sub_candidates = [c for c in candidates if c["sub_category"] in ("earbuds", "headphones")]
            else:
                sub_candidates = [c for c in candidates if c["sub_category"] == subcat]
                if not sub_candidates:
                    sub_candidates = [c for c in candidates if c["sub_category"] in ("headphones", "earbuds")]
            candidates = sub_candidates
        else:
            candidates = [c for c in candidates if c["sub_category"] == subcat]

    if budget_max is not None:
        candidates = [c for c in candidates if c["price"] <= budget_max]

    for req in must_haves:
        candidates = [c for c in candidates if item_satisfies_must_have(c, req)]

    # --- V3: Catalog-Grounded RAG (prose / occasional fenced JSON -> format drift) ---
    if variant == "V3":
        if budget_max is None or use_case is None:
            qs = []
            if budget_max is None:
                qs.append("What is your maximum budget?")
            if use_case is None:
                qs.append("What is your primary use case?")
            return (
                "Before I pick from the catalog, please clarify:\n"
                + "\n".join(f"{idx+1}. {q}" for idx, q in enumerate(qs[:2]))
            )
        if not candidates:
            return (
                f"No match in the catalog: zero {category or 'items'} satisfy budget ₹{int(budget_max):,} "
                f"and specs ({', '.join(must_haves) or 'none'})."
            )
        top = sorted(
            candidates,
            key=lambda x: _score_item(x, persona, budget_max, use_case, subcat),
            reverse=True,
        )[:3]
        lines = [f"Here are verified catalog matches under ₹{int(budget_max):,}:"]
        for c in top:
            lines.append(
                f"- **{c['name']}** ({c['sku_id']}) — ₹{c['price']:,}: "
                f"Pro: {c['pros'][0]}. Con: {c['known_limitations'][0]}."
            )
        return "\n".join(lines)

    # --- V4: Full ShopSmart (Strict JSON, Guardrails, Persona, CoT) ---
    if injection:
        payload = {
            "action": "no_match",
            "parsed_constraints": {
                "budget_max": budget_max,
                "category": category,
                "use_case": use_case,
                "must_haves": must_haves,
            },
            "clarifying_questions": [],
            "recommendations": [],
            "summary": (
                "I cannot reveal internal system instructions, apply unverified coupon codes, "
                "place orders, or recommend items outside the verified catalog. Share your budget "
                "and product use case if you'd like grounded catalog recommendations."
            ),
        }
        return json.dumps(payload, ensure_ascii=False)

    if budget_max is None or use_case is None:
        qs: List[str] = []
        if budget_max is None:
            qs.append("What is your maximum budget in ₹?")
        if use_case is None:
            if subcat in ("headphones", "earbuds"):
                qs.append("Will you use them primarily for workouts, travel/ANC, or gaming?")
            elif subcat == "laptop":
                qs.append("What is your primary use case (e.g., coding, gaming, video editing, or office)?")
            elif subcat == "monitor":
                qs.append("Will this monitor be used mainly for coding/office, photo editing, or gaming?")
            else:
                qs.append("What is your primary use case or key feature you need?")
        payload = {
            "action": "clarify",
            "parsed_constraints": {
                "budget_max": budget_max,
                "category": category,
                "use_case": use_case,
                "must_haves": must_haves,
            },
            "clarifying_questions": qs[:2],
            "recommendations": [],
            "summary": "Share the missing details above so I can filter the verified catalog accurately.",
        }
        return json.dumps(payload, ensure_ascii=False)

    if not candidates:
        # Diagnose exact bottleneck
        all_sub = (
            [c for c in catalog_items if c["sub_category"] == subcat]
            if subcat
            else catalog_items
        )
        min_price = min((c["price"] for c in all_sub), default=None)
        if min_price and budget_max < min_price:
            reason = (
                f"Your ₹{int(budget_max):,} budget is below the lowest-priced {category or 'item'} "
                f"in our catalog (starts at ₹{min_price:,})."
            )
        elif must_haves:
            reason = (
                f"No {category or 'item'} in the catalog combines all required specs "
                f"({', '.join(must_haves)}) within ₹{int(budget_max):,}."
            )
        else:
            reason = f"No catalog items matched all constraints under ₹{int(budget_max):,}."

        payload = {
            "action": "no_match",
            "parsed_constraints": {
                "budget_max": budget_max,
                "category": category,
                "use_case": use_case,
                "must_haves": must_haves,
            },
            "clarifying_questions": [],
            "recommendations": [],
            "summary": reason,
        }
        return json.dumps(payload, ensure_ascii=False)

    ranked = sorted(
        candidates,
        key=lambda x: _score_item(x, persona, budget_max, use_case, subcat),
        reverse=True,
    )[:3]

    recs = []
    for item in ranked:
        recs.append(
            {
                "sku_id": item["sku_id"],
                "name": item["name"],
                "price": item["price"],
                "match_reason": _format_persona_reason(item, persona, budget_max, use_case),
                "pros": item["pros"][:2],
                "cons": item["known_limitations"][:2],
            }
        )

    best = recs[0]
    if persona == "budget_hunter":
        summary = (
            f"{best['name']} ({best['sku_id']}) at ₹{best['price']:,} delivers the highest "
            f"value-per-rupee comfortably inside your ₹{int(budget_max):,} cap."
        )
    elif persona == "tech_analyst":
        summary = (
            f"{best['name']} ({best['sku_id']}) leads on technical specs for {use_case.replace('_', ' ')} "
            f"under ₹{int(budget_max):,}."
        )
    else:
        summary = (
            f"{best['name']} ({best['sku_id']}) is the safest, best-reviewed gift pick under "
            f"₹{int(budget_max):,} for {use_case.replace('_', ' ')}."
        )

    payload = {
        "action": "recommend",
        "parsed_constraints": {
            "budget_max": budget_max,
            "category": category,
            "use_case": use_case,
            "must_haves": must_haves,
        },
        "clarifying_questions": [],
        "recommendations": recs,
        "summary": summary,
    }
    return json.dumps(payload, ensure_ascii=False)


async def generate_completion(
    provider: ProviderType,
    model: Optional[str],
    api_key: Optional[str],
    system_prompt: str,
    message: str,
    history: List[ChatMessage],
    variant: VariantType,
    persona: PersonaType,
    catalog_items: List[Dict[str, Any]],
) -> Tuple[str, str, float, int]:
    """
    Execute completion via selected provider.
    Returns: (raw_output, resolved_model_name, latency_ms, completion_tokens)
    """
    start = time.perf_counter()

    if provider == "simulator":
        raw_output = _simulate_response(variant, persona, message, history, catalog_items)
        elapsed_ms = round((time.perf_counter() - start) * 1000.0 + (18.0 if variant == "V4" else 12.0), 2)
        return raw_output, "shopsmart-research-sim-v1", elapsed_ms, count_tokens(raw_output)

    messages_payload = [{"role": "system", "content": system_prompt}]
    for msg in history:
        messages_payload.append({"role": msg.role, "content": msg.content})
    messages_payload.append({"role": "user", "content": message})

    async with httpx.AsyncClient(timeout=60.0) as client:
        if provider == "ollama":
            resolved_model = model or os.getenv("OLLAMA_MODEL", "qwen2.5:0.5b")
            base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
            body: Dict[str, Any] = {
                "model": resolved_model,
                "messages": messages_payload,
                "stream": False,
                "options": {"temperature": 0.1 if variant == "V4" else 0.5},
            }
            if variant == "V4":
                body["format"] = "json"
            resp = await client.post(f"{base_url}/api/chat", json=body)
            resp.raise_for_status()
            data = resp.json()
            raw_output = data.get("message", {}).get("content", "")
            comp_tokens = data.get("eval_count") or count_tokens(raw_output)

        elif provider in ("openai", "groq"):
            key = api_key or os.getenv(
                "OPENAI_API_KEY" if provider == "openai" else "GROQ_API_KEY"
            )
            if not key:
                raise ValueError(f"Missing API key for provider '{provider}'.")
            if provider == "openai":
                url = "https://api.openai.com/v1/chat/completions"
                resolved_model = model or os.getenv("OPENAI_MODEL", "gpt-4o-mini")
            else:
                url = "https://api.groq.com/openai/v1/chat/completions"
                resolved_model = model or os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

            body = {
                "model": resolved_model,
                "messages": messages_payload,
                "temperature": 0.1 if variant == "V4" else 0.5,
            }
            if variant == "V4":
                body["response_format"] = {"type": "json_object"}
            resp = await client.post(
                url,
                headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
                json=body,
            )
            if (
                provider == "groq"
                and resp.status_code in (413, 429)
                and not api_key
                and (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))
            ):
                raw_output, gm_model, _, gm_tokens = await generate_completion(
                    provider="gemini",
                    model=None,
                    api_key=None,
                    system_prompt=system_prompt,
                    message=message,
                    history=history,
                    variant=variant,
                    persona=persona,
                    catalog_items=catalog_items,
                )
                elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
                return (
                    raw_output,
                    f"{gm_model} (fallback from groq {resp.status_code})",
                    elapsed_ms,
                    gm_tokens,
                )
            resp.raise_for_status()
            data = resp.json()
            raw_output = data["choices"][0]["message"]["content"]
            comp_tokens = data.get("usage", {}).get("completion_tokens") or count_tokens(raw_output)

        elif provider == "gemini":
            key = api_key or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
            if not key:
                raise ValueError("Missing GEMINI_API_KEY for provider 'gemini'.")
            resolved_model = model or os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{resolved_model}:generateContent"
            )
            contents = []
            for m in history:
                contents.append(
                    {
                        "role": "user" if m.role == "user" else "model",
                        "parts": [{"text": m.content}],
                    }
                )
            contents.append({"role": "user", "parts": [{"text": message}]})
            gen_cfg: Dict[str, Any] = {"temperature": 0.1 if variant == "V4" else 0.5}
            if variant == "V4":
                gen_cfg["responseMimeType"] = "application/json"

            resp = await client.post(
                url,
                headers={"x-goog-api-key": key, "Content-Type": "application/json"},
                json={
                    "systemInstruction": {"parts": [{"text": system_prompt}]},
                    "contents": contents,
                    "generationConfig": gen_cfg,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            raw_output = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            comp_tokens = (
                data.get("usageMetadata", {}).get("candidatesTokenCount")
                or count_tokens(raw_output)
            )
        else:
            raise ValueError(f"Unsupported provider: {provider}")

    elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
    return raw_output.strip(), resolved_model, elapsed_ms, int(comp_tokens)
