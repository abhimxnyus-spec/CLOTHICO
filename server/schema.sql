-- CLOTHICO PostgreSQL Schema (idempotent; parameterized pg queries)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
  totp_secret TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  subtitle VARCHAR(120) NOT NULL DEFAULT 'CLOTHICO Drop',
  category VARCHAR(60) NOT NULL,
  gsm VARCHAR(24) NOT NULL DEFAULT '450 GSM',
  price_inr INTEGER NOT NULL CHECK (price_inr > 0),
  stock INTEGER NOT NULL DEFAULT 25 CHECK (stock >= 0),
  size_stock JSONB NOT NULL DEFAULT '{}'::jsonb,
  image_url TEXT,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promo_codes (
  code VARCHAR(32) PRIMARY KEY,
  type VARCHAR(16) NOT NULL CHECK (type IN ('percent', 'flat', 'freeship')),
  value INTEGER NOT NULL DEFAULT 0 CHECK (value >= 0),
  min_order INTEGER NOT NULL DEFAULT 0 CHECK (min_order >= 0),
  description TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code VARCHAR(20) UNIQUE NOT NULL,
  customer_name VARCHAR(80) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  customer_email VARCHAR(120),
  delivery_mode VARCHAR(20) NOT NULL DEFAULT 'delivery',
  address TEXT NOT NULL,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'UPI',
  coupon_code VARCHAR(32),
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  items JSONB NOT NULL,
  total_inr INTEGER NOT NULL CHECK (total_inr >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Printing', 'Dispatched', 'Delivered', 'Cancelled')),
  cancel_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_profiles (
  email VARCHAR(120) PRIMARY KEY,
  addresses_json JSONB,
  fit_json JSONB,
  tickets_json JSONB,
  wishlist_json JSONB,
  returns_json JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bulk_inquiries (
  id SERIAL PRIMARY KEY,
  group_name VARCHAR(100) NOT NULL,
  contact_name VARCHAR(80) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  garment VARCHAR(100) NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 10 CHECK (quantity > 0),
  estimated_total INTEGER NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS store_bookings (
  id SERIAL PRIMARY KEY,
  customer_name VARCHAR(80) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  date_str VARCHAR(20) NOT NULL,
  slot VARCHAR(30) NOT NULL,
  purpose VARCHAR(60) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restock_alerts (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  product_name VARCHAR(120) NOT NULL,
  size VARCHAR(16) NOT NULL,
  contact VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id VARCHAR(64) PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(80) NOT NULL,
  author_email VARCHAR(120),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(120) NOT NULL DEFAULT '',
  comment TEXT NOT NULL,
  verified_buyer BOOLEAN NOT NULL DEFAULT FALSE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  action VARCHAR(80) NOT NULL,
  detail TEXT NOT NULL,
  actor VARCHAR(120) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
