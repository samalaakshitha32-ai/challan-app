-- Run this against your Supabase/Neon Postgres instance before starting the app.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('admin','sales','warehouse','accounts')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE customers (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  phone       TEXT,
  email       TEXT,
  address     TEXT,
  gstin       TEXT,
  created_by  INTEGER REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id             SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  sku            TEXT UNIQUE,
  price          NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit           TEXT NOT NULL DEFAULT 'pcs',
  current_stock  NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Optional audit trail of every stock change (kept even though current_stock is
-- the fast-read source of truth — good talking point in your README).
CREATE TABLE stock_movements (
  id          SERIAL PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id),
  qty         NUMERIC(12,2) NOT NULL,
  direction   TEXT NOT NULL CHECK (direction IN ('IN','OUT')),
  reason      TEXT NOT NULL,          -- e.g. 'challan#12', 'manual adjustment', 'purchase'
  created_by  INTEGER REFERENCES users(id),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE challans (
  id            SERIAL PRIMARY KEY,
  challan_no    TEXT UNIQUE NOT NULL,   -- generate e.g. CH-0001
  customer_id   INTEGER NOT NULL REFERENCES customers(id),
  status        TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','confirmed','cancelled')),
  created_by    INTEGER REFERENCES users(id),
  confirmed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE challan_items (
  id           SERIAL PRIMARY KEY,
  challan_id   INTEGER NOT NULL REFERENCES challans(id) ON DELETE CASCADE,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  product_name TEXT NOT NULL,     -- snapshot at time of sale
  unit_price   NUMERIC(12,2) NOT NULL, -- snapshot at time of sale
  qty          NUMERIC(12,2) NOT NULL CHECK (qty > 0)
);

CREATE INDEX idx_customers_name ON customers (name);
CREATE INDEX idx_products_name ON products (name);
CREATE INDEX idx_challans_customer ON challans (customer_id);
