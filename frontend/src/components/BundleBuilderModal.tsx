"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Layers,
  ShoppingCart,
  Sliders,
  X,
} from "lucide-react";
import {
  BundleResponse,
  BundleSlot,
  CatalogItem,
  PersonaType,
} from "@/types/shopsmart";

interface BundleBuilderModalProps {
  open: boolean;
  onClose: () => void;
  persona: PersonaType;
  onAddBundleToCart: (items: CatalogItem[]) => void;
}

const GOALS = [
  { id: "coding", label: "Developer WFH" },
  { id: "gaming", label: "Gaming Rig" },
  { id: "creative", label: "Creator Studio" },
  { id: "student", label: "Student Kit" },
  { id: "gift", label: "Gift Bundle" },
] as const;

const SLOT_OPTIONS = [
  { id: "laptop", label: "Laptop" },
  { id: "monitor", label: "Monitor" },
  { id: "audio", label: "Audio" },
  { id: "keyboard", label: "Keyboard" },
  { id: "mouse", label: "Mouse" },
  { id: "ergonomics", label: "Desk / Chair" },
] as const;

const BAR_COLORS = [
  "bg-burgundy",
  "bg-ink",
  "bg-burgundyLight",
  "bg-charcoal",
  "bg-amber-700",
  "bg-emerald-800",
];

export function BundleBuilderModal({
  open,
  onClose,
  persona: initialPersona,
  onAddBundleToCart,
}: BundleBuilderModalProps) {
  const [totalBudget, setTotalBudget] = useState(85000);
  const [goal, setGoal] = useState<(typeof GOALS)[number]["id"]>("coding");
  const [persona, setPersona] = useState<PersonaType>(initialPersona);
  const [slots, setSlots] = useState<string[]>([
    "laptop",
    "monitor",
    "audio",
    "keyboard",
    "mouse",
  ]);
  const [result, setResult] = useState<BundleResponse | null>(null);
  const [customOverrides, setCustomOverrides] = useState<Record<string, CatalogItem>>({});
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setPersona(initialPersona);
  }, [initialPersona]);

  const solve = async (
    budgetVal = totalBudget,
    goalVal = goal,
    personaVal = persona,
    slotsVal = slots
  ) => {
    if (slotsVal.length === 0) return;
    setLoading(true);
    setAdded(false);
    try {
      const res = await fetch("/api/bundle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          total_budget: budgetVal,
          goal: goalVal,
          persona: personaVal,
          slots: slotsVal,
        }),
      });
      if (res.ok) {
        const data: BundleResponse = await res.json();
        setResult(data);
        setCustomOverrides({});
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      solve();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const toggleSlot = (slotId: string) => {
    const next = slots.includes(slotId)
      ? slots.filter((s) => s !== slotId)
      : [...slots, slotId];
    if (next.length === 0) return;
    setSlots(next);
    solve(totalBudget, goal, persona, next);
  };

  const activeSlots: BundleSlot[] = (result?.slots || []).map((s) => {
    const overridden = customOverrides[s.slot];
    return overridden ? { ...s, selected: overridden } : s;
  });

  const liveTotalCost = activeSlots.reduce(
    (sum, s) => sum + s.selected.price,
    0
  );
  const liveRemaining = totalBudget - liveTotalCost;

  const handleSwap = (slotName: string, skuId: string, original: BundleSlot) => {
    if (skuId === original.selected.sku_id) {
      const next = { ...customOverrides };
      delete next[slotName];
      setCustomOverrides(next);
      return;
    }
    const found = original.alternatives.find((a) => a.sku_id === skuId);
    if (found) {
      setCustomOverrides((prev) => ({ ...prev, [slotName]: found }));
    }
  };

  const handleAddAll = () => {
    if (activeSlots.length === 0) return;
    onAddBundleToCart(activeSlots.map((s) => s.selected));
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-3 backdrop-blur-sm sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-borderWarm bg-ivory shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-burgundy/35 bg-ink px-5 py-4 text-ivory">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-burgundy text-ivory">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-serif text-base font-bold text-ivory">
                    Complete Setup Builder
                  </h2>
                  <p className="text-[11px] text-ivory/65">
                    Multi-category budget optimizer across verified catalog SKUs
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

            {/* Controls Panel */}
            <div className="grid gap-4 border-b border-borderWarm bg-ivoryMuted/60 px-5 py-4 md:grid-cols-12">
              {/* Budget Slider */}
              <div className="md:col-span-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-ink">
                    <Sliders className="h-3.5 w-3.5 text-burgundy" />
                    Total Setup Budget
                  </span>
                  <span className="font-mono text-sm font-bold text-burgundy">
                    ₹{totalBudget.toLocaleString("en-IN")}
                  </span>
                </div>
                <input
                  type="range"
                  min={15000}
                  max={200000}
                  step={2500}
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(Number(e.target.value))}
                  onMouseUp={() => solve()}
                  onTouchEnd={() => solve()}
                  className="mt-2 w-full accent-burgundy"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-ink/55">
                  <span>₹15,000</span>
                  <span>₹1,00,000</span>
                  <span>₹2,00,000</span>
                </div>
              </div>

              {/* Goal & Persona */}
              <div className="space-y-2 md:col-span-7">
                <div className="flex flex-wrap items-center gap-1.5">
                  {GOALS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        setGoal(g.id);
                        solve(totalBudget, g.id, persona, slots);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        goal === g.id
                          ? "bg-burgundy text-ivory"
                          : "border border-borderWarm bg-ivoryCard text-ink/75 hover:border-burgundy/40"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {SLOT_OPTIONS.map((s) => {
                      const active = slots.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSlot(s.id)}
                          className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                            active
                              ? "bg-ink text-ivory"
                              : "border border-borderWarm bg-ivoryCard text-ink/60"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {s.label}
                        </button>
                      );
                    })}
                  </div>

                  <select
                    value={persona}
                    onChange={(e) => {
                      const p = e.target.value as PersonaType;
                      setPersona(p);
                      solve(totalBudget, goal, p, slots);
                    }}
                    className="rounded-lg border border-borderWarm bg-ivoryCard px-2.5 py-1 text-xs font-medium text-ink focus:border-burgundy focus:outline-none"
                  >
                    <option value="tech_analyst">Tech Spec Analyst</option>
                    <option value="budget_hunter">Budget Hunter</option>
                    <option value="gift_advisor">Gift Advisor</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Bundle Output */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {loading ? (
                <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-8 text-center font-mono text-xs text-ink/70">
                  Optimizing setup across catalog constraints...
                </div>
              ) : result && !result.feasible ? (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-xs text-amber-950">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                  <div>
                    <div className="font-serif text-sm font-bold">
                      Budget Too Tight for Selected Slots
                    </div>
                    <p className="mt-1 leading-relaxed">{result.summary}</p>
                    <button
                      type="button"
                      onClick={() => {
                        const bumped = Math.ceil(result.min_required_budget / 2500) * 2500;
                        setTotalBudget(bumped);
                        solve(bumped, goal, persona, slots);
                      }}
                      className="mt-3 rounded-lg bg-burgundy px-3 py-1.5 text-xs font-semibold text-ivory hover:bg-burgundyDark"
                    >
                      Set Budget to ₹
                      {(Math.ceil(result.min_required_budget / 2500) * 2500).toLocaleString(
                        "en-IN"
                      )}
                    </button>
                  </div>
                </div>
              ) : result && activeSlots.length > 0 ? (
                <>
                  {/* Budget Allocation Bar */}
                  <div className="rounded-2xl border border-borderWarm bg-ivoryCard p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-ink">
                        Total Setup: ₹{liveTotalCost.toLocaleString("en-IN")} / ₹
                        {totalBudget.toLocaleString("en-IN")}
                      </span>
                      <span
                        className={`font-mono font-semibold ${
                          liveRemaining >= 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {liveRemaining >= 0
                          ? `₹${liveRemaining.toLocaleString("en-IN")} under budget`
                          : `₹${Math.abs(liveRemaining).toLocaleString("en-IN")} over budget`}
                      </span>
                    </div>

                    <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded-full bg-ivoryMuted">
                      {activeSlots.map((s, idx) => {
                        const pct = Math.max(4, (s.selected.price / totalBudget) * 100);
                        return (
                          <div
                            key={s.slot}
                            style={{ width: `${pct}%` }}
                            title={`${s.slot}: ${s.selected.name} (₹${s.selected.price.toLocaleString("en-IN")})`}
                            className={`${BAR_COLORS[idx % BAR_COLORS.length]} border-r border-ivory/40 transition-all`}
                          />
                        );
                      })}
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {activeSlots.map((s, idx) => (
                        <div key={s.slot} className="flex items-center gap-1.5 text-[11px] text-ink/75">
                          <span
                            className={`h-2.5 w-2.5 rounded-sm ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                          />
                          <span className="capitalize font-medium">{s.slot}:</span>
                          <span className="font-mono">
                            ₹{s.selected.price.toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Per-Slot Cards with Live Swap */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {result.slots.map((orig) => {
                      const current = customOverrides[orig.slot] || orig.selected;
                      return (
                        <div
                          key={orig.slot}
                          className="flex flex-col justify-between rounded-xl border border-borderWarm bg-ivoryCard p-3.5 shadow-sm"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded bg-burgundy/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-burgundyDark">
                                {orig.slot}
                              </span>
                              <span className="font-mono text-sm font-bold text-burgundy">
                                ₹{current.price.toLocaleString("en-IN")}
                              </span>
                            </div>

                            <h3 className="mt-2 font-serif text-sm font-bold text-ink">
                              {current.name}
                            </h3>
                            <p className="font-mono text-[10px] text-ink/55">
                              {current.sku_id} · ★ {current.rating}
                            </p>
                            <p className="mt-1.5 text-[11px] leading-relaxed text-ink/75">
                              {orig.rationale}
                            </p>
                          </div>

                          {orig.alternatives.length > 0 && (
                            <div className="mt-3 border-t border-borderWarm pt-2.5">
                              <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-ink/55">
                                Swap {orig.slot}
                              </label>
                              <select
                                value={current.sku_id}
                                onChange={(e) =>
                                  handleSwap(orig.slot, e.target.value, orig)
                                }
                                className="w-full rounded-lg border border-borderWarm bg-ivory px-2 py-1 text-[11px] font-medium text-ink focus:border-burgundy focus:outline-none"
                              >
                                <option value={orig.selected.sku_id}>
                                  {orig.selected.name} (₹
                                  {orig.selected.price.toLocaleString("en-IN")})
                                </option>
                                {orig.alternatives.map((alt) => (
                                  <option key={alt.sku_id} value={alt.sku_id}>
                                    {alt.name} (₹{alt.price.toLocaleString("en-IN")})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
            </div>

            {/* Footer Action */}
            {result?.feasible && activeSlots.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borderWarm bg-ivoryCard px-5 py-3.5">
                <span className="text-xs text-ink/70">
                  Adds all {activeSlots.length} items directly to your shopping cart
                </span>
                <button
                  type="button"
                  onClick={handleAddAll}
                  disabled={liveRemaining < 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-4 py-2 text-xs font-semibold text-ivory shadow-md transition hover:bg-burgundyDark disabled:opacity-45"
                >
                  {added ? (
                    <>
                      <Check className="h-4 w-4" />
                      Bundle Added to Cart!
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4" />
                      Add Full Setup to Cart (₹{liveTotalCost.toLocaleString("en-IN")})
                    </>
                  )}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
