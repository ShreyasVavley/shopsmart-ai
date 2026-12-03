"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Database, Search, Star, X } from "lucide-react";
import { CatalogItem } from "@/types/shopsmart";

interface CatalogModalProps {
  open: boolean;
  onClose: () => void;
  items: CatalogItem[];
}

export function CatalogModal({ open, onClose, items }: CatalogModalProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchCat = category === "All" || item.category === category;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku_id.toLowerCase().includes(q) ||
        item.sub_category.toLowerCase().includes(q) ||
        item.use_cases.some((u) => u.toLowerCase().includes(q));
      return matchCat && matchSearch;
    });
  }, [items, category, search]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-borderSubtle bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-borderSubtle px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Database className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">
                  Grounding Catalog ({items.length} Verified SKUs)
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-panel hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-b border-borderSubtle bg-obsidian/50 px-5 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search SKU, name, or use case (e.g. coding, anc, LAP-104)..."
                  className="w-full rounded-xl border border-borderSubtle bg-obsidian py-1.5 pl-8 pr-3 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      category === cat
                        ? "bg-indigo-600 text-white"
                        : "border border-borderSubtle bg-obsidian text-slate-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {filtered.map((item) => (
                  <div
                    key={item.sku_id}
                    className="rounded-xl border border-borderSubtle bg-panel/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-indigo-300">
                        {item.sku_id}
                      </span>
                      <span className="font-mono text-sm font-bold text-white">
                        ₹{item.price.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-white">{item.name}</h3>
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-amber-300">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {item.rating}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {item.category} · {item.sub_category} · Uses: {item.use_cases.join(", ")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        + {item.pros[0]}
                      </span>
                      <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">
                        − {item.known_limitations[0]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
