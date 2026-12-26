# BEATS × AUDIO — Full-Stack Wireless Audio Storefront

A dynamic, full-stack audio flagship storefront inspired by **Beats** and **boAt** built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS v4**.

## Key Features

- **Dynamic Multi-Category Storefront (`/`)**
  - Live category filters (`All`, `Headphones`, `Earbuds`, `Neckbands`, `Speakers`, `Smartwatches`), real-time search, and sorting (`Featured`, `Price Low–High`, `Price High–Low`, `Highest Rated`).
  - Interactive color finish swatches per product card & accessible native `<dialog>` Quick View modal (`Specs`, ratings, live inventory stock badge).
- **Persistent Bag, Promo Engine & Atomic Checkout**
  - Slide-over bag drawer synced with `localStorage`, stock-clamped quantity controls, and real-time server promo validation:
    - `BEATS10` — 10% instant discount (any order)
    - `BOAT15` — 15% off on orders `$99+`
    - `VIP20` — 20% off on orders `$249+`
  - Full shipping address form, payment method selector (`UPI`, `Card`, `COD`), and atomic stock decrementing upon checkout.
- **Client Authentication & Order Tracking**
  - Registration, Sign In, and Sign Out powered by `scrypt` salted password hashes and HMAC-SHA256 signed `HttpOnly` session cookies (`beats_session`).
  - Live `My Orders` dialog displaying customer order history and fulfillment status updates.
- **Admin Console (`/admin`)**
  - Role-gated dashboard with KPI metrics (`Revenue`, `Total Orders`, `Active Products`, `Low Stock Alerts`, `Subscribers`).
  - Full Product CRUD (Create, Edit, Delete), Customer Order fulfillment status updates (`Confirmed`, `Packed`, `Shipped`, `Delivered`, `Cancelled`), and Newsletter subscriber directory.
- **Dual Database Adapter**
  - Automatically uses **PostgreSQL** (`beats_users`, `beats_products`, `beats_orders`, `beats_subscribers`) when `POSTGRES_URL` or `DATABASE_URL` is configured, and falls back seamlessly to an atomic local JSON store (`.data/beats-db.json` or `BEATS_DB_FILE`) for zero-config local development and testing.

## Demo Accounts

- **Customer:** `demo@beats-audio.dev` / `Customer@123`
- **Admin:** `admin@beats-audio.dev` / `Admin@123`

## API Endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/products`, `POST /api/products` (Admin), `PATCH /api/products/[id]` (Admin), `DELETE /api/products/[id]` (Admin)
- `POST /api/promo`
- `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/[id]` (Admin)
- `POST /api/subscribers`, `GET /api/subscribers` (Admin)
- `GET /api/admin/overview` (Admin)

## Local Development & Verification

```bash
npm install
npm run lint
npm test
npm run build
npm run start
```
