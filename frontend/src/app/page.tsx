"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Layers, MessageSquare, ShieldCheck, Swords } from "lucide-react";
import { AblationModal } from "@/components/AblationModal";
import { BundleBuilderModal } from "@/components/BundleBuilderModal";
import { CartDrawer } from "@/components/CartDrawer";
import { ChatWidget } from "@/components/ChatWidget";
import { PromptInspectorDrawer } from "@/components/PromptInspectorDrawer";
import { StoreCatalogGrid } from "@/components/StoreCatalogGrid";
import { StoreNavbar } from "@/components/StoreNavbar";
import {
  BenchmarkSummaryRow,
  CartItem,
  CatalogItem,
  PersonaType,
  ProviderType,
  TelemetryRecord,
  UIMessage,
  VariantType,
} from "@/types/shopsmart";

export default function HomePage() {
  // Storefront state
  const [catalogItems, setCatalogItems] = useState<CatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "rating">(
    "featured"
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  // Assistant widget state
  const [chatOpen, setChatOpen] = useState(false);
  const [persona, setPersona] = useState<PersonaType>("tech_analyst");
  const [variant, setVariant] = useState<VariantType>("V4");
  const [provider, setProvider] = useState<ProviderType>("groq");
  const [availableProviders, setAvailableProviders] = useState<string[]>([
    "groq",
    "gemini",
    "simulator",
  ]);
  const [model, setModel] = useState("");
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Debug & Benchmarks state
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [activeTelemetry, setActiveTelemetry] = useState<TelemetryRecord | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryRecord[]>([]);
  const [benchmarkOpen, setBenchmarkOpen] = useState(false);
  const [bundleOpen, setBundleOpen] = useState(false);
  const [benchmarkRows, setBenchmarkRows] = useState<BenchmarkSummaryRow[]>([]);
  const [benchmarkAvailable, setBenchmarkAvailable] = useState(false);

  useEffect(() => {
    fetch("/api/catalog")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.items) {
          setCatalogItems(data.items);
        }
      })
      .catch(() => {})
      .finally(() => setCatalogLoading(false));

    fetch("/api/debug")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.available_providers?.length) {
          setAvailableProviders(data.available_providers);
        }
      })
      .catch(() => {});
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(catalogItems.map((i) => i.category)))],
    [catalogItems]
  );

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = catalogItems.filter((item) => {
      const catOk = activeCategory === "All" || item.category === activeCategory;
      const searchOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku_id.toLowerCase().includes(q) ||
        item.sub_category.toLowerCase().includes(q) ||
        item.use_cases.some((u) => u.toLowerCase().includes(q));
      return catOk && searchOk;
    });

    if (sortBy === "price_asc") {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "rating") {
      return [...filtered].sort((a, b) => b.rating - a.rating);
    }
    return filtered;
  }, [catalogItems, activeCategory, searchQuery, sortBy]);

  const cartCount = useMemo(
    () => cart.reduce((sum, entry) => sum + entry.quantity, 0),
    [cart]
  );

  const addToCart = (item: CatalogItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.sku_id === item.sku_id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { item, quantity: 1 }];
    });
    setAddedToast(`${item.name} added to cart`);
    setTimeout(() => setAddedToast(null), 2200);
  };

  const addBundleToCart = (bundleItems: CatalogItem[]) => {
    setCart((prev) => {
      const next = [...prev];
      for (const item of bundleItems) {
        const idx = next.findIndex((c) => c.item.sku_id === item.sku_id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        } else {
          next.push({ item, quantity: 1 });
        }
      }
      return next;
    });
    setAddedToast(`Added ${bundleItems.length}-piece setup to cart`);
    setTimeout(() => setAddedToast(null), 2500);
  };

  const updateCartQty = (skuId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.sku_id === skuId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const loadBenchmark = async () => {
    try {
      const res = await fetch("/api/benchmark/results");
      if (res.ok) {
        const data = await res.json();
        setBenchmarkAvailable(Boolean(data.available));
        setBenchmarkRows(data.rows || []);
      }
    } catch {
      setBenchmarkAvailable(false);
    }
    setBenchmarkOpen(true);
  };

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg: UIMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: query,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const apiHistory = messages.map((m) => ({
        role: m.role,
        content:
          m.role === "assistant" && m.response ? m.response.raw_text : m.content,
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          history: apiHistory,
          persona,
          variant,
          provider,
          model: model.trim() || null,
        }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || `API returned ${res.status}`);
      }

      const data = await res.json();
      const assistantMsg: UIMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: data.raw_text,
        variant,
        persona,
        response: data,
      };
      setMessages([...nextHistory, assistantMsg]);
      setActiveTelemetry(data.telemetry);
      setTelemetryHistory((prev) => [data.telemetry, ...prev].slice(0, 20));
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Failed to reach backend service";
      setMessages([
        ...nextHistory,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: errMsg,
          error: errMsg,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleAskAboutProduct = (item: CatalogItem) => {
    setChatOpen(true);
    sendMessage(
      `Is ${item.name} (${item.sku_id}) under ₹${item.price + 2000} a good fit for ${
        item.use_cases[0] || "everyday use"
      }? Compare it with alternatives.`
    );
  };

  return (
    <div className="min-h-screen bg-ivory text-ink">
      <StoreNavbar
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenChat={() => setChatOpen(true)}
        onOpenBundle={() => setBundleOpen(true)}
        onOpenBenchmark={loadBenchmark}
        onOpenDebug={() => setInspectorOpen(true)}
      />

      {/* Editorial Storefront Hero */}
      <section className="border-b border-borderWarm bg-ivoryMuted/50">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-burgundy/30 bg-burgundy/10 px-3 py-1 text-xs font-semibold text-burgundy">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified Pricing &amp; Honest Trade-Offs
            </div>
            <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Hardware &amp; Workspace Gear, Without the Guesswork.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink/75">
              Browse 40 tested laptops, monitors, audio gear, accessories, and ergonomic
              desk essentials. Need help picking under a strict budget? Open the{" "}
              <span className="font-semibold text-burgundy">ShopSmart Assistant</span> in
              the corner to filter specs and compare trade-offs live.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setChatOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-burgundy px-4 py-2.5 text-xs font-semibold text-ivory shadow-md shadow-burgundy/20 transition hover:bg-burgundyDark"
              >
                <MessageSquare className="h-4 w-4" />
                Open Shopping Assistant
              </button>
              <button
                type="button"
                onClick={() => setBundleOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-xs font-semibold text-ivory shadow-sm transition hover:bg-charcoal"
              >
                <Layers className="h-4 w-4 text-burgundyLight" />
                Build Full Setup
              </button>
              <button
                type="button"
                onClick={loadBenchmark}
                className="inline-flex items-center gap-1.5 rounded-xl border border-borderWarm bg-ivoryCard px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-burgundy/50"
              >
                <Swords className="h-3.5 w-3.5 text-burgundy" />
                Live V1 vs V4 Duel
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Store Stats Card */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-borderWarm bg-ivoryCard p-4 shadow-sm sm:min-w-[360px]">
            <div className="rounded-xl bg-ivory p-3">
              <div className="font-mono text-xl font-bold text-burgundy">
                {catalogItems.length || 40}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-ink/70">
                Catalog SKUs
              </div>
            </div>
            <div className="rounded-xl bg-ivory p-3">
              <div className="font-mono text-xl font-bold text-ink">4</div>
              <div className="mt-0.5 text-[11px] font-medium text-ink/70">
                Departments
              </div>
            </div>
            <div className="rounded-xl bg-ivory p-3">
              <div className="font-mono text-xl font-bold text-burgundy">V1–V4</div>
              <div className="mt-0.5 text-[11px] font-medium text-ink/70">
                Prompt Modes
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Storefront Product Grid */}
      <main className="pb-20">
        <StoreCatalogGrid
          items={visibleProducts}
          loading={catalogLoading}
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onAddToCart={addToCart}
          onAskAboutProduct={handleAskAboutProduct}
        />
      </main>

      {/* Store Footer */}
      <footer className="border-t border-borderWarm bg-ink py-6 text-ivory/75">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 text-xs sm:px-6">
          <div>
            <span className="font-serif font-bold text-ivory">ShopSmart</span> · Catalog-backed
            e-commerce storefront &amp; V1–V4 prompt evaluation bench
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <button
              type="button"
              onClick={loadBenchmark}
              className="hover:text-ivory"
            >
              View Benchmarks
            </button>
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="hover:text-ivory"
            >
              Request Debug
            </button>
          </div>
        </div>
      </footer>

      {/* Added to Cart Toast */}
      {addedToast && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-xl border border-burgundy/40 bg-ink px-4 py-2.5 text-xs font-medium text-ivory shadow-xl">
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{addedToast}</span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="ml-2 font-semibold text-burgundyLight underline"
          >
            View Cart
          </button>
        </div>
      )}

      {/* Floating Website Chatbot Widget */}
      <ChatWidget
        open={chatOpen}
        onToggleOpen={setChatOpen}
        persona={persona}
        setPersona={setPersona}
        variant={variant}
        setVariant={setVariant}
        provider={provider}
        setProvider={setProvider}
        availableProviders={availableProviders}
        model={model}
        setModel={setModel}
        messages={messages}
        loading={loading}
        input={input}
        setInput={setInput}
        onSend={sendMessage}
        onResetChat={() => setMessages([])}
        onInspectTelemetry={(rec) => {
          setActiveTelemetry(rec);
          setInspectorOpen(true);
        }}
        onAddToCart={addToCart}
      />

      {/* Cart, Debug & Benchmark Drawers */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={updateCartQty}
        onRemove={(sku) =>
          setCart((prev) => prev.filter((c) => c.item.sku_id !== sku))
        }
        onClear={() => setCart([])}
      />

      <PromptInspectorDrawer
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        telemetry={activeTelemetry}
        history={telemetryHistory}
        onSelectRecord={(rec) => setActiveTelemetry(rec)}
      />

      <AblationModal
        open={benchmarkOpen}
        onClose={() => setBenchmarkOpen(false)}
        rows={benchmarkRows}
        available={benchmarkAvailable}
        provider={provider}
      />

      <BundleBuilderModal
        open={bundleOpen}
        onClose={() => setBundleOpen(false)}
        persona={persona}
        onAddBundleToCart={addBundleToCart}
      />
    </div>
  );
}
