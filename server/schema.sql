-- CLOTHICO PostgreSQL Schema (idempotent; parameterized pg queries)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer')),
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
  image_url TEXT,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code VARCHAR(20) UNIQUE NOT NULL,
  customer_name VARCHAR(80) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  delivery_mode VARCHAR(20) NOT NULL DEFAULT 'delivery',
  address TEXT NOT NULL,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'UPI',
  items JSONB NOT NULL,
  total_inr INTEGER NOT NULL CHECK (total_inr > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Printing', 'Dispatched', 'Delivered')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
