'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  DollarSign,
  Edit3,
  LogOut,
  Mail,
  Package,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import {
  ORDER_STATUSES,
  PRODUCT_CATEGORIES,
  type AdminStats,
  type NewsletterSubscriber,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type User,
} from '@/lib/types';
import { IMAGE_PRESETS, formatPrice } from './format';

interface AdminOverviewData {
  stats: AdminStats;
  products: Product[];
  orders: Order[];
  subscribers: NewsletterSubscriber[];
}

interface AdminDashboardProps {
  initialUser: User | null;
  initialData: AdminOverviewData | null;
}

const EMPTY_FORM = {
  id: '',
  name: '',
  tagline: '',
  category: 'Headphones' as ProductCategory,
  price: '199',
  originalPrice: '299',
  stock: '25',
  badge: 'New Drop',
  imageUrl: '/images/product1.svg',
  colors: 'Matte Black, Crimson Red',
  specs: '40mm Dynamic Drivers, 40H Playback, Bluetooth 5.3',
  description: '',
  featured: false,
};

export function AdminDashboard({ initialUser, initialData }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(initialUser);
  const [data, setData] = useState<AdminOverviewData | null>(initialData);
  const [activeTab, setActiveTab] = useState<'products' | 'orders' | 'subscribers'>('products');

  const [email, setEmail] = useState('admin@beats-audio.dev');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadOverview = async () => {
    const res = await fetch('/api/admin/overview', { cache: 'no-store' });
    if (!res.ok) return;
    const json = (await res.json()) as AdminOverviewData;
    setData(json);
  };

  useEffect(() => {
    if (user?.role === 'admin' && !data) {
      void loadOverview();
    }
  }, [user?.role, data]);

  const signInAdmin = async (targetEmail: string, targetPassword: string) => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json?.error || 'Login failed.');
        return;
      }
      if (json.user?.role !== 'admin') {
        setAuthError('This account does not have Admin permissions.');
        return;
      }
      setUser(json.user);
      await loadOverview();
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setData(null);
  };

  const handleEditClick = (product: Product) => {
    setForm({
      id: product.id,
      name: product.name,
      tagline: product.tagline,
      category: product.category,
      price: String(product.price),
      originalPrice: String(product.originalPrice),
      stock: String(product.stock),
      badge: product.badge ?? '',
      imageUrl: product.imageUrl,
      colors: product.colors.join(', '),
      specs: product.specs.join(', '),
      description: product.description,
      featured: Boolean(product.featured),
    });
    setShowForm(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setFeedback(null);

    const payload = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      category: form.category,
      price: Number(form.price),
      originalPrice: Number(form.originalPrice),
      stock: Number(form.stock),
      badge: form.badge.trim() || undefined,
      imageUrl: form.imageUrl.trim(),
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      specs: form.specs.split(',').map((s) => s.trim()).filter(Boolean),
      description: form.description.trim(),
      featured: form.featured,
    };

    try {
      const isEditing = Boolean(form.id);
      const url = isEditing ? `/api/products/${form.id}` : '/api/products';
      const method = isEditing ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json?.error || 'Could not save product.');
        return;
      }

      setForm(EMPTY_FORM);
      setShowForm(false);
      setFeedback(isEditing ? `Updated ${json.product.name}` : `Created ${json.product.name}`);
      await loadOverview();
    } catch {
      setFeedback('Failed to communicate with API.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedback(`Deleted ${name}`);
      await loadOverview();
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setFeedback(`Updated ${orderId} → ${status}`);
      await loadOverview();
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#121217] p-7 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Storefront
            </Link>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Portal
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-white">Beats Audio Admin</h1>
            <p className="mt-1 text-xs text-zinc-400">
              Manage live catalog inventory, pricing, customer order fulfillment, and newsletter subscribers.
            </p>
          </div>

          {authError ? (
            <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
              {authError}
            </div>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void signInAdmin(email, password);
            }}
            className="space-y-3"
          >
            <input
              type="email"
              required
              aria-label="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@beats-audio.dev"
              className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-[#ff1f44] focus:outline-none"
            />
            <input
              type="password"
              required
              aria-label="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-[#ff1f44] focus:outline-none"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-[#ff1f44] py-2.5 text-sm font-semibold text-white hover:bg-[#e11d48] disabled:opacity-60 transition"
            >
              {authLoading ? 'Signing in...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <button
            type="button"
            disabled={authLoading}
            onClick={() => void signInAdmin('admin@beats-audio.dev', 'Admin@123')}
            className="w-full rounded-xl border border-amber-500/30 bg-amber-500/10 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 transition"
          >
            One-Click Demo Admin Login (admin@beats-audio.dev)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <header className="border-b border-white/10 bg-[#09090b]/90 backdrop-blur-lg sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Storefront
            </Link>
            <div>
              <h1 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-400" />
                Beats Admin Console
              </h1>
              <p className="text-[11px] text-zinc-400">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8">
        {feedback ? (
          <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-200">
            {feedback}
          </div>
        ) : null}

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <DollarSign className="h-3.5 w-3.5 text-emerald-400" /> Revenue
            </p>
            <p className="text-2xl font-bold text-white">
              {formatPrice(data?.stats.totalRevenue ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Package className="h-3.5 w-3.5 text-[#ff1f44]" /> Total Orders
            </p>
            <p className="text-2xl font-bold text-white">{data?.stats.totalOrders ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <ShoppingBag className="h-3.5 w-3.5 text-sky-400" /> Active Products
            </p>
            <p className="text-2xl font-bold text-white">{data?.stats.totalProducts ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1">
            <p className="text-xs text-zinc-400">Low Stock (≤12)</p>
            <p className="text-2xl font-bold text-amber-400">{data?.stats.lowStockCount ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1">
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Mail className="h-3.5 w-3.5 text-violet-400" /> Subscribers
            </p>
            <p className="text-2xl font-bold text-white">{data?.stats.subscriberCount ?? 0}</p>
          </div>
        </section>

        {/* Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex gap-2">
            {([
              { id: 'products', label: `Catalog (${data?.products.length ?? 0})` },
              { id: 'orders', label: `Orders (${data?.orders.length ?? 0})` },
              { id: 'subscribers', label: `Subscribers (${data?.subscribers.length ?? 0})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? 'bg-[#ff1f44] text-white'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'products' ? (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM);
                setShowForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition"
            >
              <Plus className="h-4 w-4" />
              {showForm ? 'Close Editor' : 'Add Product'}
            </button>
          ) : null}
        </div>

        {/* Product Create / Edit Form */}
        {activeTab === 'products' && showForm ? (
          <form
            onSubmit={handleSaveProduct}
            className="rounded-2xl border border-white/10 bg-[#121217] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">
              {form.id ? `Edit Product` : 'Add New Catalog Product'}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Product Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Airdopes Supreme ANC"
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Tagline</label>
                <input
                  type="text"
                  required
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="50H Playback & Spatial Audio"
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Sale Price (USD)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Original MSRP (USD)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Stock Quantity</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Badge (Optional)</label>
                <input
                  type="text"
                  value={form.badge}
                  onChange={(e) => setForm({ ...form, badge: e.target.value })}
                  placeholder="Bestseller, Hot Drop..."
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Image Asset Preset</label>
                <select
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Colors (comma separated)</label>
                <input
                  type="text"
                  value={form.colors}
                  onChange={(e) => setForm({ ...form, colors: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Specs (comma separated)</label>
                <input
                  type="text"
                  value={form.specs}
                  onChange={(e) => setForm({ ...form, specs: e.target.value })}
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Description</label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Engineered for punchy bass and all-day comfort."
                  className="w-full rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-[#ff1f44] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-[#ff1f44]"
                />
                Feature on storefront hero / top sort
              </label>

              <button
                type="submit"
                disabled={savingProduct}
                className="rounded-xl bg-[#ff1f44] px-5 py-2 text-xs font-semibold text-white hover:bg-[#e11d48] disabled:opacity-60 transition"
              >
                {savingProduct ? 'Saving...' : form.id ? 'Update Product' : 'Create Product'}
              </button>
            </div>
          </form>
        ) : null}

        {/* Products Table */}
        {activeTab === 'products' ? (
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121217]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-zinc-900/70 text-zinc-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price / MRP</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.products ?? []).map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg bg-zinc-950 p-1 object-contain"
                        />
                        <div>
                          <p className="font-semibold text-white">{p.name}</p>
                          <p className="text-[11px] text-zinc-400">{p.tagline}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">{p.category}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-white">{formatPrice(p.price)}</span>{' '}
                      <span className="text-zinc-500 line-through">{formatPrice(p.originalPrice)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          p.stock <= 12
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-emerald-500/15 text-emerald-300'
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditClick(p)}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-lg border border-white/10 p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(p.id, p.name)}
                          aria-label={`Delete ${p.name}`}
                          className="rounded-lg border border-rose-500/20 p-1.5 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Orders Table */}
        {activeTab === 'orders' ? (
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121217]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-zinc-900/70 text-zinc-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.orders ?? []).map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono font-bold text-white">{order.id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-100">{order.customerName}</p>
                      <p className="text-[11px] text-zinc-400">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {order.items.map((i) => `${i.name} (${i.quantity})`).join(', ')}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Order status for ${order.id}`}
                        value={order.status}
                        onChange={(e) =>
                          void handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className="rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white focus:border-[#ff1f44] focus:outline-none"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Subscribers Table */}
        {activeTab === 'subscribers' ? (
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#121217]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-zinc-900/70 text-zinc-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(data?.subscribers ?? []).map((sub) => (
                  <tr key={sub.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-medium text-white">{sub.email}</td>
                    <td className="px-4 py-3 text-zinc-400">
                      {new Date(sub.createdAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </main>
    </div>
  );
}
