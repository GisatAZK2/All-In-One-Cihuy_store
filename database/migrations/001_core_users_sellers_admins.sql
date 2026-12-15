-- 001_core_users_sellers_admins.sql
-- Core identity tables: buyers (users), sellers, and superadmin accounts.

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  username VARCHAR(255),
  password TEXT,
  otp_code VARCHAR(32),
  otp_expires_at TIMESTAMPTZ,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  avatar TEXT,
  google_id VARCHAR(255),
  nama_penerima VARCHAR(255),
  no_telepon VARCHAR(64),
  alamat_lengkap TEXT,
  provinsi VARCHAR(255),
  kota_kabupaten VARCHAR(255),
  kecamatan VARCHAR(255),
  kelurahan VARCHAR(255),
  kode_pos VARCHAR(32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sellers (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  business_name VARCHAR(255),
  phone VARCHAR(64),
  store_name VARCHAR(255),
  store_address TEXT,
  provinsi VARCHAR(255),
  kabupaten VARCHAR(255),
  kecamatan VARCHAR(255),
  kelurahan VARCHAR(255),
  kode_pos VARCHAR(32),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  is_delivery_available BOOLEAN NOT NULL DEFAULT FALSE,
  delivery_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
  store_image_url TEXT,
  role VARCHAR(50) NOT NULL DEFAULT 'seller',
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  deletion_status VARCHAR(64),
  deletion_request_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS superadmin (
  id VARCHAR(36) PRIMARY KEY,
  username VARCHAR(255) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS follows (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_follows_user_seller UNIQUE (user_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_user_id ON follows (user_id);
CREATE INDEX IF NOT EXISTS idx_follows_seller_id ON follows (seller_id);

