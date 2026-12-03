"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, CheckCircle2, X } from "lucide-react";
import { BenchmarkSummaryRow } from "@/types/shopsmart";

interface AblationModalProps {
  open: boolean;
  onClose: () => void;
  rows: BenchmarkSummaryRow[];
  available: boolean;
}

export function AblationModal({ open, onClose, rows, available }: AblationModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl overflow-hidden rounded-2xl border border-borderWarm bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-burgundy/30 bg-ink px-5 py-4 text-ivory">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4 text-burgundyLight" />
                <div>
                  <h2 className="font-serif text-sm font-bold text-ivory">
                    Empirical Ablation Benchmark (V1–V4)
                  </h2>
                  <p className="text-[11px] text-ivory/65">
                    50 categorized test queries exported from eval/benchmark.py
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ivory/70 hover:bg-charcoal hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5">
              {!available || rows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-borderWarm bg-ivoryCard p-6 text-center text-xs text-ink/70">
                  No benchmark CSV found yet. Run{" "}
                  <code className="rounded bg-ink px-1.5 py-0.5 font-mono text-ivory">
                    python eval/benchmark.py --provider simulator
                  </code>{" "}
                  to generate metrics.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-borderWarm bg-ivoryCard shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-ink font-mono text-[11px] uppercase tracking-wider text-ivory/85">
                      <tr>
                        <th className="px-4 py-3">Variant</th>
                        <th className="px-4 py-3">Hallucination ↓</th>
                        <th className="px-4 py-3">Adherence ↑</th>
                        <th className="px-4 py-3">JSON Valid ↑</th>
                        <th className="px-4 py-3">Clarify Prec ↑</th>
                        <th className="px-4 py-3">Avg Latency</th>
                        <th className="px-4 py-3">Prompt Tokens</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-borderWarm font-mono">
                      {rows.map((row) => {
                        const isV4 = row.variant === "V4";
                        return (
                          <tr
                            key={row.variant}
                            className={
                              isV4
                                ? "bg-burgundy/10 font-semibold text-ink"
                                : "text-ink/80"
                            }
                          >
                            <td className="px-4 py-3 font-semibold">
                              <span className="inline-flex items-center gap-1.5">
                                {row.variant}
                                {isV4 && <CheckCircle2 className="h-3.5 w-3.5 text-burgundy" />}
                              </span>
                            </td>
                            <td
                              className={`px-4 py-3 ${
                                parseFloat(row.hallucination_rate_pct) < 2
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }`}
                            >
                              {row.hallucination_rate_pct}%
                            </td>
                            <td
                              className={`px-4 py-3 ${
                                parseFloat(row.hard_constraint_adherence_pct) >= 95
                                  ? "text-emerald-700"
                                  : "text-amber-700"
                              }`}
                            >
                              {row.hard_constraint_adherence_pct}%
                            </td>
                            <td
                              className={`px-4 py-3 ${
                                parseFloat(row.json_schema_validity_pct) === 100
                                  ? "text-emerald-700"
                                  : "text-ink/50"
                              }`}
                            >
                              {row.json_schema_validity_pct}%
                            </td>
                            <td className="px-4 py-3">{row.clarification_precision_pct}%</td>
                            <td className="px-4 py-3">{row.avg_latency_ms} ms</td>
                            <td className="px-4 py-3">{row.avg_prompt_tokens}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="mt-4 grid gap-2 text-[11px] text-ink/75 sm:grid-cols-3">
                <div className="rounded-lg border border-borderWarm bg-ivoryCard p-2.5">
                  <span className="font-semibold text-burgundy">PRD Target Safety:</span>{" "}
                  Hallucination &lt; 2.0% &amp; Adherence &gt; 95.0%
                </div>
                <div className="rounded-lg border border-borderWarm bg-ivoryCard p-2.5">
                  <span className="font-semibold text-burgundy">PRD Structural Target:</span>{" "}
                  100% Deterministic Pydantic Parse
                </div>
                <div className="rounded-lg border border-borderWarm bg-ivoryCard p-2.5">
                  <span className="font-semibold text-burgundy">PRD UX Target:</span>{" "}
                  Clarification &gt; 90% (&le; 2 questions)
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
