import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'beats-store-test-'));
const dbFile = path.join(tempDir, 'beats-db.json');

process.env.BEATS_DB_FILE = dbFile;
delete process.env.POSTGRES_URL;
delete process.env.DATABASE_URL;

const authMod = await import('./auth.ts');
const dbMod = await import('./db.ts');

before(() => {
  if (fs.existsSync(dbFile)) {
    fs.unlinkSync(dbFile);
  }
});

after(() => {
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('password hashing & verification rejects wrong passwords', () => {
  const hash = authMod.hashPassword('SuperSecret99!');
  assert.equal(authMod.verifyPassword('SuperSecret99!', hash), true);
  assert.equal(authMod.verifyPassword('WrongPass', hash), false);
  assert.equal(authMod.verifyPassword('SuperSecret99!', 'malformed'), false);
});

test('session token signing rejects tampered or expired payloads', () => {
  const token = authMod.signSessionToken(
    {
      id: 'usr-1',
      name: 'Test User',
      email: 'test@example.com',
      role: 'customer',
      createdAt: Date.now(),
    },
    60_000
  );
  const verified = authMod.verifySessionToken(token);
  assert.ok(verified);
  assert.equal(verified.email, 'test@example.com');
  assert.equal(verified.role, 'customer');

  const [payloadB64, sig] = token.split('.');
  const tamperedPayload = Buffer.from(
    JSON.stringify({
      id: 'usr-1',
      name: 'Test User',
      email: 'test@example.com',
      role: 'admin',
      exp: Date.now() + 60_000,
    })
  ).toString('base64url');
  assert.equal(authMod.verifySessionToken(`${tamperedPayload}.${sig}`), null);
  assert.equal(authMod.verifySessionToken(`${payloadB64}.bad_sig`), null);

  const expiredToken = authMod.signSessionToken(
    {
      id: 'usr-1',
      name: 'Expired',
      email: 'exp@example.com',
      role: 'customer',
      createdAt: Date.now(),
    },
    -1000
  );
  assert.equal(authMod.verifySessionToken(expiredToken), null);
});

test('customer registration prevents duplicate emails', async () => {
  const created = await dbMod.createCustomerUser('Riya Kapoor', 'riya@example.com', 'Riya@2026');
  assert.equal(created.role, 'customer');
  assert.equal(created.email, 'riya@example.com');

  const found = await dbMod.findUserByEmail('RIYA@example.com');
  assert.ok(found);
  assert.equal(authMod.verifyPassword('Riya@2026', found.passwordHash), true);

  await assert.rejects(
    () => dbMod.createCustomerUser('Duplicate', 'riya@example.com', 'AnotherPass1'),
    /already exists/i
  );
});

test('promo code evaluator enforces minimum spend and discounts accurately', () => {
  const beats10 = dbMod.evaluatePromo('beats10', 2000);
  assert.equal(beats10.valid, true);
  assert.equal(beats10.discount, 200);

  const boatTooLow = dbMod.evaluatePromo('BOAT15', 50);
  assert.equal(boatTooLow.valid, false);
  assert.equal(boatTooLow.discount, 0);

  const boatValid = dbMod.evaluatePromo('BOAT15', 200);
  assert.equal(boatValid.valid, true);
  assert.equal(boatValid.discount, 30);

  const vipValid = dbMod.evaluatePromo('VIP20', 500);
  assert.equal(vipValid.valid, true);
  assert.equal(vipValid.discount, 100);
});

test('atomic createOrder decrements stock and rejects oversell', async () => {
  const user = await dbMod.createCustomerUser('Order Tester', 'orders@example.com', 'Order@123');
  const products = await dbMod.listProducts();
  assert.ok(products.length >= 10);

  const target = products[0];
  const initialStock = target.stock;

  const order = await dbMod.createOrder({
    user: { id: user.id, name: user.name, email: user.email },
    items: [{ productId: target.id, color: target.colors[0], quantity: 2 }],
    promoCode: 'BEATS10',
    paymentMethod: 'UPI',
    address: {
      fullName: 'Order Tester',
      phone: '9999988888',
      line1: '101 Marine Drive',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
    },
  });

  assert.equal(order.subtotal, target.price * 2);
  assert.equal(order.discount, Math.round(target.price * 2 * 0.1 * 100) / 100);
  assert.equal(order.total, Math.round((order.subtotal - order.discount) * 100) / 100);

  const refreshed = await dbMod.getProductById(target.id);
  assert.equal(refreshed?.stock, initialStock - 2);

  const lowStockTarget = products.find((p) => p.stock > 0 && p.stock <= 10);
  assert.ok(lowStockTarget);

  await assert.rejects(
    () =>
      dbMod.createOrder({
        user: { id: user.id, name: user.name, email: user.email },
        items: [{ productId: lowStockTarget.id, color: lowStockTarget.colors[0], quantity: lowStockTarget.stock + 2 }],
        paymentMethod: 'Card',
        address: {
          fullName: 'Order Tester',
          phone: '9999988888',
          line1: '101 Marine Drive',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
      }),
    /left in stock/i
  );

  const userOrders = await dbMod.listOrdersForUser(user.id);
  assert.equal(userOrders.length, 1);
  assert.equal(userOrders[0].id, order.id);
});

test('admin product CRUD, order status update, subscribers, and stats work', async () => {
  const product = await dbMod.createProduct({
    name: 'Test Studio Pods',
    tagline: '60H ANC Audio',
    category: 'Earbuds',
    price: 149,
    originalPrice: 249,
    badge: 'Lab Drop',
    stock: 8,
    colors: ['Matte Black'],
    specs: ['50dB ANC'],
    description: 'High clarity test earbuds.',
    imageUrl: '/images/earbuds.svg',
    featured: true,
  });

  const updated = await dbMod.updateProduct(product.id, { price: 129, stock: 5 });
  assert.equal(updated?.price, 129);
  assert.equal(updated?.stock, 5);

  const allOrders = await dbMod.listAllOrders();
  assert.ok(allOrders.length >= 1);
  const patchedOrder = await dbMod.updateOrderStatus(allOrders[0].id, 'Shipped');
  assert.equal(patchedOrder?.status, 'Shipped');

  await dbMod.addSubscriber('AudioFan@Example.com');
  const subs = await dbMod.listSubscribers();
  assert.ok(subs.some((s) => s.email === 'audiofan@example.com'));

  const stats = await dbMod.getAdminStats();
  assert.ok(stats.totalRevenue > 0);
  assert.ok(stats.lowStockCount >= 1);

  const deleted = await dbMod.deleteProduct(product.id);
  assert.equal(deleted, true);
});
