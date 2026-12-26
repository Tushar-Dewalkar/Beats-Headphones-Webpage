'use client';

import { useEffect, useState } from 'react';
import { Package, RefreshCw, X } from 'lucide-react';
import type { Order, User } from '@/lib/types';
import { ModalDialog } from './ModalDialog';
import { formatPrice } from './format';

interface ClientOrdersModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
}

const STATUS_STYLE: Record<Order['status'], string> = {
  Confirmed: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  Packed: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Shipped: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function ClientOrdersModal({ open, onClose, user }: ClientOrdersModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not load your orders.');
        return;
      }
      setOrders(data.orders ?? []);
    } catch {
      setError('Failed to fetch order history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && user) {
      void fetchOrders();
    }
  }, [open, user?.id]);

  return (
    <ModalDialog open={open} onClose={onClose} ariaLabel="My orders">
      <div className="relative p-6 sm:p-7 text-zinc-100 max-h-[85dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Package className="h-5 w-5 text-[#ff1f44]" />
              My Orders
            </h2>
            <p className="text-xs text-zinc-400">
              {user ? `Signed in as ${user.name} (${user.email})` : 'Sign in to view your orders.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchOrders}
              disabled={loading || !user}
              aria-label="Refresh orders"
              className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close orders dialog"
              className="rounded-full p-2 text-zinc-400 hover:bg-white/10 hover:text-white transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            {error}
          </div>
        ) : loading ? (
          <p className="py-10 text-center text-sm text-zinc-400">Loading order history...</p>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-8 text-center">
            <p className="text-sm font-medium text-zinc-300">No orders placed yet.</p>
            <p className="mt-1 text-xs text-zinc-500">
              Add products to your bag and complete checkout to track them live here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article
                key={order.id}
                className="rounded-2xl border border-white/10 bg-zinc-900/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-white">{order.id}</span>
                    <p className="text-[11px] text-zinc-400">
                      {new Date(order.createdAt).toLocaleString('en-IN')} • {order.paymentMethod}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_STYLE[order.status]
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <div className="divide-y divide-white/5 border-y border-white/5 py-2 space-y-2">
                  {order.items.map((item) => (
                    <div
                      key={`${order.id}-${item.productId}-${item.color}`}
                      className="flex items-center justify-between gap-3 pt-2 first:pt-0 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-9 w-9 rounded-lg bg-zinc-950 p-1 object-contain"
                        />
                        <div>
                          <p className="font-medium text-zinc-100">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {item.color} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="font-semibold text-zinc-200">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-400">
                    Ship to: {order.address.city}, {order.address.state} ({order.address.pincode})
                  </span>
                  <div className="text-right">
                    {order.discount > 0 ? (
                      <span className="mr-2 text-emerald-400">
                        Saved {formatPrice(order.discount)} ({order.promoCode})
                      </span>
                    ) : null}
                    <span className="text-sm font-bold text-white">
                      Total: {formatPrice(order.total)}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
