-- 004_commerce_carts_orders_ratings.sql
-- Commerce tables: carts, orders, order items, order snapshots, ratings, and replies.

CREATE TABLE IF NOT EXISTS carts (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL UNIQUE,
  items JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36),
  total_price DOUBLE PRECISION NOT NULL DEFAULT 0,
  delivery_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
  shipping_cost DOUBLE PRECISION,
  status VARCHAR(64) NOT NULL DEFAULT 'pending',
  pickup_method VARCHAR(32) NOT NULL DEFAULT 'diambil',
  payment_method VARCHAR(32) NOT NULL DEFAULT 'cod',
  payment_status VARCHAR(32) DEFAULT 'pending',
  payment_channel VARCHAR(64),
  payment_id VARCHAR(255),
  payment_url TEXT,
  payment_expiry TIMESTAMPTZ,
  confirm_deadline TIMESTAMPTZ,
  pickup_deadline TIMESTAMPTZ,
  delivery_deadline TIMESTAMPTZ,
  confirm_by_buyers_deadline TIMESTAMPTZ,
  rating_deadline TIMESTAMPTZ,
  cancel_reason TEXT,
  refund_requested BOOLEAN NOT NULL DEFAULT FALSE,
  refund_status VARCHAR(64),
  refunded_at TIMESTAMPTZ,
  buyer_address JSONB,
  seller_address JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders (seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

CREATE TABLE IF NOT EXISTS order_items (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  quantity INTEGER NOT NULL DEFAULT 1,
  price_per_item DOUBLE PRECISION NOT NULL DEFAULT 0,
  discount_source JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items (product_id);

CREATE TABLE IF NOT EXISTS order_details_items (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL,
  order_item_id VARCHAR(36),
  product_id VARCHAR(36) NOT NULL,
  product_name VARCHAR(255),
  product_price DOUBLE PRECISION,
  final_price DOUBLE PRECISION,
  discount_percentage DOUBLE PRECISION DEFAULT 0,
  product_image_url TEXT,
  variant_id VARCHAR(36),
  variant_name VARCHAR(255),
  variant_price DOUBLE PRECISION,
  variant_final_price DOUBLE PRECISION,
  variant_discount_percentage DOUBLE PRECISION DEFAULT 0,
  variant_image_url TEXT,
  quantity INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_details_items_order_id ON order_details_items (order_id);

CREATE TABLE IF NOT EXISTS order_item_details (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL,
  order_item_id VARCHAR(36),
  product_id VARCHAR(36) NOT NULL,
  product_name VARCHAR(255),
  product_price DOUBLE PRECISION,
  final_price DOUBLE PRECISION,
  discount_percentage DOUBLE PRECISION DEFAULT 0,
  product_image_url TEXT,
  variant_id VARCHAR(36),
  variant_name VARCHAR(255),
  variant_price DOUBLE PRECISION,
  variant_final_price DOUBLE PRECISION,
  variant_discount_percentage DOUBLE PRECISION DEFAULT 0,
  variant_image_url TEXT,
  quantity INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_item_details_order_id ON order_item_details (order_id);

CREATE TABLE IF NOT EXISTS ratings (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36),
  order_item_id VARCHAR(36),
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  user_id VARCHAR(36) NOT NULL,
  rating DOUBLE PRECISION NOT NULL,
  review_text TEXT,
  review_images JSONB,
  product_snapshot JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ratings_order_id ON ratings (order_id);
CREATE INDEX IF NOT EXISTS idx_ratings_order_item_id ON ratings (order_item_id);
CREATE INDEX IF NOT EXISTS idx_ratings_product_id ON ratings (product_id);
CREATE INDEX IF NOT EXISTS idx_ratings_user_id ON ratings (user_id);

CREATE TABLE IF NOT EXISTS rating_replies (
  id VARCHAR(36) PRIMARY KEY,
  rating_id VARCHAR(36) NOT NULL UNIQUE,
  seller_id VARCHAR(36) NOT NULL,
  reply_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rating_replies_seller_id ON rating_replies (seller_id);

