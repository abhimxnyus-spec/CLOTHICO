# CLOTHICO — Wear The Change

Custom streetwear storefront and admin platform for **CLOTHICO** (`@cl_othico`, Ranibagh, Jammu).  
Built with **React 19 + TypeScript + Vite + Tailwind CSS v4** and deployed on **Cloudflare Pages** with D1 (SQLite) and R2 media storage.

## Features
- **Storefront:** Product catalog, quick view, product detail pages with pincode ETA checker, custom print studio, bulk order inquiries, store visit bookings, fit finder, font preview, lookbook carousel, and PWA manifest.
- **Checkout & Orders:** Cart drawer, promo/coupon validation (client + server-side in `_worker.js`), Razorpay online checkout integration, WhatsApp order notifications, order tracking, self-serve cancellation for `Pending` orders, and GST tax invoice breakdown (HSN, CGST/SGST vs IGST).
- **Customer Dashboard:** Order history, wishlist sync, saved addresses, fit profile, support tickets, and return/exchange requests synced via `/api/customer/profile`.
- **Admin Dashboard:** Product catalog management, order status updates, promo codes, restock alert broadcasts, featured posts, audit logs, 2FA (TOTP), password management, and review moderation APIs.

## Scripts
```bash
npm install        # Install frontend dependencies
npm run dev        # Start local Vite dev server
npm run lint       # Run Oxlint
npm test           # Run unit tests (node:test)
npm run build      # Typecheck (tsc -b) + production Vite build
npm run preview    # Preview built dist/ bundle
```

## Architecture & Single Source of Truth
- `src/` — React 19 frontend
- `public/_worker.js` — **Production Cloudflare Pages/Workers API** (auth, 2FA, orders, server-side coupons & stock decrement, reviews, cancellation, Razorpay, WhatsApp, D1, R2)
- `cloudflare/worker.js` — Re-exports `../public/_worker.js` (no duplicate drift)
- `cloudflare/schema.sql` — Complete idempotent **D1 (SQLite)** schema
- `server/` — Optional Express + PostgreSQL backend mirror (`server/schema.sql`, `server/server.ts`)
- `wrangler.jsonc` — Cloudflare Pages / D1 / R2 bindings config

## Cloudflare D1 Setup
```bash
# Create database (once)
npx wrangler d1 create clothico-db

# Put the returned database_id into wrangler.jsonc, then apply schema:
npx wrangler d1 execute clothico-db --local --file=./cloudflare/schema.sql
npx wrangler d1 execute clothico-db --remote --file=./cloudflare/schema.sql
```

## Environment Variables / Secrets
Set in Cloudflare Pages → **Settings → Environment variables**:

| Variable | Purpose |
| --- | --- |
| `JWT_SECRET` | Required 32+ char secret for signing session cookies |
| `RAZORPAY_KEY_ID` | Razorpay live/test key ID (optional) |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret (optional) |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta WhatsApp Cloud API phone number ID (optional) |
| `WHATSAPP_ACCESS_TOKEN` | Meta WhatsApp Cloud API access token (optional) |
| `WHATSAPP_ADMIN_PHONE` | Store owner WhatsApp number (defaults to `916005569744`) |

For the optional Node/Express server, copy `server/.env.example` to `server/.env`.
