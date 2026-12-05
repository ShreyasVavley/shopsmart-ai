"use client";

import React from "react";
import {
  BarChart3,
  Layers,
  MessageSquare,
  PanelRightOpen,
  Search,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";

interface StoreNavbarProps {
  categories: string[];
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenChat: () => void;
  onOpenBundle: () => void;
  onOpenBenchmark: () => void;
  onOpenDebug: () => void;
}

export function StoreNavbar({
  categories,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenChat,
  onOpenBundle,
  onOpenBenchmark,
  onOpenDebug,
}: StoreNavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-burgundy/40 bg-ink text-ivory shadow-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Store Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-burgundy text-ivory shadow-md shadow-burgundy/30 ring-1 ring-burgundyLight/40">
            <ShoppingBag className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif text-lg font-bold tracking-tight text-ivory">
                ShopSmart
              </span>
              <span className="hidden rounded border border-burgundyLight/40 bg-burgundy/25 px-1.5 py-0.5 font-mono text-[10px] text-ivory/90 sm:inline">
                TECH &amp; WORKSPACE
              </span>
            </div>
            <p className="hidden text-[11px] text-ivory/60 md:block">
              Laptops · Audio · Accessories · Home Office
            </p>
          </div>
        </div>

        {/* Category Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-burgundy text-ivory"
                    : "text-ivory/70 hover:bg-charcoal hover:text-ivory"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </nav>

        {/* Search + Store Actions */}
        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
          <div className="relative hidden w-56 sm:block">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ivory/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products or SKUs..."
              className="w-full rounded-xl border border-white/15 bg-charcoal py-1.5 pl-8 pr-3 text-xs text-ivory placeholder-ivory/45 focus:border-burgundyLight focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={onOpenBundle}
            title="Build a complete multi-item setup within your budget"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5 text-xs font-medium text-ivory/90 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <Layers className="h-3.5 w-3.5 text-burgundyLight" />
            <span className="hidden lg:inline">Setup Builder</span>
          </button>

          <button
            type="button"
            onClick={onOpenBenchmark}
            title="Live V1 vs V4 Duel & Benchmark Results"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5 text-xs font-medium text-ivory/85 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Arena</span>
          </button>

          <button
            type="button"
            onClick={onOpenDebug}
            title="Open Request Debug Panel"
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-2.5 py-1.5 text-xs font-medium text-ivory/85 transition hover:border-burgundyLight/60 hover:text-ivory"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Debug</span>
          </button>

          <button
            type="button"
            onClick={onOpenChat}
            className="flex items-center gap-1.5 rounded-xl border border-burgundyLight/50 bg-burgundy px-3 py-1.5 text-xs font-semibold text-ivory transition hover:bg-burgundyDark"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Assistant</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center gap-1.5 rounded-xl border border-white/15 bg-charcoal px-3 py-1.5 text-xs font-medium text-ivory transition hover:border-burgundyLight/60"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="font-mono">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
