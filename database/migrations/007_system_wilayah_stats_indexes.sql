-- 007_system_wilayah_stats_indexes.sql
-- Analytics, moderation, rate-limiting, system flags, and Indonesian administrative regions (wilayah).

CREATE TABLE IF NOT EXISTS seller_daily_stats (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL,
  date VARCHAR(32) NOT NULL,
  orders_count INTEGER NOT NULL DEFAULT 0,
  new_customers_count INTEGER NOT NULL DEFAULT 0,
  total_sales DOUBLE PRECISION NOT NULL DEFAULT 0,
  CONSTRAINT uq_seller_daily_stats_seller_date UNIQUE (seller_id, date)
);

CREATE INDEX IF NOT EXISTS idx_seller_daily_stats_seller_id ON seller_daily_stats (seller_id);

CREATE TABLE IF NOT EXISTS seller_deletion_requests (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL,
  reason TEXT,
  status VARCHAR(64) NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_deletion_requests_seller_id ON seller_deletion_requests (seller_id);

CREATE TABLE IF NOT EXISTS rate_limit_logs (
  id VARCHAR(36) PRIMARY KEY,
  ip_address VARCHAR(128) NOT NULL,
  endpoint VARCHAR(255) NOT NULL,
  user_agent TEXT,
  email VARCHAR(255),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_lookup ON rate_limit_logs (ip_address, endpoint, created_at);

CREATE TABLE IF NOT EXISTS system_flags (
  key VARCHAR(255) PRIMARY KEY,
  value TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS provinces (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS regencies (
  id VARCHAR(32) PRIMARY KEY,
  province_id VARCHAR(32),
  name VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_regencies_province_id ON regencies (province_id);

CREATE TABLE IF NOT EXISTS districts (
  id VARCHAR(32) PRIMARY KEY,
  regency_id VARCHAR(32),
  name VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_districts_regency_id ON districts (regency_id);

CREATE TABLE IF NOT EXISTS villages (
  id VARCHAR(32) PRIMARY KEY,
  district_id VARCHAR(32),
  name VARCHAR(255) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_villages_district_id ON villages (district_id);

