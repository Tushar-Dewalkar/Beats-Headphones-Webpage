'use client';

import { useState } from 'react';
import { Check, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { ModalDialog } from './ModalDialog';
import { colorToHex, discountPercent, formatPrice } from './format';

interface ProductModalProps {
  product: Product | null;
  open: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, color: string, quantity: number) => void;
}

export function ProductModal({ product, open, onClose, onAddToCart }: ProductModalProps) {
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);

  if (!product) {
    return (
      <ModalDialog open={false} onClose={onClose} ariaLabel="Product details">
        <div />
      </ModalDialog>
    );
  }

  const activeColor =
    selectedColor && product.colors.includes(selectedColor)
      ? selectedColor
      : product.colors[0] || 'Obsidian Black';

  const off = discountPercent(product.price, product.originalPrice);

  const handleAdd = () => {
    if (product.stock < 1) return;
    onAddToCart(product, activeColor, qty);
    setQty(1);
    onClose();
  };

  return (
    <ModalDialog open={open} onClose={onClose} ariaLabel={`${product.name} details`}>
      <div className="relative p-6 sm:p-8 text-zinc-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid gap-6 sm:grid-cols-[220px_1fr] items-start">
          <div className="relative flex aspect-square items-center justify-center rounded-2xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-white/10 p-6">
            {product.badge ? (
              <span className="absolute left-3 top-3 rounded-full bg-[#ff1f44] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                {product.badge}
              </span>
            ) : null}
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-44 w-44 object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]"
            />
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="rounded-md bg-white/5 px-2 py-0.5 font-medium text-zinc-300">
                  {product.category}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  {product.rating.toFixed(1)}
                </span>
                <span>({product.reviewCount} reviews)</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">{product.name}</h2>
              <p className="text-sm text-zinc-400">{product.tagline}</p>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-bold text-white">{formatPrice(product.price)}</span>
              {product.originalPrice > product.price ? (
                <>
                  <span className="text-sm text-zinc-500 line-through">
                    {formatPrice(product.originalPrice)}
                  </span>
                  <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400">
                    {off}% OFF
                  </span>
                </>
              ) : null}
            </div>

            <p className="text-sm leading-relaxed text-zinc-300">{product.description}</p>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Finish: <span className="text-white">{activeColor}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((color) => {
                  const selected = color === activeColor;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-[#ff1f44] bg-[#ff1f44]/15 text-white'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ backgroundColor: colorToHex(color) }}
                      />
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Key Specifications
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-zinc-300">
                {product.specs.map((spec) => (
                  <li key={spec} className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-white/15 bg-zinc-900">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-2 text-zinc-300 hover:text-white"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="p-2 text-zinc-300 hover:text-white"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <span className="text-xs text-zinc-400">
                  {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                </span>
              </div>

              <button
                type="button"
                disabled={product.stock < 1}
                onClick={handleAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-[#ff1f44] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e11d48] disabled:cursor-not-allowed disabled:opacity-50 transition"
              >
                <ShoppingBag className="h-4 w-4" />
                {product.stock > 0 ? `Add to Bag • ${formatPrice(product.price * qty)}` : 'Sold Out'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
