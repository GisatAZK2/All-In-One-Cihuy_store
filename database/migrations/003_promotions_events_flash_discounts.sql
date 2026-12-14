-- 003_promotions_events_flash_discounts.sql
-- Promotional campaigns: platform events, flash sales, and seller store discounts.

CREATE TABLE IF NOT EXISTS events (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  banner_url TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  categories JSONB,
  rules JSONB,
  min_stock INTEGER,
  min_discount DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_products (
  id VARCHAR(36) PRIMARY KEY,
  event_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36),
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  event_stock INTEGER NOT NULL DEFAULT 0,
  event_discount DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_products_event_id ON event_products (event_id);
CREATE INDEX IF NOT EXISTS idx_event_products_seller_id ON event_products (seller_id);
CREATE INDEX IF NOT EXISTS idx_event_products_product_id ON event_products (product_id);

CREATE TABLE IF NOT EXISTS flash_sales (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255),
  product_id VARCHAR(36),
  discount_percentage DOUBLE PRECISION,
  flash_stock INTEGER,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  timezone VARCHAR(64),
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flash_sale_products (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36),
  flash_sale_id VARCHAR(36) NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  flash_stock INTEGER NOT NULL DEFAULT 0,
  discount_percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flash_sale_products_seller_id ON flash_sale_products (seller_id);
CREATE INDEX IF NOT EXISTS idx_flash_sale_products_flash_sale_id ON flash_sale_products (flash_sale_id);
CREATE INDEX IF NOT EXISTS idx_flash_sale_products_product_id ON flash_sale_products (product_id);

CREATE TABLE IF NOT EXISTS store_discounts (
  id VARCHAR(36) PRIMARY KEY,
  store_id VARCHAR(36) NOT NULL,
  name VARCHAR(255),
  percentage DOUBLE PRECISION,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_discounts_store_id ON store_discounts (store_id);

CREATE TABLE IF NOT EXISTS store_discount_items (
  id VARCHAR(36) PRIMARY KEY,
  discount_id VARCHAR(36) NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  stock INTEGER NOT NULL DEFAULT 0,
  discount_percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_store_discount_items_discount_id ON store_discount_items (discount_id);
CREATE INDEX IF NOT EXISTS idx_store_discount_items_product_id ON store_discount_items (product_id);

