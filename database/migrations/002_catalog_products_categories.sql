-- 002_catalog_products_categories.sql
-- Product catalog: categories, products, and product variants.

CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36),
  category_id VARCHAR(36),
  seller_name VARCHAR(255),
  seller_email VARCHAR(255),
  product_name VARCHAR(255) NOT NULL,
  product_description TEXT,
  product_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  min_price DOUBLE PRECISION DEFAULT 0,
  max_price DOUBLE PRECISION DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  terjual INTEGER NOT NULL DEFAULT 0,
  product_image_url TEXT,
  keywords JSONB,
  product_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_seller_id ON products (seller_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products (category_id);

CREATE TABLE IF NOT EXISTS product_variants (
  id VARCHAR(36) PRIMARY KEY,
  product_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36),
  variant_name VARCHAR(255) NOT NULL,
  variant_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  variant_stock INTEGER NOT NULL DEFAULT 0,
  variant_image_url TEXT,
  variant_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants (product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_seller_id ON product_variants (seller_id);

