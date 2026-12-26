'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { Order, PaymentMethod, Product, User } from '@/lib/types';
import { ModalDialog } from './ModalDialog';
import { formatPrice } from './format';

export interface CartEntry {
  product: Product;
  color: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartEntry[];
  user: User | null;
  onUpdateQty: (productId: string, color: string, delta: number) => void;
  onRemoveItem: (productId: string, color: string) => void;
  onClearCart: () => void;
  onRequireAuth: (reason: string) => void;
  onOrderCreated: (order: Order) => void;
  onOpenOrders: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  user,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onRequireAuth,
  onOrderCreated,
  onOpenOrders,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    label: string;
  } | null>(null);
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  const [showCheckout, setShowCheckout] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('9876543210');
  const [line1, setLine1] = useState('221B Residency Road');
  const [city, setCity] = useState('Pune');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('411001');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  useEffect(() => {
    if (user?.name && !fullName) {
      setFullName(user.name);
    }
  }, [user?.name, fullName]);

  useEffect(() => {
    if (!appliedPromo) return;
    let cancelled = false;
    void (async () => {
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: appliedPromo.code, subtotal }),
      });
      if (!res.ok || cancelled) return;
      const data = await res.json();
      if (data.valid) {
        setAppliedPromo({
          code: data.code,
          discount: data.discount,
          label: data.label || data.code,
        });
      } else {
        setAppliedPromo(null);
        setPromoFeedback(data.message || null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [subtotal, appliedPromo?.code]);

  const applyPromoCode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) {
      setAppliedPromo(null);
      setPromoFeedback(null);
      return;
    }
    try {
      const res = await fetch('/api/promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedPromo({
          code: data.code,
          discount: data.discount,
          label: data.label || data.code,
        });
        setPromoFeedback(`Applied ${data.code} (${data.label})!`);
      } else {
        setAppliedPromo(null);
        setPromoFeedback(data.message || 'Promo code is invalid for this cart.');
      }
    } catch {
      setPromoFeedback('Could not validate promo code.');
    }
  };

  const discount = appliedPromo?.discount ?? 0;
  const total = Math.max(0, subtotal - discount);

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    if (!user) {
      onRequireAuth('Sign in with your account or Demo Customer to complete checkout.');
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((entry) => ({
            productId: entry.product.id,
            color: entry.color,
            quantity: entry.quantity,
          })),
          promoCode: appliedPromo?.code,
          paymentMethod,
          address: {
            fullName: fullName.trim() || user.name,
            phone: phone.trim(),
            line1: line1.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: pincode.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data?.error || 'Failed to place order.');
        return;
      }

      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
      onClearCart();
      setAppliedPromo(null);
      setPromoInput('');
      setShowCheckout(false);
    } catch {
      setCheckoutError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setConfirmedOrder(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={handleResetAndClose}
      ariaLabel="Shopping bag drawer"
      variant="drawer"
    >
      <div className="flex h-full flex-col text-zinc-100">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#ff1f44]" />
            <h2 className="text-lg font-bold text-white">Your Audio Bag</h2>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-semibold">
              {items.reduce((acc, i) => acc + i.quantity, 0)}
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close shopping bag"
            className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {confirmedOrder ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
              <h3 className="text-lg font-bold text-white">Order Confirmed!</h3>
              <p className="text-xs text-zinc-300">
                Order <span className="font-mono font-bold text-white">{confirmedOrder.id}</span> for{' '}
                <span className="font-semibold text-white">{formatPrice(confirmedOrder.total)}</span>{' '}
                is confirmed via {confirmedOrder.paymentMethod}.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    onClose();
                    onOpenOrders();
                  }}
                  className="rounded-xl bg-[#ff1f44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e11d48] transition"
                >
                  Track in My Orders
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="mx-auto h-12 w-12 text-zinc-600" />
              <p className="text-sm font-semibold text-zinc-300">Your bag is empty</p>
              <p className="text-xs text-zinc-500">
                Add wireless headphones, earbuds, or speakers to get started.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.color}`}
                    className="flex gap-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-3"
                  >
                    <img
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      className="h-16 w-16 rounded-xl bg-zinc-950 p-1.5 object-contain shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {item.product.name}
                          </h3>
                          <p className="text-xs text-zinc-400">{item.color}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.color)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-zinc-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-white/10 bg-zinc-950">
                          <button
                            type="button"
                            aria-label="Decrease cart quantity"
                            onClick={() => onUpdateQty(item.product.id, item.color, -1)}
                            className="p-1.5 text-zinc-300 hover:text-white"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase cart quantity"
                            onClick={() => onUpdateQty(item.product.id, item.color, 1)}
                            className="p-1.5 text-zinc-300 hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-white">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-white/10 bg-zinc-900/50 p-4 space-y-2.5">
                <label htmlFor="promo-code-input" className="flex items-center gap-1.5 text-xs font-semibold text-zinc-300">
                  <Tag className="h-3.5 w-3.5 text-[#ff1f44]" />
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="BEATS10, BOAT15, VIP20"
                    className="flex-1 rounded-xl border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff1f44] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => applyPromoCode(promoInput)}
                    className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
                  >
                    Apply
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['BEATS10', 'BOAT15', 'VIP20'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        setPromoInput(code);
                        void applyPromoCode(code);
                      }}
                      className="rounded-md border border-white/10 bg-zinc-950 px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:text-white"
                    >
                      {code}
                    </button>
                  ))}
                </div>
                {promoFeedback ? (
                  <p className={`text-xs ${appliedPromo ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {promoFeedback}
                  </p>
                ) : null}
              </div>

              {showCheckout ? (
                <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/60 p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">Shipping & Payment</h3>
                    <button
                      type="button"
                      onClick={() => setShowCheckout(false)}
                      className="text-xs text-zinc-400 hover:text-white"
                    >
                      Back
                    </button>
                  </div>

                  {checkoutError ? (
                    <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                      {checkoutError}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      aria-label="Full name"
                      placeholder="Full Name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      aria-label="Phone number"
                      placeholder="Phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    aria-label="Street address"
                    placeholder="Street Address / Apartment"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      aria-label="City"
                      placeholder="City"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      aria-label="State"
                      placeholder="State"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      aria-label="Pincode"
                      placeholder="Pincode"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      className="rounded-lg border border-white/15 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                    />
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Payment Method
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['UPI', 'Card', 'COD'] as PaymentMethod[]).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                            paymentMethod === method
                              ? 'border-[#ff1f44] bg-[#ff1f44]/20 text-white'
                              : 'border-white/10 bg-zinc-950 text-zinc-400 hover:text-white'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              ) : null}
            </>
          )}
        </div>

        {items.length > 0 && !confirmedOrder ? (
          <div className="border-t border-white/10 bg-zinc-950 px-6 py-4 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-emerald-400">
                  <span>Promo ({appliedPromo?.code})</span>
                  <span>-{formatPrice(discount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-zinc-400">
                <span>Express Shipping</span>
                <span className="text-emerald-400">FREE</span>
              </div>
              <div className="flex justify-between pt-1.5 text-base font-bold text-white border-t border-white/10">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>

            {showCheckout ? (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full rounded-xl bg-[#ff1f44] py-3 text-sm font-semibold text-white hover:bg-[#e11d48] disabled:opacity-60 transition"
              >
                {submitting
                  ? 'Placing Order...'
                  : user
                    ? `Complete Order • ${formatPrice(total)}`
                    : 'Sign in & Place Order'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    onRequireAuth('Sign in with your account or Demo Customer to proceed to checkout.');
                    return;
                  }
                  setShowCheckout(true);
                }}
                className="w-full rounded-xl bg-[#ff1f44] py-3 text-sm font-semibold text-white hover:bg-[#e11d48] transition"
              >
                {user ? 'Proceed to Checkout' : 'Sign in to Checkout'}
              </button>
            )}
          </div>
        ) : null}
      </div>
    </ModalDialog>
  );
}
