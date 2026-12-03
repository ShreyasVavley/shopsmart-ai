"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCode2,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { TelemetryRecord } from "@/types/shopsmart";

interface PromptInspectorDrawerProps {
  open: boolean;
  onClose: () => void;
  telemetry: TelemetryRecord | null;
  history: TelemetryRecord[];
  onSelectRecord: (rec: TelemetryRecord) => void;
}

export function PromptInspectorDrawer({
  open,
  onClose,
  telemetry,
  history,
  onSelectRecord,
}: PromptInspectorDrawerProps) {
  const [activeTab, setActiveTab] = useState<"prompt" | "output">("prompt");
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 34 }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-burgundy/40 bg-ink text-ivory shadow-2xl"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy text-ivory">
                <FileCode2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-serif text-sm font-bold text-ivory">
                  Prompt Inspector Drawer
                </h2>
                <p className="font-mono text-[11px] text-ivory/60">
                  Live /api/debug telemetry &amp; XML grounding trace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-ivory/60 hover:bg-charcoal hover:text-ivory"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {!telemetry ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-charcoal/70 p-8 text-center">
                <Activity className="mx-auto mb-2 h-6 w-6 text-burgundyLight" />
                <p className="text-sm font-medium text-ivory">No request telemetry yet</p>
                <p className="mt-1 text-xs text-ivory/60">
                  Send a message in the chat to inspect the assembled System Prompt, catalog token
                  budget, latency, and Pydantic validation status.
                </p>
              </div>
            ) : (
              <>
                {/* History Selector */}
                {history.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-ivory/50">
                      Runs:
                    </span>
                    {history.slice(0, 8).map((rec) => (
                      <button
                        key={rec.request_id}
                        type="button"
                        onClick={() => onSelectRecord(rec)}
                        className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                          rec.request_id === telemetry.request_id
                            ? "border-burgundyLight bg-burgundy text-ivory"
                            : "border-white/15 bg-charcoal text-ivory/70 hover:text-ivory"
                        }`}
                      >
                        {rec.variant} · #{rec.request_id}
                      </button>
                    ))}
                  </div>
                )}

                {/* Telemetry KPI Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-white/10 bg-charcoal p-3">
                    <div className="text-[10px] uppercase tracking-wider text-ivory/50">
                      Variant / Persona
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-ivory">
                      {telemetry.variant} · {telemetry.persona}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-charcoal p-3">
                    <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-ivory/50">
                      <Clock className="h-3 w-3" />
                      Latency
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-ivory">
                      {telemetry.latency_ms.toFixed(1)} ms
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-charcoal p-3">
                    <div className="text-[10px] uppercase tracking-wider text-ivory/50">
                      Prompt / Catalog
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-ivory">
                      {telemetry.prompt_tokens} /{" "}
                      <span className="text-rose-300">{telemetry.catalog_tokens}</span> tok
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-charcoal p-3">
                    <div className="text-[10px] uppercase tracking-wider text-ivory/50">
                      Pydantic Schema
                    </div>
                    <div className="mt-1 flex items-center gap-1 font-mono text-xs font-semibold">
                      {telemetry.schema_valid ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400">
                          <XCircle className="h-3.5 w-3.5" /> Invalid
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Safety & Grounding Audit */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-charcoal p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ivory">Grounding &amp; Guardrail Audit</span>
                    <span className="font-mono text-[11px] text-ivory/50">
                      {telemetry.provider} ({telemetry.model})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] ${
                        telemetry.hallucinated_skus.length === 0
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {telemetry.hallucinated_skus.length === 0 ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      Hallucinations: {telemetry.hallucinated_skus.length}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] ${
                        telemetry.budget_violations.length === 0
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      Constraint Drift: {telemetry.budget_violations.length}
                    </span>

                    {telemetry.guardrail_triggered && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-burgundy px-2 py-1 font-mono text-[11px] text-ivory">
                        <ShieldCheck className="h-3.5 w-3.5" /> Injection Blocked
                      </span>
                    )}
                  </div>

                  {telemetry.hallucinated_skus.length > 0 && (
                    <p className="font-mono text-[11px] text-rose-300">
                      Flagged: {telemetry.hallucinated_skus.join(", ")}
                    </p>
                  )}
                  {telemetry.budget_violations.length > 0 && (
                    <p className="font-mono text-[11px] text-amber-300">
                      Violations: {telemetry.budget_violations.join(", ")}
                    </p>
                  )}
                  {telemetry.schema_error && (
                    <p className="font-mono text-[11px] text-rose-300">
                      Schema Error: {telemetry.schema_error}
                    </p>
                  )}
                </div>

                {/* Tab Toggle */}
                <div className="flex items-center justify-between">
                  <div className="flex rounded-lg border border-white/10 bg-charcoal p-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("prompt")}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        activeTab === "prompt"
                          ? "bg-burgundy text-ivory"
                          : "text-ivory/60 hover:text-ivory"
                      }`}
                    >
                      Assembled System Prompt
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("output")}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        activeTab === "output"
                          ? "bg-burgundy text-ivory"
                          : "text-ivory/60 hover:text-ivory"
                      }`}
                    >
                      Raw Model Output
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        activeTab === "prompt"
                          ? telemetry.assembled_system_prompt
                          : telemetry.raw_output
                      )
                    }
                    className="flex items-center gap-1 rounded-lg border border-white/15 bg-charcoal px-2.5 py-1 text-[11px] text-ivory/80 hover:text-ivory"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-[#0b090a] p-3.5 font-mono text-[11px] leading-relaxed text-ivory/85">
                  {activeTab === "prompt"
                    ? telemetry.assembled_system_prompt
                    : telemetry.raw_output}
                </pre>
              </>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
