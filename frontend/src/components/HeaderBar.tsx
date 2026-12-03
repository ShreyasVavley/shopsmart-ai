"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Cpu,
  Database,
  Gift,
  KeyRound,
  PanelRightOpen,
  RotateCcw,
  Sparkles,
  Tag,
} from "lucide-react";
import { PersonaType, ProviderType, VariantType } from "@/types/shopsmart";

interface HeaderBarProps {
  persona: PersonaType;
  setPersona: (p: PersonaType) => void;
  variant: VariantType;
  setVariant: (v: VariantType) => void;
  provider: ProviderType;
  setProvider: (pr: ProviderType) => void;
  model: string;
  setModel: (m: string) => void;
  apiKey: string;
  setApiKey: (k: string) => void;
  inspectorOpen: boolean;
  setInspectorOpen: (open: boolean) => void;
  onOpenCatalog: () => void;
  onOpenBenchmark: () => void;
  onResetChat: () => void;
}

const PERSONAS: { id: PersonaType; label: string; icon: React.ReactNode }[] = [
  { id: "budget_hunter", label: "Budget Hunter", icon: <Tag className="h-3.5 w-3.5" /> },
  { id: "tech_analyst", label: "Tech Spec Analyst", icon: <Cpu className="h-3.5 w-3.5" /> },
  { id: "gift_advisor", label: "Gift Advisor", icon: <Gift className="h-3.5 w-3.5" /> },
];

const VARIANTS: { id: VariantType; label: string; desc: string }[] = [
  { id: "V1", label: "V1", desc: "Zero-Shot Baseline" },
  { id: "V2", label: "V2", desc: "Few-Shot + CoT" },
  { id: "V3", label: "V3", desc: "Catalog RAG" },
  { id: "V4", label: "V4", desc: "Full ShopSmart" },
];

export function HeaderBar({
  persona,
  setPersona,
  variant,
  setVariant,
  provider,
  setProvider,
  model,
  setModel,
  apiKey,
  setApiKey,
  inspectorOpen,
  setInspectorOpen,
  onOpenCatalog,
  onOpenBenchmark,
  onResetChat,
}: HeaderBarProps) {
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-burgundy/40 bg-ink text-ivory shadow-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy text-ivory shadow-lg shadow-burgundy/30 ring-1 ring-burgundyLight/40">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-base font-bold tracking-tight text-ivory sm:text-lg">
                ShopSmart
              </h1>
              <span className="rounded-full border border-burgundyLight/50 bg-burgundy/25 px-2 py-0.5 font-mono text-[10px] font-medium text-ivory/90">
                CATALOG-GROUNDED AI
              </span>
            </div>
            <p className="hidden text-xs text-ivory/65 sm:block">
              Schema-Constrained Discovery &amp; V1–V4 Prompt Ablation Lab
            </p>
          </div>
        </div>

        {/* Persona Mode Switcher */}
        <div className="flex items-center rounded-xl border border-white/15 bg-charcoal p-1">
          {PERSONAS.map((item) => {
            const active = persona === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setPersona(item.id)}
                className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? "text-ivory" : "text-ivory/60 hover:text-ivory"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activePersonaPill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-burgundy shadow-sm ring-1 ring-burgundyLight/50"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  {item.icon}
                  <span className="hidden md:inline">{item.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Variant Switcher + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Variant Pills */}
          <div
            className="flex items-center rounded-xl border border-white/15 bg-charcoal p-1"
            title="Switch Prompt Ablation Variant (V1 Baseline to V4 Full ShopSmart)"
          >
            {VARIANTS.map((v) => {
              const active = variant === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariant(v.id)}
                  title={`${v.id}: ${v.desc}`}
                  className={`relative rounded-lg px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                    active
                      ? "bg-ivory text-burgundyDark shadow-sm"
                      : "text-ivory/60 hover:text-ivory"
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>

          {/* Provider Dropdown */}
          <div className="relative flex items-center gap-1 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as ProviderType)}
              aria-label="LLM Provider"
              className="bg-transparent font-mono text-xs text-ivory focus:outline-none"
            >
              <option value="simulator" className="bg-ink text-ivory">
                sim: research-v1
              </option>
              <option value="gemini" className="bg-ink text-ivory">
                gemini (API)
              </option>
              <option value="openai" className="bg-ink text-ivory">
                openai (API)
              </option>
              <option value="groq" className="bg-ink text-ivory">
                groq (API)
              </option>
              <option value="ollama" className="bg-ink text-ivory">
                ollama: local
              </option>
            </select>
            {provider !== "simulator" && (
              <button
                type="button"
                onClick={() => setShowKeyConfig((s) => !s)}
                title="Configure Model & API Key"
                className="ml-1 rounded p-0.5 text-ivory/70 hover:bg-burgundy/40 hover:text-ivory"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
            )}

            {showKeyConfig && provider !== "simulator" && (
              <div className="absolute right-0 top-11 z-40 w-72 rounded-xl border border-borderWarm bg-ivoryCard p-3.5 text-ink shadow-2xl">
                <p className="mb-2 text-xs font-semibold text-ink">
                  Provider Settings ({provider})
                </p>
                <label className="mb-1 block text-[11px] font-medium text-ink/70">
                  Model Override
                </label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={
                    provider === "ollama"
                      ? "qwen2.5:0.5b"
                      : provider === "openai"
                      ? "gpt-4o-mini"
                      : provider === "gemini"
                      ? "gemini-3-flash-preview"
                      : "openai/gpt-oss-20b"
                  }
                  className="mb-2.5 w-full rounded-lg border border-borderWarm bg-ivory px-2.5 py-1.5 font-mono text-xs text-ink focus:border-burgundy focus:outline-none"
                />
                {provider !== "ollama" && (
                  <>
                    <label className="mb-1 block text-[11px] font-medium text-ink/70">
                      API Key (optional if set on server)
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-... / AIza..."
                      className="mb-2.5 w-full rounded-lg border border-borderWarm bg-ivory px-2.5 py-1.5 font-mono text-xs text-ink focus:border-burgundy focus:outline-none"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setShowKeyConfig(false)}
                  className="w-full rounded-lg bg-burgundy py-1.5 text-xs font-medium text-ivory hover:bg-burgundyDark"
                >
                  Done
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCatalog}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5 text-xs font-medium text-ivory/85 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <Database className="h-3.5 w-3.5 text-ivory/75" />
            <span className="hidden lg:inline">Catalog</span>
          </button>

          <button
            type="button"
            onClick={onOpenBenchmark}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5 text-xs font-medium text-ivory/85 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <BarChart3 className="h-3.5 w-3.5 text-ivory/75" />
            <span className="hidden lg:inline">Ablation</span>
          </button>

          <button
            type="button"
            onClick={onResetChat}
            title="Clear conversation"
            className="flex items-center justify-center rounded-xl border border-white/15 bg-charcoal p-1.5 text-ivory/75 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              inspectorOpen
                ? "border-burgundyLight bg-burgundy text-ivory"
                : "border-white/15 bg-charcoal text-ivory/85 hover:border-burgundyLight/60 hover:text-ivory"
            }`}
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
            <span>Prompt Inspector</span>
          </button>
        </div>
      </div>
    </header>
  );
}
