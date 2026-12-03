"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { CartItem } from "@/types/shopsmart";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (skuId: string, delta: number) => void;
  onRemove: (skuId: string) => void;
  onClear: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const subtotal = items.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-ink/55 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 330, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-borderWarm bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-burgundy/30 bg-ink px-5 py-4 text-ivory">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 text-burgundyLight" />
                <h2 className="font-serif text-base font-bold">Your Cart</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-ivory/70 hover:bg-charcoal hover:text-ivory"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-borderWarm bg-ivoryCard p-8 text-center">
                  <ShoppingBag className="mx-auto mb-2 h-6 w-6 text-burgundy/60" />
                  <p className="text-sm font-semibold text-ink">Your cart is empty</p>
                  <p className="mt-1 text-xs text-ink/60">
                    Add products from the storefront or straight from the ShopSmart assistant.
                  </p>
                </div>
              ) : (
                items.map(({ item, quantity }) => (
                  <div
                    key={item.sku_id}
                    className="rounded-xl border border-borderWarm bg-ivoryCard p-3.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ivory">
                          {item.sku_id}
                        </span>
                        <h3 className="mt-1 font-serif text-sm font-bold text-ink">
                          {item.name}
                        </h3>
                        <p className="text-[11px] text-ink/60">
                          {item.category} · {item.sub_category}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.sku_id)}
                        className="rounded p-1 text-ink/45 hover:bg-rose-50 hover:text-rose-700"
                        title="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="flex items-center gap-2 rounded-lg border border-borderWarm bg-ivory px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.sku_id, -1)}
                          className="rounded p-0.5 text-ink/70 hover:bg-ivoryMuted"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[1.25rem] text-center font-mono text-xs font-semibold text-ink">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.sku_id, 1)}
                          className="rounded p-0.5 text-ink/70 hover:bg-ivoryMuted"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="font-mono text-sm font-bold text-burgundy">
                        ₹{(item.price * quantity).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-borderWarm bg-ivoryCard p-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-ink/75">Subtotal</span>
                  <span className="font-mono text-lg font-bold text-burgundy">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-[11px] text-ink/55">
                  Demo storefront — real payments and live coupon codes are disabled.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClear}
                    className="rounded-xl border border-borderWarm bg-ivory px-3 py-2 text-xs font-semibold text-ink/75 hover:border-burgundy/40 hover:text-ink"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl bg-burgundy py-2 text-xs font-semibold text-ivory transition hover:bg-burgundyDark"
                  >
                    Continue Browsing
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
