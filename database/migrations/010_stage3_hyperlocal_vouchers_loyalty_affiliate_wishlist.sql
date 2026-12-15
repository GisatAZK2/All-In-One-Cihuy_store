-- 010_stage3_hyperlocal_vouchers_loyalty_affiliate_wishlist.sql
-- Stage 3: Hyperlocal POD & Dynamic Delivery, Vouchers, Loyalty Coins, Local Affiliate, Buyer Wishlist.

ALTER TABLE orders ADD COLUMN IF NOT EXISTS voucher_code VARCHAR(64);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS voucher_discount DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS loyalty_coins_used INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS loyalty_discount DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS affiliate_code VARCHAR(64);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pickup_qr_token VARCHAR(128);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_proof_url TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_confirmed_at TIMESTAMPTZ;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS distance_km DOUBLE PRECISION;

CREATE TABLE IF NOT EXISTS vouchers (
  id VARCHAR(36) PRIMARY KEY,
  code VARCHAR(64) NOT NULL UNIQUE,
  scope VARCHAR(32) NOT NULL DEFAULT 'platform',
  seller_id VARCHAR(36),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  discount_type VARCHAR(32) NOT NULL DEFAULT 'fixed',
  discount_value DOUBLE PRECISION NOT NULL DEFAULT 0,
  max_discount DOUBLE PRECISION,
  min_purchase DOUBLE PRECISION NOT NULL DEFAULT 0,
  quota_total INTEGER NOT NULL DEFAULT 100,
  quota_used INTEGER NOT NULL DEFAULT 0,
  per_user_limit INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vouchers_scope_seller ON vouchers (scope, seller_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_active ON vouchers (is_active, start_time, end_time);

CREATE TABLE IF NOT EXISTS voucher_usages (
  id VARCHAR(36) PRIMARY KEY,
  voucher_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  order_id VARCHAR(36),
  discount_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_voucher_usages_voucher_user ON voucher_usages (voucher_id, user_id);

CREATE TABLE IF NOT EXISTS loyalty_wallets (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL UNIQUE,
  coins_balance INTEGER NOT NULL DEFAULT 0,
  lifetime_earned INTEGER NOT NULL DEFAULT 0,
  tier VARCHAR(32) NOT NULL DEFAULT 'bronze',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  order_id VARCHAR(36),
  type VARCHAR(32) NOT NULL,
  coins INTEGER NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_user_id ON loyalty_transactions (user_id, created_at);

CREATE TABLE IF NOT EXISTS affiliate_links (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36),
  code VARCHAR(64) NOT NULL UNIQUE,
  commission_rate DOUBLE PRECISION NOT NULL DEFAULT 5,
  clicks_count INTEGER NOT NULL DEFAULT 0,
  conversions_count INTEGER NOT NULL DEFAULT 0,
  total_commission DOUBLE PRECISION NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_links_user_id ON affiliate_links (user_id);

CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id VARCHAR(36) PRIMARY KEY,
  affiliate_link_id VARCHAR(36) NOT NULL,
  affiliate_user_id VARCHAR(36) NOT NULL,
  order_id VARCHAR(36) NOT NULL,
  order_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  commission_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_affiliate_commissions_user_id ON affiliate_commissions (affiliate_user_id);

CREATE TABLE IF NOT EXISTS wishlists (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  product_id VARCHAR(36) NOT NULL,
  variant_id VARCHAR(36),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_wishlists_user_product_variant ON wishlists (user_id, product_id, COALESCE(variant_id, ''));

