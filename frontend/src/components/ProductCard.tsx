"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Star,
} from "lucide-react";
import { CatalogItem, RecommendationItem } from "@/types/shopsmart";

interface ProductCardProps {
  item: RecommendationItem;
  catalogData?: CatalogItem;
  budgetMax?: number | null;
  index: number;
}

export function ProductCard({ item, catalogData, budgetMax, index }: ProductCardProps) {
  const [showSpecs, setShowSpecs] = useState(false);
  const priceMismatch =
    catalogData !== undefined && Math.abs(catalogData.price - item.price) > 1;
  const budgetDiff =
    budgetMax !== null && budgetMax !== undefined ? budgetMax - item.price : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
      className="group flex flex-col justify-between rounded-2xl border border-borderSubtle bg-panel/90 p-4 shadow-lg transition hover:border-indigo-500/40"
    >
      <div>
        {/* Top Metadata Row */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-300">
              {item.sku_id}
            </span>
            {catalogData ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Verified SKU
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-300">
                Unverified SKU
              </span>
            )}
            {catalogData?.rating && (
              <span className="inline-flex items-center gap-0.5 text-xs text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {catalogData.rating}
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="font-mono text-base font-bold text-white">
              ₹{item.price.toLocaleString("en-IN")}
            </div>
            {budgetDiff !== null && (
              <div
                className={`font-mono text-[10px] ${
                  budgetDiff >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {budgetDiff >= 0
                  ? `₹${budgetDiff.toLocaleString("en-IN")} under cap`
                  : `₹${Math.abs(budgetDiff).toLocaleString("en-IN")} OVER CAP`}
              </div>
            )}
            {priceMismatch && catalogData && (
              <div className="font-mono text-[10px] text-rose-400">
                Catalog: ₹{catalogData.price.toLocaleString("en-IN")}
              </div>
            )}
          </div>
        </div>

        {/* Product Title & Match Reason */}
        <h3 className="text-sm font-semibold text-white">{item.name}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.match_reason}</p>

        {/* Green Pros */}
        {item.pros.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {item.pros.map((pro, idx) => (
              <div
                key={idx}
                className="flex items-start gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{pro}</span>
              </div>
            ))}
          </div>
        )}

        {/* Amber Cons */}
        {item.cons.length > 0 && (
          <div className="mt-2 space-y-1.5">
            {item.cons.map((con, idx) => (
              <div
                key={idx}
                className="flex items-start gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>{con}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Verified Catalog Specs Toggle */}
      {catalogData?.specs && (
        <div className="mt-3 border-t border-borderSubtle pt-2.5">
          <button
            type="button"
            onClick={() => setShowSpecs((s) => !s)}
            className="flex w-full items-center justify-between text-[11px] font-medium text-slate-400 hover:text-slate-200"
          >
            <span>Verified Catalog Specs</span>
            {showSpecs ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
          {showSpecs && (
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {Object.entries(catalogData.specs).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-md border border-borderSubtle bg-obsidian/70 px-2 py-1"
                >
                  <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                    {k.replace(/_/g, " ")}
                  </div>
                  <div className="truncate font-mono text-[11px] text-slate-200">
                    {Array.isArray(v) ? v.join(", ") : String(v)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
