import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Pool } from 'pg';
import { hashPassword } from './auth.ts';
import type {
  AdminStats,
  CartItemInput,
  NewsletterSubscriber,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ShippingAddress,
  StoredUser,
  User,
} from './types';

interface LocalDbState {
  users: StoredUser[];
  products: Product[];
  orders: Order[];
  subscribers: NewsletterSubscriber[];
}

const PROMO_RULES: Record<string, { pct: number; minSubtotal: number; label: string }> = {
  BEATS10: { pct: 10, minSubtotal: 0, label: '10% Instant Discount' },
  BOAT15: { pct: 15, minSubtotal: 99, label: '15% Audio Fest Offer' },
  VIP20: { pct: 20, minSubtotal: 249, label: '20% Flagship Savings' },
};

export function evaluatePromo(
  rawCode: string | undefined,
  subtotal: number,
): { valid: boolean; code?: string; discount: number; label?: string; message?: string } {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return { valid: true, discount: 0 };
  const rule = PROMO_RULES[code];
  if (!rule) {
    return { valid: false, discount: 0, message: 'Invalid promo code. Try BEATS10, BOAT15, or VIP20.' };
  }
  if (subtotal < rule.minSubtotal) {
    return {
      valid: false,
      discount: 0,
      message: `${code} requires a minimum cart subtotal of $${rule.minSubtotal}.`,
    };
  }
  const discount = Math.round(((subtotal * rule.pct) / 100) * 100) / 100;
  return { valid: true, code, discount, label: rule.label };
}

function buildSeedProducts(now: number): Product[] {
  return [
    {
      id: 'prod-beats3-matte',
      slug: 'beats-3-matte-black',
      name: 'Beats 3 Wireless On-Ear',
      tagline: 'Signature spatial bass · 40h battery life',
      category: 'Headphones',
      price: 249,
      originalPrice: 349,
      badge: 'Bestseller',
      rating: 4.9,
      reviewCount: 428,
      stock: 24,
      colors: ['Matte Black', 'Crimson Red', 'Twilight Gray'],
      specs: ['Bluetooth 5.3', '40h Playback', 'Fast Fuel 10m = 4h', 'USB-C'],
      description:
        'Flagship wireless on-ear headphones engineered with plush memory-foam ear cushions, anodized metal hinges, and crystal-clear dual-beamforming mics.',
      imageUrl: '/images/home.jpg',
      featured: true,
      createdAt: now - 86_400_000 * 10,
      updatedAt: now,
    },
    {
      id: 'prod-studio-pro-red',
      slug: 'beats-studio-crimson',
      name: 'Beats Studio Crimson ANC',
      tagline: 'Adaptive Active Noise Cancellation · 45dB',
      category: 'Headphones',
      price: 299,
      originalPrice: 449,
      badge: 'Hot Deal',
      rating: 4.8,
      reviewCount: 312,
      stock: 16,
      colors: ['Red Black', 'Matte Black'],
      specs: ['45dB Hybrid ANC', 'Transparency Mode', 'Spatial Audio', '42h Battery'],
      description:
        'Foldable studio-grade wireless headphones featuring adaptive ANC, personalized spatial soundstage, and metallic crimson accents.',
      imageUrl: '/images/discount.jpg',
      featured: true,
      createdAt: now - 86_400_000 * 9,
      updatedAt: now,
    },
    {
      id: 'prod-airdopes-x1',
      slug: 'beats-airdopes-x1-anc',
      name: 'Beats Airdopes X1 Pro',
      tagline: 'Quad-mic ENx call clarity · 50h total playback',
      category: 'Earbuds',
      price: 79,
      originalPrice: 149,
      badge: 'New Launch',
      rating: 4.7,
      reviewCount: 540,
      stock: 45,
      colors: ['Obsidian Crimson', 'Midnight Blue', 'Pearl Gray'],
      specs: ['32dB ANC', '11mm Drivers', '50h Case Battery', 'IPX5 Sweatproof'],
      description:
        'Pocket-sized true wireless earbuds built for daily commutes, workouts, and crystal-clear voice calls with low-latency 45ms gaming mode.',
      imageUrl: '/images/earbuds.svg',
      featured: true,
      createdAt: now - 86_400_000 * 8,
      updatedAt: now,
    },
    {
      id: 'prod-rockerz-neck',
      slug: 'beats-rockerz-255-pro',
      name: 'Beats FlexBand 255 Max',
      tagline: 'Magnetic auto-pause earbuds · 60h endurance',
      category: 'Neckbands',
      price: 49,
      originalPrice: 99,
      badge: 'Top Value',
      rating: 4.6,
      reviewCount: 689,
      stock: 52,
      colors: ['Crimson Black', 'Cobalt Blue'],
      specs: ['60h Battery', 'Magnetic Buds', 'Dual Pairing', 'IPX5 Rated'],
      description:
        'Featherweight ergonomic neckband with instant magnetic power control, punchy 10mm dynamic bass drivers, and all-week battery endurance.',
      imageUrl: '/images/neckband.svg',
      featured: false,
      createdAt: now - 86_400_000 * 7,
      updatedAt: now,
    },
    {
      id: 'prod-stone-boom',
      slug: 'beats-stone-360-speaker',
      name: 'Beats Stone 360 Boom',
      tagline: '30W Stereo Punch · IPX7 Waterproof Party Speaker',
      category: 'Speakers',
      price: 119,
      originalPrice: 199,
      badge: 'Party Pick',
      rating: 4.8,
      reviewCount: 215,
      stock: 19,
      colors: ['Charcoal Red', 'Slate Black'],
      specs: ['30W RMS Stereo', 'IPX7 Waterproof', 'TWS Pairable', '16h Playtime'],
      description:
        'Rugged portable Bluetooth speaker with dual passive bass radiators, RGB beat sync ring, and 16-hour battery for indoor and outdoor sessions.',
      imageUrl: '/images/speaker.svg',
      featured: true,
      createdAt: now - 86_400_000 * 6,
      updatedAt: now,
    },
    {
      id: 'prod-wave-watch',
      slug: 'beats-wave-amoled-watch',
      name: 'Beats Wave Apex AMOLED',
      tagline: '1.96" Always-On AMOLED · BT Calling & SpO2',
      category: 'Smartwatches',
      price: 89,
      originalPrice: 179,
      badge: '50% OFF',
      rating: 4.7,
      reviewCount: 194,
      stock: 30,
      colors: ['Graphite Crimson', 'Silver Frost'],
      specs: ['1.96" AMOLED', 'Single-Chip BT Call', '100+ Sports Modes', '7-Day Battery'],
      description:
        'Precision metallic smartwatch with ultra-bright AMOLED display, Bluetooth calling, continuous heart-rate tracking, and music playback control.',
      imageUrl: '/images/watch.svg',
      featured: true,
      createdAt: now - 86_400_000 * 5,
      updatedAt: now,
    },
    {
      id: 'prod-night-black',
      slug: 'beats-3-night-black',
      name: 'Beats 3 Night Edition',
      tagline: 'Stealth matte finish · Studio acoustic seal',
      category: 'Headphones',
      price: 239,
      originalPrice: 329,
      rating: 4.7,
      reviewCount: 160,
      stock: 14,
      colors: ['Night Black', 'Matte Black'],
      specs: ['Bluetooth 5.2', '40h Battery', 'Foldable Frame', 'Voice Assistant'],
      description:
        'Tonal stealth edition featuring ultra-soft protein leather earcups and zero-glare matte hardware.',
      imageUrl: '/images/product3.svg',
      featured: false,
      createdAt: now - 86_400_000 * 4,
      updatedAt: now,
    },
    {
      id: 'prod-cobalt-blue',
      slug: 'beats-3-cobalt-blue',
      name: 'Beats 3 Cobalt Edition',
      tagline: 'Deep acoustic tuning · Anodized metallic blue',
      category: 'Headphones',
      price: 249,
      originalPrice: 339,
      badge: 'Limited',
      rating: 4.8,
      reviewCount: 118,
      stock: 7,
      colors: ['Cobalt Blue', 'Twilight Gray'],
      specs: ['Bluetooth 5.3', '40h Battery', 'Low Latency', 'Carrying Case Included'],
      description:
        'Limited-run cobalt anodized finish paired with balanced sub-bass and crisp vocal separation.',
      imageUrl: '/images/product4.svg',
      featured: false,
      createdAt: now - 86_400_000 * 3,
      updatedAt: now,
    },
    {
      id: 'prod-twilight-gray',
      slug: 'beats-3-twilight-gray',
      name: 'Beats 3 Twilight Silver',
      tagline: 'Brushed titanium accents · Featherlight fit',
      category: 'Headphones',
      price: 229,
      originalPrice: 299,
      rating: 4.6,
      reviewCount: 92,
      stock: 21,
      colors: ['Twilight Gray'],
      specs: ['Bluetooth 5.2', '38h Battery', 'Multi-Point Pair', '3.5mm Aux Included'],
      description:
        'Minimalist silver-gray edition crafted for long desk sessions and seamless switching between laptop and phone.',
      imageUrl: '/images/product5.svg',
      featured: false,
      createdAt: now - 86_400_000 * 2,
      updatedAt: now,
    },
    {
      id: 'prod-red-black',
      slug: 'beats-3-red-black',
      name: 'Beats 3 Crimson Sport',
      tagline: 'Sweat-resistant cushions · Punchy bass curve',
      category: 'Headphones',
      price: 249,
      originalPrice: 349,
      badge: 'Popular',
      rating: 4.9,
      reviewCount: 277,
      stock: 4,
      colors: ['Red Black', 'Matte Black'],
      specs: ['Bluetooth 5.3', '40h Battery', 'Fast Charge', 'Hard Case Included'],
      description:
        'High-energy crimson-and-black edition tuned for gym sessions and high-impact playlists.',
      imageUrl: '/images/product2.svg',
      featured: false,
      createdAt: now - 86_400_000,
      updatedAt: now,
    },
  ];
}

function buildSeedUsers(now: number): StoredUser[] {
  return [
    {
      id: 'usr-admin-1',
      name: 'Tushar Admin',
      email: 'admin@beats-audio.dev',
      role: 'admin',
      passwordHash: hashPassword('Admin@123'),
      createdAt: now - 86_400_000 * 15,
    },
    {
      id: 'usr-demo-1',
      name: 'Aarav Demo',
      email: 'demo@beats-audio.dev',
      role: 'customer',
      passwordHash: hashPassword('Customer@123'),
      createdAt: now - 86_400_000 * 12,
    },
  ];
}

function buildSeedOrders(now: number): Order[] {
  return [
    {
      id: 'ORD-2026-1042',
      userId: 'usr-demo-1',
      customerName: 'Aarav Demo',
      customerEmail: 'demo@beats-audio.dev',
      items: [
        {
          productId: 'prod-beats3-matte',
          name: 'Beats 3 Wireless On-Ear',
          color: 'Matte Black',
          price: 249,
          quantity: 1,
          imageUrl: '/images/home.jpg',
        },
        {
          productId: 'prod-airdopes-x1',
          name: 'Beats Airdopes X1 Pro',
          color: 'Obsidian Crimson',
          price: 79,
          quantity: 1,
          imageUrl: '/images/earbuds.svg',
        },
      ],
      subtotal: 328,
      discount: 32.8,
      promoCode: 'BEATS10',
      total: 295.2,
      paymentMethod: 'UPI',
      address: {
        fullName: 'Aarav Demo',
        phone: '9876543210',
        line1: '14 MG Road, Camp',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
      },
      status: 'Shipped',
      createdAt: now - 86_400_000 * 2,
      updatedAt: now - 43_200_000,
    },
  ];
}

function buildSeedState(): LocalDbState {
  const now = Date.now();
  return {
    users: buildSeedUsers(now),
    products: buildSeedProducts(now),
    orders: buildSeedOrders(now),
    subscribers: [
      { id: 'sub-1', email: 'earlyaccess@beats-audio.dev', createdAt: now - 86_400_000 * 3 },
    ],
  };
}

function getConnString(): string {
  return (
    process.env.POSTGRES_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    ''
  ).trim();
}

function sanitizeConnString(raw: string): string {
  try {
    const u = new URL(raw);
    u.searchParams.delete('sslmode');
    return u.toString();
  } catch {
    return raw;
  }
}

function getLocalDbPath(): string {
  if (process.env.BEATS_DB_FILE) return process.env.BEATS_DB_FILE;
  if (process.env.VERCEL) return path.join(os.tmpdir(), 'beats-db.json');
  return path.join(process.cwd(), '.data', 'beats-db.json');
}

let _pool: Pool | null = null;
let _pgReady: Promise<void> | null = null;
let _localLock: Promise<void> = Promise.resolve();

function getPool(): Pool {
  if (!_pool) {
    _pool = new Pool({
      connectionString: sanitizeConnString(getConnString()),
      ssl: { rejectUnauthorized: false },
      max: 5,
    });
  }
  return _pool;
}

async function ensurePg(): Promise<void> {
  if (!_pgReady) {
    _pgReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS beats_users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          data JSONB NOT NULL,
          created_at BIGINT NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS beats_products (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS beats_orders (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          data JSONB NOT NULL,
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS beats_subscribers (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          created_at BIGINT NOT NULL
        );
      `);

      const { rows: uCount } = await pool.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM beats_users`);
      if (Number(uCount[0]?.cnt || 0) === 0) {
        const now = Date.now();
        for (const u of buildSeedUsers(now)) {
          await pool.query(
            `INSERT INTO beats_users (id, email, data, created_at) VALUES ($1, $2, $3::jsonb, $4) ON CONFLICT DO NOTHING`,
            [u.id, u.email.toLowerCase(), JSON.stringify(u), u.createdAt],
          );
        }
      }

      const { rows: pCount } = await pool.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM beats_products`);
      if (Number(pCount[0]?.cnt || 0) === 0) {
        const now = Date.now();
        for (const p of buildSeedProducts(now)) {
          await pool.query(
            `INSERT INTO beats_products (id, data, created_at, updated_at) VALUES ($1, $2::jsonb, $3, $4) ON CONFLICT DO NOTHING`,
            [p.id, JSON.stringify(p), p.createdAt, p.updatedAt],
          );
        }
      }

      const { rows: oCount } = await pool.query<{ cnt: string }>(`SELECT COUNT(*) AS cnt FROM beats_orders`);
      if (Number(oCount[0]?.cnt || 0) === 0) {
        const now = Date.now();
        for (const o of buildSeedOrders(now)) {
          await pool.query(
            `INSERT INTO beats_orders (id, user_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5) ON CONFLICT DO NOTHING`,
            [o.id, o.userId, JSON.stringify(o), o.createdAt, o.updatedAt],
          );
        }
      }
    })().catch((err) => {
      _pgReady = null;
      throw err;
    });
  }
  return _pgReady;
}

function readLocalDb(): LocalDbState {
  const file = getLocalDbPath();
  if (!fs.existsSync(file)) {
    const seed = buildSeedState();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(seed, null, 2));
    return seed;
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as LocalDbState;
}

function writeLocalDb(state: LocalDbState): void {
  const file = getLocalDbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

function withLocalWrite<T>(fn: (state: LocalDbState) => T): Promise<T> {
  const task = _localLock.then(() => {
    const state = readLocalDb();
    const res = fn(state);
    writeLocalDb(state);
    return res;
  });
  _localLock = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

function stripPassword(u: StoredUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

/* ==================== USERS ==================== */

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: StoredUser }>(
      `SELECT data FROM beats_users WHERE email = $1 LIMIT 1`,
      [normalized],
    );
    return rows[0]?.data ?? null;
  }
  const db = readLocalDb();
  return db.users.find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export async function createCustomerUser(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  const normalized = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalized);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const user: StoredUser = {
    id: `usr-${randomUUID().slice(0, 8)}`,
    name: name.trim(),
    email: normalized,
    role: 'customer',
    passwordHash: hashPassword(password),
    createdAt: Date.now(),
  };

  if (getConnString()) {
    await ensurePg();
    await getPool().query(
      `INSERT INTO beats_users (id, email, data, created_at) VALUES ($1, $2, $3::jsonb, $4)`,
      [user.id, normalized, JSON.stringify(user), user.createdAt],
    );
    return stripPassword(user);
  }

  return withLocalWrite((db) => {
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }
    db.users.push(user);
    return stripPassword(user);
  });
}

/* ==================== PRODUCTS ==================== */

export async function listProducts(): Promise<Product[]> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: Product }>(
      `SELECT data FROM beats_products ORDER BY created_at DESC`,
    );
    return rows.map((r) => r.data);
  }
  return [...readLocalDb().products].sort((a, b) => b.createdAt - a.createdAt);
}

export async function getProductById(id: string): Promise<Product | null> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: Product }>(
      `SELECT data FROM beats_products WHERE id = $1 LIMIT 1`,
      [id],
    );
    return rows[0]?.data ?? null;
  }
  return readLocalDb().products.find((p) => p.id === id) ?? null;
}

export interface ProductInput {
  name: string;
  tagline: string;
  category: ProductCategory;
  price: number;
  originalPrice: number;
  badge?: string;
  stock: number;
  colors: string[];
  specs: string[];
  description: string;
  imageUrl: string;
  featured?: boolean;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const now = Date.now();
  const slugBase = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  const product: Product = {
    id: `prod-${randomUUID().slice(0, 8)}`,
    slug: `${slugBase || 'product'}-${randomUUID().slice(0, 4)}`,
    name: input.name.trim(),
    tagline: input.tagline.trim(),
    category: input.category,
    price: Number(input.price),
    originalPrice: Math.max(Number(input.originalPrice), Number(input.price)),
    badge: input.badge?.trim() || undefined,
    rating: 4.8,
    reviewCount: 1,
    stock: Math.max(0, Math.floor(Number(input.stock))),
    colors: input.colors.length ? input.colors : ['Matte Black'],
    specs: input.specs.length ? input.specs : ['Bluetooth 5.3'],
    description: input.description.trim(),
    imageUrl: input.imageUrl.trim() || '/images/home.jpg',
    featured: Boolean(input.featured),
    createdAt: now,
    updatedAt: now,
  };

  if (getConnString()) {
    await ensurePg();
    await getPool().query(
      `INSERT INTO beats_products (id, data, created_at, updated_at) VALUES ($1, $2::jsonb, $3, $4)`,
      [product.id, JSON.stringify(product), product.createdAt, product.updatedAt],
    );
    return product;
  }

  return withLocalWrite((db) => {
    db.products.unshift(product);
    return product;
  });
}

export async function updateProduct(
  id: string,
  patch: Partial<ProductInput>,
): Promise<Product | null> {
  const existing = await getProductById(id);
  if (!existing) return null;

  const nextPrice = patch.price !== undefined ? Number(patch.price) : existing.price;
  const nextOrig =
    patch.originalPrice !== undefined
      ? Math.max(Number(patch.originalPrice), nextPrice)
      : Math.max(existing.originalPrice, nextPrice);

  const updated: Product = {
    ...existing,
    name: patch.name !== undefined ? patch.name.trim() : existing.name,
    tagline: patch.tagline !== undefined ? patch.tagline.trim() : existing.tagline,
    category: patch.category ?? existing.category,
    price: nextPrice,
    originalPrice: nextOrig,
    badge: patch.badge !== undefined ? patch.badge.trim() || undefined : existing.badge,
    stock:
      patch.stock !== undefined ? Math.max(0, Math.floor(Number(patch.stock))) : existing.stock,
    colors: patch.colors?.length ? patch.colors : existing.colors,
    specs: patch.specs?.length ? patch.specs : existing.specs,
    description:
      patch.description !== undefined ? patch.description.trim() : existing.description,
    imageUrl: patch.imageUrl !== undefined ? patch.imageUrl.trim() || existing.imageUrl : existing.imageUrl,
    featured: patch.featured !== undefined ? Boolean(patch.featured) : existing.featured,
    updatedAt: Date.now(),
  };

  if (getConnString()) {
    await ensurePg();
    await getPool().query(
      `UPDATE beats_products SET data = $2::jsonb, updated_at = $3 WHERE id = $1`,
      [id, JSON.stringify(updated), updated.updatedAt],
    );
    return updated;
  }

  return withLocalWrite((db) => {
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    db.products[idx] = updated;
    return updated;
  });
}

export async function deleteProduct(id: string): Promise<boolean> {
  if (getConnString()) {
    await ensurePg();
    const res = await getPool().query(`DELETE FROM beats_products WHERE id = $1`, [id]);
    return (res.rowCount ?? 0) > 0;
  }
  return withLocalWrite((db) => {
    const before = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    return db.products.length < before;
  });
}

/* ==================== ORDERS & CHECKOUT ==================== */

export async function createOrder(params: {
  user: { id: string; name: string; email: string };
  items: CartItemInput[];
  promoCode?: string;
  paymentMethod: PaymentMethod;
  address: ShippingAddress;
}): Promise<Order> {
  if (!params.items.length) {
    throw new Error('Your shopping bag is empty.');
  }

  const now = Date.now();
  const orderId = `ORD-${new Date(now).getFullYear()}-${randomUUID().slice(0, 4).toUpperCase()}`;

  if (getConnString()) {
    await ensurePg();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const orderItems: OrderItem[] = [];
      let subtotal = 0;

      for (const reqItem of params.items) {
        const qty = Math.floor(Number(reqItem.quantity));
        if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
          throw new Error('Invalid item quantity.');
        }
        const { rows } = await client.query<{ data: Product }>(
          `SELECT data FROM beats_products WHERE id = $1 FOR UPDATE`,
          [reqItem.productId],
        );
        const prod = rows[0]?.data;
        if (!prod) throw new Error(`Product not found: ${reqItem.productId}`);
        if (prod.stock < qty) {
          throw new Error(`Only ${prod.stock} left in stock for ${prod.name}.`);
        }

        const updatedProd: Product = { ...prod, stock: prod.stock - qty, updatedAt: now };
        await client.query(
          `UPDATE beats_products SET data = $2::jsonb, updated_at = $3 WHERE id = $1`,
          [prod.id, JSON.stringify(updatedProd), now],
        );

        orderItems.push({
          productId: prod.id,
          name: prod.name,
          color: reqItem.color || prod.colors[0] || 'Matte Black',
          price: prod.price,
          quantity: qty,
          imageUrl: prod.imageUrl,
        });
        subtotal += prod.price * qty;
      }

      const promo = evaluatePromo(params.promoCode, subtotal);
      if (!promo.valid) throw new Error(promo.message || 'Invalid promo code.');

      const total = Math.max(0, Math.round((subtotal - promo.discount) * 100) / 100);
      const order: Order = {
        id: orderId,
        userId: params.user.id,
        customerName: params.user.name,
        customerEmail: params.user.email,
        items: orderItems,
        subtotal,
        discount: promo.discount,
        promoCode: promo.code,
        total,
        paymentMethod: params.paymentMethod,
        address: params.address,
        status: 'Confirmed',
        createdAt: now,
        updatedAt: now,
      };

      await client.query(
        `INSERT INTO beats_orders (id, user_id, data, created_at, updated_at) VALUES ($1, $2, $3::jsonb, $4, $5)`,
        [order.id, order.userId, JSON.stringify(order), order.createdAt, order.updatedAt],
      );
      await client.query('COMMIT');
      return order;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  return withLocalWrite((db) => {
    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const reqItem of params.items) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 20) {
        throw new Error('Invalid item quantity.');
      }
      const prod = db.products.find((p) => p.id === reqItem.productId);
      if (!prod) throw new Error(`Product not found: ${reqItem.productId}`);
      if (prod.stock < qty) {
        throw new Error(`Only ${prod.stock} left in stock for ${prod.name}.`);
      }

      orderItems.push({
        productId: prod.id,
        name: prod.name,
        color: reqItem.color || prod.colors[0] || 'Matte Black',
        price: prod.price,
        quantity: qty,
        imageUrl: prod.imageUrl,
      });
      subtotal += prod.price * qty;
    }

    const promo = evaluatePromo(params.promoCode, subtotal);
    if (!promo.valid) throw new Error(promo.message || 'Invalid promo code.');

    // Commit stock decrements after all validations pass
    for (const reqItem of params.items) {
      const prod = db.products.find((p) => p.id === reqItem.productId)!;
      prod.stock -= Math.floor(Number(reqItem.quantity));
      prod.updatedAt = now;
    }

    const total = Math.max(0, Math.round((subtotal - promo.discount) * 100) / 100);
    const order: Order = {
      id: orderId,
      userId: params.user.id,
      customerName: params.user.name,
      customerEmail: params.user.email,
      items: orderItems,
      subtotal,
      discount: promo.discount,
      promoCode: promo.code,
      total,
      paymentMethod: params.paymentMethod,
      address: params.address,
      status: 'Confirmed',
      createdAt: now,
      updatedAt: now,
    };
    db.orders.unshift(order);
    return order;
  });
}

export async function listOrdersForUser(userId: string): Promise<Order[]> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: Order }>(
      `SELECT data FROM beats_orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [userId],
    );
    return rows.map((r) => r.data);
  }
  return readLocalDb()
    .orders.filter((o) => o.userId === userId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export async function listAllOrders(): Promise<Order[]> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: Order }>(
      `SELECT data FROM beats_orders ORDER BY created_at DESC LIMIT 200`,
    );
    return rows.map((r) => r.data);
  }
  return [...readLocalDb().orders].sort((a, b) => b.createdAt - a.createdAt);
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order | null> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ data: Order }>(
      `SELECT data FROM beats_orders WHERE id = $1 LIMIT 1`,
      [id],
    );
    const existing = rows[0]?.data;
    if (!existing) return null;
    const updated: Order = { ...existing, status, updatedAt: Date.now() };
    await getPool().query(
      `UPDATE beats_orders SET data = $2::jsonb, updated_at = $3 WHERE id = $1`,
      [id, JSON.stringify(updated), updated.updatedAt],
    );
    return updated;
  }

  return withLocalWrite((db) => {
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;
    order.status = status;
    order.updatedAt = Date.now();
    return order;
  });
}

/* ==================== SUBSCRIBERS & ADMIN STATS ==================== */

export async function addSubscriber(email: string): Promise<NewsletterSubscriber> {
  const normalized = email.trim().toLowerCase();
  const sub: NewsletterSubscriber = {
    id: `sub-${randomUUID().slice(0, 8)}`,
    email: normalized,
    createdAt: Date.now(),
  };

  if (getConnString()) {
    await ensurePg();
    await getPool().query(
      `INSERT INTO beats_subscribers (id, email, created_at) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING`,
      [sub.id, normalized, sub.createdAt],
    );
    return sub;
  }

  return withLocalWrite((db) => {
    const existing = db.subscribers.find((s) => s.email === normalized);
    if (existing) return existing;
    db.subscribers.unshift(sub);
    return sub;
  });
}

export async function listSubscribers(): Promise<NewsletterSubscriber[]> {
  if (getConnString()) {
    await ensurePg();
    const { rows } = await getPool().query<{ id: string; email: string; created_at: string | number }>(
      `SELECT id, email, created_at FROM beats_subscribers ORDER BY created_at DESC LIMIT 200`,
    );
    return rows.map((r) => ({ id: r.id, email: r.email, createdAt: Number(r.created_at) }));
  }
  return [...readLocalDb().subscribers].sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAdminStats(): Promise<AdminStats> {
  const [products, orders, subs] = await Promise.all([
    listProducts(),
    listAllOrders(),
    listSubscribers(),
  ]);
  const validOrders = orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = Math.round(validOrders.reduce((s, o) => s + o.total, 0) * 100) / 100;
  const lowStockCount = products.filter((p) => p.stock <= 10).length;

  return {
    totalRevenue,
    totalOrders: orders.length,
    totalProducts: products.length,
    lowStockCount,
    subscriberCount: subs.length,
  };
}
