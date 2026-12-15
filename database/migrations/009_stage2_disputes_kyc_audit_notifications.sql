-- 009_stage2_disputes_kyc_audit_notifications.sql
-- Stage 2: 3-Party Dispute Mediation, Seller KYC & Curation, Admin Audit Logs, Persistent Notifications.

ALTER TABLE sellers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(32) NOT NULL DEFAULT 'unverified';
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS is_verified_umkm BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS suspended_reason TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS nib_number VARCHAR(64);
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS ktp_url TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS nib_url TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS store_photo_url TEXT;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS per_km_fee DOUBLE PRECISION NOT NULL DEFAULT 2500;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS min_delivery_fee DOUBLE PRECISION NOT NULL DEFAULT 5000;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS max_delivery_radius_km DOUBLE PRECISION NOT NULL DEFAULT 15;

CREATE INDEX IF NOT EXISTS idx_sellers_kyc_status ON sellers (kyc_status);
CREATE INDEX IF NOT EXISTS idx_sellers_is_verified_umkm ON sellers (is_verified_umkm);

CREATE TABLE IF NOT EXISTS seller_kyc_submissions (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL,
  owner_name VARCHAR(255) NOT NULL,
  nik VARCHAR(32) NOT NULL,
  nib_number VARCHAR(64),
  ktp_url TEXT,
  nib_url TEXT,
  store_photo_url TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  reviewed_by VARCHAR(36),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_kyc_seller_id ON seller_kyc_submissions (seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_kyc_status ON seller_kyc_submissions (status);

CREATE TABLE IF NOT EXISTS disputes (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL UNIQUE,
  buyer_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36) NOT NULL,
  escrow_id VARCHAR(36),
  reason_category VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  evidence_urls JSONB,
  status VARCHAR(48) NOT NULL DEFAULT 'open',
  seller_response TEXT,
  seller_evidence_urls JSONB,
  proposed_refund_amount DOUBLE PRECISION DEFAULT 0,
  resolved_refund_amount DOUBLE PRECISION DEFAULT 0,
  admin_id VARCHAR(36),
  resolution_notes TEXT,
  chat_id VARCHAR(36),
  seller_deadline TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disputes_buyer_id ON disputes (buyer_id);
CREATE INDEX IF NOT EXISTS idx_disputes_seller_id ON disputes (seller_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes (status);

CREATE TABLE IF NOT EXISTS dispute_messages (
  id VARCHAR(36) PRIMARY KEY,
  dispute_id VARCHAR(36) NOT NULL,
  sender_role VARCHAR(32) NOT NULL,
  sender_id VARCHAR(36) NOT NULL,
  sender_name VARCHAR(255),
  body TEXT NOT NULL,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dispute_messages_dispute_id ON dispute_messages (dispute_id, created_at);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id VARCHAR(36) PRIMARY KEY,
  admin_id VARCHAR(36) NOT NULL,
  admin_email VARCHAR(255),
  action VARCHAR(128) NOT NULL,
  target_type VARCHAR(64) NOT NULL,
  target_id VARCHAR(64),
  summary TEXT,
  metadata JSONB,
  ip_address VARCHAR(128),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_admin_id ON admin_audit_logs (admin_id);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs (created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id VARCHAR(36) PRIMARY KEY,
  recipient_type VARCHAR(32) NOT NULL,
  recipient_id VARCHAR(36) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'system',
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications (recipient_type, recipient_id, is_read, created_at);

