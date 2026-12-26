'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Headphones,
  LogOut,
  Mic,
  Package,
  Search,
  Shield,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import {
  PRODUCT_CATEGORIES,
  type Order,
  type Product,
  type ProductCategory,
  type User,
} from '@/lib/types';
import { AuthModal } from './AuthModal';
import { CartDrawer, type CartEntry } from './CartDrawer';
import { ClientOrdersModal } from './ClientOrdersModal';
import { ProductModal } from './ProductModal';
import { colorToHex, discountPercent, formatPrice } from './format';

interface StorefrontAppProps {
  initialProducts: Product[];
  initialUser: User | null;
}

const CART_STORAGE_KEY = 'beats_store_cart_v1';

interface StoredCartRow {
  productId: string;
  color: string;
  quantity: number;
}

export function StorefrontApp({ initialProducts, initialUser }: StorefrontAppProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [user, setUser] = useState<User | null>(initialUser);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const [cardColorMap, setCardColorMap] = useState<Record<string, string>>({});
  const [cartRows, setCartRows] = useState<StoredCartRow[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);
  const [ordersOpen, setOrdersOpen] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredCartRow[];
        if (Array.isArray(parsed)) {
          setCartRows(parsed.filter((r) => r?.productId && r?.quantity > 0));
        }
      }
    } catch {
      // Ignore corrupt localStorage payload
    } finally {
      setCartHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartRows));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartRows, cartHydrated]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const refreshProducts = async () => {
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch {
      // Ignore transient refresh failure
    }
  };

  const cartEntries: CartEntry[] = useMemo(() => {
    const productById = new Map(products.map((p) => [p.id, p]));
    return cartRows
      .map((row) => {
        const product = productById.get(row.productId);
        if (!product || product.stock < 1) return null;
        return {
          product,
          color: row.color,
          quantity: Math.min(row.quantity, product.stock),
        };
      })
      .filter((entry): entry is CartEntry => Boolean(entry));
  }, [cartRows, products]);

  const cartCount = cartEntries.reduce((sum, item) => sum + item.quantity, 0);

  const addToCart = (product: Product, color: string, quantity = 1) => {
    if (product.stock < 1) {
      showToast(`${product.name} is currently out of stock.`);
      return;
    }
    setCartRows((prev) => {
      const existing = prev.find((r) => r.productId === product.id && r.color === color);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((r) =>
          r.productId === product.id && r.color === color ? { ...r, quantity: nextQty } : r
        );
      }
      return [...prev, { productId: product.id, color, quantity: Math.min(product.stock, quantity) }];
    });
    showToast(`Added ${product.name} (${color}) to your bag`);
  };

  const updateCartQty = (productId: string, color: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    const maxStock = product?.stock ?? 99;
    setCartRows((prev) =>
      prev
        .map((r) => {
          if (r.productId !== productId || r.color !== color) return r;
          const next = r.quantity + delta;
          if (next <= 0) return null;
          return { ...r, quantity: Math.min(maxStock, next) };
        })
        .filter((r): r is StoredCartRow => Boolean(r))
    );
  };

  const removeCartItem = (productId: string, color: string) => {
    setCartRows((prev) => prev.filter((r) => !(r.productId === productId && r.color === color)));
  };

  const clearCart = () => setCartRows([]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    showToast('Signed out');
  };

  const handleOrderCreated = (_order: Order) => {
    void refreshProducts();
    showToast('Order placed successfully!');
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus(null);
    try {
      const res = await fetch('/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewsletterStatus({ ok: false, msg: data?.error || 'Subscription failed.' });
        return;
      }
      setNewsletterEmail('');
      setNewsletterStatus({ ok: true, msg: 'Subscribed! Use code BEATS10 at checkout.' });
    } catch {
      setNewsletterStatus({ ok: false, msg: 'Network error. Try again.' });
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !q ||
        [item.name, item.tagline, item.category, item.description]
          .join(' ')
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [products, selectedCategory, searchQuery, sortBy]);

  const flagshipProduct = products.find((p) => p.featured) ?? products[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100">
      {/* Announcement Strip */}
      <div className="bg-gradient-to-r from-[#b91c1c] via-[#ff1f44] to-[#b91c1c] px-4 py-2 text-center text-[11px] sm:text-xs font-medium text-white">
        Festive Audio Drop: Use <span className="font-bold underline">BEATS10</span> (10% off),{' '}
        <span className="font-bold underline">BOAT15</span> (15% off $99+), or{' '}
        <span className="font-bold underline">VIP20</span> (20% off $249+) • Free Express Shipping
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090b]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <img src="/images/logo.svg" alt="Beats Audio Logo" className="h-8 w-8 object-contain" />
            <div className="leading-tight">
              <span className="font-display text-lg font-bold tracking-tight text-white">
                BEATS<span className="text-[#ff1f44]">×</span>AUDIO
              </span>
              <span className="block text-[10px] uppercase tracking-widest text-zinc-400">
                Signature Sound Lab
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-300">
            <a href="#hero" className="hover:text-white transition">
              Home
            </a>
            <a href="#catalog" className="hover:text-white transition">
              Shop Gear
            </a>
            <a href="#specs" className="hover:text-white transition">
              Specs
            </a>
            <a href="#case" className="hover:text-white transition">
              Craft
            </a>
            {user ? (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="hover:text-white transition"
              >
                My Orders
              </button>
            ) : null}
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          </nav>

          <div className="flex flex-1 max-w-xs items-center gap-2 rounded-full border border-white/10 bg-zinc-900/90 px-3.5 py-1.5">
            <Search className="h-4 w-4 text-zinc-400 shrink-0" />
            <input
              type="search"
              aria-label="Search audio gear"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Airdopes, ANC, Watch..."
              className="w-full bg-transparent text-xs text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrdersOpen(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-white/30"
                >
                  <Package className="h-3.5 w-3.5 text-[#ff1f44]" />
                  {user.name.split(' ')[0]}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="rounded-full border border-white/10 bg-zinc-900 p-2 text-zinc-300 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthReason(undefined);
                  setAuthOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:border-white/30 transition"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#ff1f44]" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Open shopping bag"
              className="relative inline-flex items-center gap-2 rounded-full bg-[#ff1f44] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#e11d48] transition"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              <span
                data-testid="cart-badge"
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black/40 px-1 text-[11px] font-bold"
              >
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section id="hero" className="relative overflow-hidden border-b border-white/10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_25%,rgba(255,31,68,0.18),transparent_50%)]" />
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 py-14 lg:grid-cols-2 lg:py-20">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#ff1f44]/30 bg-[#ff1f44]/10 px-3 py-1 text-xs font-semibold text-[#ff6b81]">
                <Sparkles className="h-3.5 w-3.5" />
                2026 Flagship Lineup • Live Inventory & Checkout
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.05]">
                Sound That <span className="text-[#ff1f44]">Moves</span> Every Beat.
              </h1>

              <p className="max-w-xl text-sm sm:text-base text-zinc-400 leading-relaxed">
                Precision-tuned 40mm dynamic drivers, 50dB Hybrid ANC, and ultra-low latency BEAST mode across wireless headphones, Airdopes TWS, neckbands, party speakers, and AMOLED wearables.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                {flagshipProduct ? (
                  <button
                    type="button"
                    onClick={() =>
                      addToCart(
                        flagshipProduct,
                        flagshipProduct.colors[0] || 'Obsidian Black',
                        1
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-[#ff1f44] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#ff1f44]/25 hover:bg-[#e11d48] transition"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Grab {flagshipProduct.name} • {formatPrice(flagshipProduct.price)}
                  </button>
                ) : null}
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-zinc-100 hover:bg-white/10 transition"
                >
                  Explore Full Catalog
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/10 max-w-md">
                <div>
                  <p className="text-lg font-bold text-white">1 Year</p>
                  <p className="text-[11px] text-zinc-400">Express Warranty</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-white">4.8 ★</p>
                  <p className="text-[11px] text-zinc-400">Verified Listeners</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-white">Free</p>
                  <p className="text-[11px] text-zinc-400">COD & Express Ship</p>
                </div>
              </div>
            </div>

            <div className="relative flex justify-center">
              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-zinc-950 p-3 shadow-2xl">
                <img
                  src="/images/home.jpg"
                  alt="Matte black wireless flagship headphones"
                  className="h-[340px] sm:h-[420px] w-full rounded-2xl object-cover"
                />
                <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between rounded-2xl border border-white/15 bg-black/75 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-xs font-semibold text-white">Studio Pro ANC Wireless</p>
                    <p className="text-[11px] text-zinc-400">50dB Hybrid ANC • 60H Playback</p>
                  </div>
                  <span className="rounded-lg bg-[#ff1f44] px-3 py-1 text-xs font-bold text-white">
                    Save 38%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sponsors / Press Trust */}
        <section className="border-b border-white/10 bg-zinc-950/60">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-around gap-8 px-6 py-7 opacity-80">
            {[1, 2, 3, 4].map((num) => (
              <img
                key={num}
                src={`/images/sponsor${num}.svg`}
                alt={`Audio technology partner ${num}`}
                className="h-7 w-auto object-contain opacity-80 hover:opacity-100 transition"
              />
            ))}
          </div>
        </section>

        {/* Dynamic Product Catalog */}
        <section id="catalog" className="mx-auto max-w-7xl px-4 sm:px-6 py-16 space-y-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#ff1f44]">
                Shop By Category
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
                Plug Into Nirvana
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3 py-2 text-xs text-zinc-300">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff1f44]" />
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="bg-transparent text-xs font-medium text-white focus:outline-none"
                >
                  <option value="featured" className="bg-zinc-900">
                    Sort: Featured Drops
                  </option>
                  <option value="price-asc" className="bg-zinc-900">
                    Price: Low to High
                  </option>
                  <option value="price-desc" className="bg-zinc-900">
                    Price: High to Low
                  </option>
                  <option value="rating" className="bg-zinc-900">
                    Highest Rated
                  </option>
                </select>
              </div>
              <span className="text-xs text-zinc-400">
                Showing {filteredProducts.length} products
              </span>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#ff1f44] text-white shadow-md shadow-[#ff1f44]/25'
                      : 'border border-white/10 bg-zinc-900 text-zinc-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-zinc-900/50 p-12 text-center space-y-3">
              <p className="text-base font-semibold text-white">No matching products found</p>
              <p className="text-xs text-zinc-400">
                Try clearing your search query or switching to &quot;All&quot; categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="rounded-xl bg-[#ff1f44] px-4 py-2 text-xs font-semibold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map((product) => {
                const chosenColor =
                  cardColorMap[product.id] && product.colors.includes(cardColorMap[product.id])
                    ? cardColorMap[product.id]
                    : product.colors[0] || 'Obsidian Black';
                const off = discountPercent(product.price, product.originalPrice);

                return (
                  <article
                    key={product.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121217] hover:border-white/25 transition"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="relative flex h-52 items-center justify-center bg-gradient-to-b from-zinc-900 to-[#121217] p-6 text-left"
                    >
                      {product.badge ? (
                        <span className="absolute left-3 top-3 rounded-full bg-[#ff1f44] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          {product.badge}
                        </span>
                      ) : null}
                      {off > 0 ? (
                        <span className="absolute right-3 top-3 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                          {off}% OFF
                        </span>
                      ) : null}
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-36 w-36 object-contain transition duration-300 group-hover:scale-105 drop-shadow-[0_10px_20px_rgba(0,0,0,0.65)]"
                      />
                    </button>

                    <div className="flex flex-1 flex-col justify-between p-4 space-y-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-400">
                          <span>{product.category}</span>
                          <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                            <Star className="h-3 w-3 fill-amber-400" />
                            {product.rating.toFixed(1)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveProduct(product)}
                          className="block text-left"
                        >
                          <h3 className="font-display text-base font-bold text-white group-hover:text-[#ff6b81] transition">
                            {product.name}
                          </h3>
                        </button>
                        <p className="line-clamp-1 text-xs text-zinc-400">{product.tagline}</p>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-white">
                              {formatPrice(product.price)}
                            </span>
                            {product.originalPrice > product.price ? (
                              <span className="text-xs text-zinc-500 line-through">
                                {formatPrice(product.originalPrice)}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {product.colors.map((c) => (
                              <button
                                key={c}
                                type="button"
                                aria-label={`Select ${c} for ${product.name}`}
                                onClick={() =>
                                  setCardColorMap((prev) => ({ ...prev, [product.id]: c }))
                                }
                                title={c}
                                className={`h-4 w-4 rounded-full border transition ${
                                  chosenColor === c
                                    ? 'border-white scale-110 ring-2 ring-[#ff1f44]/60'
                                    : 'border-white/25 opacity-75 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: colorToHex(c) }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveProduct(product)}
                            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 transition"
                          >
                            Specs
                          </button>
                          <button
                            type="button"
                            disabled={product.stock < 1}
                            onClick={() => addToCart(product, chosenColor, 1)}
                            className="flex-1 rounded-xl bg-[#ff1f44] py-2 text-xs font-semibold text-white hover:bg-[#e11d48] disabled:cursor-not-allowed disabled:opacity-45 transition"
                          >
                            {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Engineering Specs Showcase */}
        <section id="specs" className="border-t border-white/10 bg-zinc-950/70">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 py-16 lg:grid-cols-2">
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#ff1f44]">
                Acoustic Engineering
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Built for Marathon Listening & Crystal-Clear Calls
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1.5">
                  <Cpu className="h-5 w-5 text-[#ff1f44]" />
                  <h3 className="text-sm font-bold text-white">Bluetooth v5.3 + BEAST</h3>
                  <p className="text-xs text-zinc-400">
                    Dual-device multipoint pairing and 40ms ultra-low gaming latency.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1.5">
                  <BatteryCharging className="h-5 w-5 text-[#ff1f44]" />
                  <h3 className="text-sm font-bold text-white">ASAP Charge</h3>
                  <p className="text-xs text-zinc-400">
                    10 minutes of USB-C fast charging delivers up to 10 hours of playback.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1.5">
                  <Mic className="h-5 w-5 text-[#ff1f44]" />
                  <h3 className="text-sm font-bold text-white">ENx Quad-Mic ANC</h3>
                  <p className="text-xs text-zinc-400">
                    AI beamforming cancels traffic wind so every voice note stays studio sharp.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#121217] p-4 space-y-1.5">
                  <Headphones className="h-5 w-5 text-[#ff1f44]" />
                  <h3 className="text-sm font-bold text-white">Acoustic Leatherette</h3>
                  <p className="text-xs text-zinc-400">
                    Memory foam earcups isolate ambient noise without clamp fatigue.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-3xl border border-white/10 bg-zinc-900">
              <img
                src="/images/specs.jpg"
                alt="Precision acoustic headphone engineering"
                className="h-80 sm:h-96 w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Protective Case + Promo Drop */}
        <section id="case" className="border-t border-white/10">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 py-16 lg:grid-cols-2">
            <div className="grid sm:grid-cols-2 items-center gap-6 rounded-3xl border border-white/10 bg-[#121217] p-6">
              <img
                src="/images/case.jpg"
                alt="Custom protective hardshell carrying case"
                className="h-52 w-full rounded-2xl object-cover"
              />
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff1f44]">
                  <Shield className="h-4 w-4" /> Armor Travel Case
                </span>
                <h3 className="font-display text-2xl font-bold text-white">
                  Built to Travel Everywhere
                </h3>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Complimentary ballistic-nylon hardshell case with braided USB-C and AUX cables included inside flagship boxes.
                </p>
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#ff1f44] transition"
                >
                  Browse Included Gear →
                </a>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 items-center gap-6 rounded-3xl border border-[#ff1f44]/30 bg-gradient-to-br from-[#230c12] to-[#121217] p-6">
              <img
                src="/images/discount.jpg"
                alt="Foldable matte headphones promo offer"
                className="h-52 w-full rounded-2xl object-cover"
              />
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <Truck className="h-4 w-4" /> Limited Drop
                </span>
                <h3 className="font-display text-2xl font-bold text-white">
                  Save Up To 20% at Checkout
                </h3>
                <p className="text-xs leading-relaxed text-zinc-300">
                  Apply <span className="font-mono font-bold text-white">VIP20</span> on orders above $249 or{' '}
                  <span className="font-mono font-bold text-white">BEATS10</span> on any item.
                </p>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="rounded-xl bg-[#ff1f44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e11d48] transition"
                >
                  Open Bag & Apply Code
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer + Newsletter */}
      <footer className="border-t border-white/10 bg-zinc-950 px-4 sm:px-6 py-12">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <img src="/images/logo.svg" alt="Beats Audio" className="h-7 w-7" />
              <span className="font-display text-base font-bold text-white">BEATS×AUDIO</span>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Full-stack audio flagship platform powered by Next.js, real-time inventory persistence, client order tracking, and role-based admin controls.
            </p>
          </div>

          <div className="space-y-2 text-xs text-zinc-400">
            <p className="font-semibold text-white uppercase tracking-wider">Categories</p>
            {PRODUCT_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setSelectedCategory(c);
                  document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="block hover:text-white transition"
              >
                {c}
              </button>
            ))}
          </div>

          <div className="space-y-2 text-xs text-zinc-400">
            <p className="font-semibold text-white uppercase tracking-wider">Account & Admin</p>
            <button
              type="button"
              onClick={() => {
                setAuthReason(undefined);
                setAuthOpen(true);
              }}
              className="block hover:text-white transition"
            >
              Customer / Admin Login
            </button>
            <button
              type="button"
              onClick={() => (user ? setOrdersOpen(true) : setAuthOpen(true))}
              className="block hover:text-white transition"
            >
              Track My Orders
            </button>
            <Link href="/admin" className="block text-amber-300 hover:text-amber-200 transition">
              Open Admin Console
            </Link>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-white">
              Audio Insider Club
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                required
                aria-label="Newsletter email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@domain.com"
                className="flex-1 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff1f44] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#ff1f44] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#e11d48] transition"
              >
                Join
              </button>
            </form>
            {newsletterStatus ? (
              <p className={`text-xs ${newsletterStatus.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                {newsletterStatus.msg}
              </p>
            ) : (
              <p className="text-[11px] text-zinc-500">
                Get early access to studio drops and secret promo codes.
              </p>
            )}
          </div>
        </div>
      </footer>

      {/* Toast Notification */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-zinc-900/95 px-4 py-2.5 text-xs font-medium text-white shadow-2xl backdrop-blur-md"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      ) : null}

      {/* Modals & Drawers */}
      <ProductModal
        product={activeProduct}
        open={Boolean(activeProduct)}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addToCart}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartEntries}
        user={user}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
        onRequireAuth={(reason) => {
          setCartOpen(false);
          setAuthReason(reason);
          setAuthOpen(true);
        }}
        onOrderCreated={handleOrderCreated}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        reasonMessage={authReason}
        onAuthenticated={(loggedUser) => {
          setUser(loggedUser);
          showToast(`Welcome back, ${loggedUser.name}`);
        }}
      />

      <ClientOrdersModal
        open={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        user={user}
      />
    </div>
  );
}
