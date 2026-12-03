"use client";

import React from "react";
import {
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { CatalogItem } from "@/types/shopsmart";

interface StoreCatalogGridProps {
  items: CatalogItem[];
  loading: boolean;
  categories: string[];
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: "featured" | "price_asc" | "price_desc" | "rating";
  onSortChange: (s: "featured" | "price_asc" | "price_desc" | "rating") => void;
  onAddToCart: (item: CatalogItem) => void;
  onAskAboutProduct: (item: CatalogItem) => void;
}

export function StoreCatalogGrid({
  items,
  loading,
  categories,
  activeCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onAddToCart,
  onAskAboutProduct,
}: StoreCatalogGridProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Filter & Sort Toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-borderWarm bg-ivoryCard p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-ink text-ivory"
                    : "border border-borderWarm bg-ivory text-ink/75 hover:border-burgundy/40 hover:text-ink"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:hidden">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ink/45" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-xl border border-borderWarm bg-ivory py-1.5 pl-8 pr-3 text-xs text-ink focus:border-burgundy focus:outline-none"
            />
          </div>

          <span className="font-mono text-xs text-ink/60">
            {items.length} products
          </span>

          <select
            value={sortBy}
            onChange={(e) =>
              onSortChange(
                e.target.value as "featured" | "price_asc" | "price_desc" | "rating"
              )
            }
            aria-label="Sort products"
            className="rounded-xl border border-borderWarm bg-ivory px-3 py-1.5 text-xs font-medium text-ink focus:border-burgundy focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Rating: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-2xl border border-borderWarm bg-ivoryCard p-4"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-borderWarm bg-ivoryCard p-12 text-center">
          <p className="font-serif text-base font-bold text-ink">
            No matching products found
          </p>
          <p className="mt-1 text-xs text-ink/65">
            Try clearing the search filter or ask the ShopSmart Assistant in the bottom-right
            corner.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const topSpecs = Object.entries(item.specs).slice(0, 3);
            return (
              <div
                key={item.sku_id}
                className="flex flex-col justify-between rounded-2xl border border-borderWarm bg-ivoryCard p-4 shadow-sm transition hover:border-burgundy/50 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-ivory">
                      {item.sku_id}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink">
                      <Star className="h-3.5 w-3.5 fill-burgundy text-burgundy" />
                      {item.rating}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-base font-bold leading-snug text-ink">
                      {item.name}
                    </h3>
                  </div>

                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-ink/55">
                      {item.category} · {item.sub_category}
                    </span>
                    <span className="font-mono text-base font-bold text-burgundy">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                  </div>

                  {/* Top Specs */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {topSpecs.map(([k, v]) => (
                      <span
                        key={k}
                        className="max-w-full truncate rounded-md border border-borderWarm bg-ivory px-2 py-0.5 font-mono text-[10px] text-ink/80"
                      >
                        {k.replace(/_/g, " ")}: {Array.isArray(v) ? v.join(", ") : String(v)}
                      </span>
                    ))}
                  </div>

                  {/* Honest Pro & Con */}
                  <div className="mt-3 space-y-1.5">
                    {item.pros[0] && (
                      <div className="flex items-start gap-1.5 text-[11px] text-emerald-900">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span className="line-clamp-2">{item.pros[0]}</span>
                      </div>
                    )}
                    {item.known_limitations[0] && (
                      <div className="flex items-start gap-1.5 text-[11px] text-amber-900">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                        <span className="line-clamp-2">{item.known_limitations[0]}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 flex gap-2 border-t border-borderWarm pt-3">
                  <button
                    type="button"
                    onClick={() => onAddToCart(item)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-ivory transition hover:bg-burgundy"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskAboutProduct(item)}
                    title="Ask ShopSmart Assistant about this product"
                    className="flex items-center justify-center gap-1 rounded-xl border border-burgundy/35 bg-ivory px-2.5 py-2 text-xs font-semibold text-burgundy transition hover:bg-burgundy hover:text-ivory"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Ask
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
