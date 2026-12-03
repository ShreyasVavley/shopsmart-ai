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
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-borderSubtle bg-surface/95 shadow-2xl backdrop-blur-xl"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-borderSubtle px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300">
                <FileCode2 className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Prompt Inspector Drawer</h2>
                <p className="font-mono text-[11px] text-slate-400">
                  Live /api/debug telemetry &amp; XML grounding trace
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-panel hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!telemetry ? (
              <div className="rounded-2xl border border-dashed border-borderSubtle bg-obsidian/50 p-8 text-center">
                <Activity className="mx-auto mb-2 h-6 w-6 text-slate-500" />
                <p className="text-sm font-medium text-slate-300">No request telemetry yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Send a message in the chat to inspect the assembled System Prompt, catalog token
                  budget, latency, and Pydantic validation status.
                </p>
              </div>
            ) : (
              <>
                {/* History Selector */}
                {history.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      Runs:
                    </span>
                    {history.slice(0, 8).map((rec) => (
                      <button
                        key={rec.request_id}
                        type="button"
                        onClick={() => onSelectRecord(rec)}
                        className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                          rec.request_id === telemetry.request_id
                            ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-200"
                            : "border-borderSubtle bg-obsidian text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {rec.variant} · #{rec.request_id}
                      </button>
                    ))}
                  </div>
                )}

                {/* Telemetry KPI Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl border border-borderSubtle bg-obsidian p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Variant / Persona
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-cyan-300">
                      {telemetry.variant} · {telemetry.persona}
                    </div>
                  </div>

                  <div className="rounded-xl border border-borderSubtle bg-obsidian p-3">
                    <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                      <Clock className="h-3 w-3" />
                      Latency
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-white">
                      {telemetry.latency_ms.toFixed(1)} ms
                    </div>
                  </div>

                  <div className="rounded-xl border border-borderSubtle bg-obsidian p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      Prompt / Catalog
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-white">
                      {telemetry.prompt_tokens} /{" "}
                      <span className="text-indigo-300">{telemetry.catalog_tokens}</span> tok
                    </div>
                  </div>

                  <div className="rounded-xl border border-borderSubtle bg-obsidian p-3">
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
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
                <div className="rounded-xl border border-borderSubtle bg-obsidian p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-300">Grounding &amp; Guardrail Audit</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      {telemetry.provider} ({telemetry.model})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] ${
                        telemetry.hallucinated_skus.length === 0
                          ? "bg-emerald-500/10 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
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
                          ? "bg-emerald-500/10 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      Constraint Drift: {telemetry.budget_violations.length}
                    </span>

                    {telemetry.guardrail_triggered && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-1 font-mono text-[11px] text-indigo-300">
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

                {/* Tab Toggle: System Prompt vs Raw Output */}
                <div className="flex items-center justify-between">
                  <div className="flex rounded-lg border border-borderSubtle bg-obsidian p-0.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab("prompt")}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        activeTab === "prompt"
                          ? "bg-panel text-white"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Assembled System Prompt
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("output")}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                        activeTab === "output"
                          ? "bg-panel text-white"
                          : "text-slate-400 hover:text-slate-200"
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
                    className="flex items-center gap-1 rounded-lg border border-borderSubtle bg-obsidian px-2.5 py-1 text-[11px] text-slate-300 hover:text-white"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-borderSubtle bg-obsidian p-3.5 font-mono text-[11px] leading-relaxed text-slate-300">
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
