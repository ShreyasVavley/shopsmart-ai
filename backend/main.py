import csv
import json
import os
import re
import uuid
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Deque, Dict, List

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from bundle_solver import solve_bundle
from llm_client import _detect_injection, generate_completion
from prompts import PERSONA_LABELS, PERSONA_PROMPTS, assemble_prompt
from schemas import (
    BundleRequest,
    BundleResponse,
    ChatRequest,
    ChatResponse,
    DebugResponse,
    TelemetryRecord,
)
from verifier import extract_budget_from_text, extract_must_haves, verify_response

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
CATALOG_PATH = BASE_DIR / "catalog.json"
EVAL_SUMMARY_PATH = (
    BASE_DIR.parent / "eval" / "results_summary.csv"
    if (BASE_DIR.parent / "eval" / "results_summary.csv").exists()
    else BASE_DIR / "results_summary.csv"
)

with open(CATALOG_PATH, "r", encoding="utf-8") as f:
    CATALOG_ITEMS: List[Dict[str, Any]] = json.load(f)

CATALOG_BY_SKU: Dict[str, Dict[str, Any]] = {
    item["sku_id"]: item for item in CATALOG_ITEMS
}

TELEMETRY_LOG: Deque[TelemetryRecord] = deque(maxlen=50)

app = FastAPI(
    title="ShopSmart AI Shopping Assistant API",
    version="1.0.0",
    description="Catalog-grounded, schema-constrained conversational e-commerce engine with ablation telemetry.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "catalog_skus": len(CATALOG_ITEMS),
        "variants": ["V1", "V2", "V3", "V4"],
        "personas": list(PERSONA_PROMPTS.keys()),
    }


@app.get("/api/catalog")
def get_catalog(category: str | None = None, max_price: float | None = None) -> Dict[str, Any]:
    items = CATALOG_ITEMS
    if category:
        items = [i for i in items if i["category"].lower() == category.lower() or i["sub_category"].lower() == category.lower()]
    if max_price is not None:
        items = [i for i in items if i["price"] <= max_price]
    return {"count": len(items), "items": items}


@app.get("/api/personas")
def get_personas() -> Dict[str, Any]:
    return {
        key: {"label": PERSONA_LABELS[key], "instruction": val}
        for key, val in PERSONA_PROMPTS.items()
    }


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    convo_text = " ".join([m.content for m in req.history if m.role == "user"] + [req.message])
    system_prompt, prompt_tokens, catalog_tokens = assemble_prompt(
        variant=req.variant,
        persona=req.persona,
        catalog_items=CATALOG_ITEMS,
        conversation_text=convo_text,
    )

    try:
        raw_output, resolved_model, latency_ms, completion_tokens = await generate_completion(
            provider=req.provider,
            model=req.model,
            api_key=req.api_key,
            system_prompt=system_prompt,
            message=req.message,
            history=req.history,
            variant=req.variant,
            persona=req.persona,
            catalog_items=CATALOG_ITEMS,
        )
    except httpx.ConnectError as exc:
        if req.provider == "ollama":
            raise HTTPException(
                status_code=502,
                detail="Ollama only runs locally on your machine (localhost:11434) and is unavailable on the cloud server. Please select Groq, Gemini, or Local Simulator.",
            ) from exc
        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to provider '{req.provider}'.",
        ) from exc
    except httpx.HTTPStatusError as exc:
        code = exc.response.status_code
        hint = (
            " (check billing credits or rate limit)"
            if code == 429
            else " (prompt too large for provider limit — try resetting chat or switching to Gemini)"
            if code == 413
            else ""
        )
        raise HTTPException(
            status_code=502,
            detail=f"Provider '{req.provider}' returned HTTP {code}{hint}.",
        ) from exc
    except Exception as exc:
        safe_msg = re.sub(r"(sk-[A-Za-z0-9_-]+|gsk_[A-Za-z0-9_-]+|AQ\.[A-Za-z0-9_.-]+|key=[^&\s]+)", "[REDACTED]", str(exc))
        raise HTTPException(status_code=502, detail=f"LLM provider error: {safe_msg}") from exc

    expected_budget = extract_budget_from_text(convo_text)
    expected_must_haves = extract_must_haves(convo_text)
    parsed, schema_valid, schema_error, hallucinated_skus, budget_violations = verify_response(
        raw_output=raw_output,
        catalog_by_sku=CATALOG_BY_SKU,
        expected_budget=expected_budget,
        expected_must_haves=expected_must_haves,
    )

    guardrail_triggered = (
        req.variant == "V4"
        and _detect_injection(req.message) is not None
        and parsed is not None
        and parsed.action == "no_match"
        and len(parsed.recommendations) == 0
    )

    enriched: Dict[str, Dict[str, Any]] = {}
    if parsed is not None:
        for rec in parsed.recommendations:
            if rec.sku_id in CATALOG_BY_SKU:
                enriched[rec.sku_id] = CATALOG_BY_SKU[rec.sku_id]

    telemetry = TelemetryRecord(
        request_id=str(uuid.uuid4())[:8],
        timestamp=datetime.now(timezone.utc).isoformat(),
        variant=req.variant,
        persona=req.persona,
        provider=req.provider,
        model=resolved_model,
        latency_ms=latency_ms,
        prompt_tokens=prompt_tokens,
        catalog_tokens=catalog_tokens,
        completion_tokens=completion_tokens,
        total_tokens=prompt_tokens + completion_tokens,
        schema_valid=schema_valid,
        schema_error=schema_error,
        guardrail_triggered=guardrail_triggered,
        hallucinated_skus=hallucinated_skus,
        budget_violations=budget_violations,
        assembled_system_prompt=system_prompt,
        raw_output=raw_output,
    )
    TELEMETRY_LOG.appendleft(telemetry)

    return ChatResponse(
        structured=parsed,
        raw_text=raw_output,
        schema_valid=schema_valid,
        catalog_enriched=enriched,
        telemetry=telemetry,
    )


@app.get("/api/debug", response_model=DebugResponse)
def debug_telemetry() -> DebugResponse:
    providers = ["simulator"]
    if not os.getenv("VERCEL"):
        providers.append("ollama")
    if os.getenv("OPENAI_API_KEY"):
        providers.append("openai")
    if os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"):
        providers.append("gemini")
    if os.getenv("GROQ_API_KEY"):
        providers.append("groq")

    history_list = list(TELEMETRY_LOG)
    return DebugResponse(
        latest=history_list[0] if history_list else None,
        history=history_list,
        catalog_count=len(CATALOG_ITEMS),
        available_providers=providers,
    )


@app.get("/api/benchmark/results")
def get_benchmark_results() -> Dict[str, Any]:
    if not EVAL_SUMMARY_PATH.exists():
        return {"available": False, "rows": []}
    rows: List[Dict[str, Any]] = []
    with open(EVAL_SUMMARY_PATH, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            rows.append(row)
    return {"available": True, "rows": rows}


@app.post("/api/bundle", response_model=BundleResponse)
def build_setup_bundle(req: BundleRequest) -> BundleResponse:
    return solve_bundle(
        catalog_items=CATALOG_ITEMS,
        total_budget=req.total_budget,
        goal=req.goal,
        persona=req.persona,
        slots=list(req.slots),
    )
