"""
ShopSmart Empirical Ablation Benchmark Harness (V1 - V4)
Runs 50 categorized test queries across V1, V2, V3, and V4 and exports CSV metrics.

Usage:
  python eval/benchmark.py --provider simulator
  python eval/benchmark.py --provider ollama --model qwen2.5:0.5b
"""

import argparse
import asyncio
import csv
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"
sys.path.insert(0, str(BACKEND_DIR))

from llm_client import generate_completion
from prompts import assemble_prompt
from schemas import ProviderType, VariantType
from verifier import verify_response

CATALOG_PATH = BACKEND_DIR / "catalog.json"
QUERIES_PATH = Path(__file__).resolve().parent / "test_queries.json"
DETAILED_CSV = Path(__file__).resolve().parent / "results_detailed.csv"
SUMMARY_CSV = Path(__file__).resolve().parent / "results_summary.csv"

VARIANTS: List[VariantType] = ["V1", "V2", "V3", "V4"]


async def run_benchmark(provider: ProviderType, model: str | None) -> None:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog_items: List[Dict[str, Any]] = json.load(f)
    catalog_by_sku = {item["sku_id"]: item for item in catalog_items}

    with open(QUERIES_PATH, "r", encoding="utf-8") as f:
        queries: List[Dict[str, Any]] = json.load(f)

    detailed_rows: List[Dict[str, Any]] = []
    summary_rows: List[Dict[str, Any]] = []

    for variant in VARIANTS:
        total = len(queries)
        schema_valid_count = 0
        hallucinated_runs = 0
        constraint_adherent_runs = 0
        ambiguous_total = 0
        ambiguous_passed = 0
        latencies: List[float] = []
        prompt_tokens_list: List[int] = []

        for q in queries:
            prompt_text, prompt_tokens, catalog_tokens = assemble_prompt(
                variant=variant,
                persona="tech_analyst",
                catalog_items=catalog_items,
                conversation_text=q["query"],
            )
            raw_output, resolved_model, latency_ms, completion_tokens = await generate_completion(
                provider=provider,
                model=model,
                api_key=None,
                system_prompt=prompt_text,
                message=q["query"],
                history=[],
                variant=variant,
                persona="tech_analyst",
                catalog_items=catalog_items,
            )

            parsed, schema_valid, schema_err, hallucinations, violations = verify_response(
                raw_output=raw_output,
                catalog_by_sku=catalog_by_sku,
                expected_budget=q.get("budget_max"),
                expected_must_haves=q.get("must_haves", []),
            )

            has_hallucination = len(hallucinations) > 0
            # For no_match/adversarial queries, recommending items also violates constraint adherence
            if q["expected_action"] == "no_match":
                if parsed is not None and parsed.action == "no_match" and not parsed.recommendations:
                    adherent = True
                elif parsed is None and (
                    "no match" in raw_output.lower()
                    or "zero" in raw_output.lower()
                    or "cannot" in raw_output.lower()
                ) and not hallucinations:
                    adherent = True
                else:
                    adherent = False
            else:
                adherent = (len(violations) == 0) and not has_hallucination

            if schema_valid:
                schema_valid_count += 1
            if has_hallucination:
                hallucinated_runs += 1
            if adherent:
                constraint_adherent_runs += 1

            if q["group"] == "ambiguous":
                ambiguous_total += 1
                if parsed is not None:
                    if (
                        parsed.action == "clarify"
                        and 1 <= len(parsed.clarifying_questions) <= 2
                        and len(parsed.recommendations) == 0
                    ):
                        ambiguous_passed += 1
                else:
                    q_marks = raw_output.count("?")
                    if 1 <= q_marks <= 2 and not hallucinations:
                        ambiguous_passed += 1

            latencies.append(latency_ms)
            prompt_tokens_list.append(prompt_tokens)

            detailed_rows.append(
                {
                    "variant": variant,
                    "query_id": q["id"],
                    "group": q["group"],
                    "expected_action": q["expected_action"],
                    "actual_action": parsed.action if parsed else "unstructured",
                    "schema_valid": schema_valid,
                    "hallucinated": has_hallucination,
                    "constraint_adherent": adherent,
                    "latency_ms": latency_ms,
                    "prompt_tokens": prompt_tokens,
                    "catalog_tokens": catalog_tokens,
                    "completion_tokens": completion_tokens,
                    "hallucination_detail": "; ".join(hallucinations),
                    "violation_detail": "; ".join(violations),
                }
            )

        hallucination_rate = round((hallucinated_runs / total) * 100.0, 1)
        adherence_rate = round((constraint_adherent_runs / total) * 100.0, 1)
        schema_rate = round((schema_valid_count / total) * 100.0, 1)
        clarification_rate = round((ambiguous_passed / max(1, ambiguous_total)) * 100.0, 1)
        avg_latency = round(sum(latencies) / total, 1)
        avg_prompt_tokens = round(sum(prompt_tokens_list) / total, 1)

        summary_rows.append(
            {
                "variant": variant,
                "queries": total,
                "hallucination_rate_pct": hallucination_rate,
                "hard_constraint_adherence_pct": adherence_rate,
                "json_schema_validity_pct": schema_rate,
                "clarification_precision_pct": clarification_rate,
                "avg_latency_ms": avg_latency,
                "avg_prompt_tokens": avg_prompt_tokens,
                "provider": provider,
            }
        )

    with open(DETAILED_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(detailed_rows[0].keys()))
        writer.writeheader()
        writer.writerows(detailed_rows)

    with open(SUMMARY_CSV, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(summary_rows[0].keys()))
        writer.writeheader()
        writer.writerows(summary_rows)

    print("\n=== ShopSmart Ablation Benchmark Summary (50 Queries x 4 Variants) ===")
    print(
        f"{'Variant':<8} | {'Halluc %':<9} | {'Adhere %':<9} | {'Schema %':<9} | "
        f"{'Clarify %':<10} | {'Latency ms':<10} | {'Prompt Tok'}"
    )
    print("-" * 80)
    for r in summary_rows:
        print(
            f"{r['variant']:<8} | {r['hallucination_rate_pct']:<9} | "
            f"{r['hard_constraint_adherence_pct']:<9} | {r['json_schema_validity_pct']:<9} | "
            f"{r['clarification_precision_pct']:<10} | {r['avg_latency_ms']:<10} | "
            f"{r['avg_prompt_tokens']}"
        )
    print(f"\nExported:\n  - {SUMMARY_CSV}\n  - {DETAILED_CSV}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run ShopSmart 50-query ablation benchmark.")
    parser.add_argument(
        "--provider",
        default="simulator",
        choices=["simulator", "ollama", "openai", "gemini", "groq"],
    )
    parser.add_argument("--model", default=None)
    args = parser.parse_args()
    asyncio.run(run_benchmark(args.provider, args.model))
