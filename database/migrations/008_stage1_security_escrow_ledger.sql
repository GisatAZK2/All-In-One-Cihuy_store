-- 008_stage1_security_escrow_ledger.sql
-- Stage 1: Remove plaintext PIN columns, add Double-Entry Escrow Ledger & Platform Commission Rules.

ALTER TABLE user_balances DROP COLUMN IF EXISTS user_pin_plain;
ALTER TABLE seller_balances DROP COLUMN IF EXISTS seller_pin_plain;

CREATE TABLE IF NOT EXISTS escrow_holds (
  id VARCHAR(36) PRIMARY KEY,
  order_id VARCHAR(36) NOT NULL UNIQUE,
  buyer_id VARCHAR(36) NOT NULL,
  seller_id VARCHAR(36) NOT NULL,
  gross_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  platform_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
  net_seller_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
  status VARCHAR(32) NOT NULL DEFAULT 'held',
  frozen_reason TEXT,
  released_at TIMESTAMPTZ,
  refunded_at TIMESTAMPTZ,
  idempotency_key VARCHAR(128) UNIQUE,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_escrow_holds_buyer_id ON escrow_holds (buyer_id);
CREATE INDEX IF NOT EXISTS idx_escrow_holds_seller_id ON escrow_holds (seller_id);
CREATE INDEX IF NOT EXISTS idx_escrow_holds_status ON escrow_holds (status);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id VARCHAR(36) PRIMARY KEY,
  journal_id VARCHAR(36) NOT NULL,
  account_type VARCHAR(64) NOT NULL,
  owner_id VARCHAR(36) NOT NULL,
  order_id VARCHAR(36),
  entry_type VARCHAR(16) NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  balance_after DOUBLE PRECISION,
  description TEXT,
  idempotency_key VARCHAR(128),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ledger_entries_journal_id ON ledger_entries (journal_id);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_owner_account ON ledger_entries (owner_id, account_type);
CREATE INDEX IF NOT EXISTS idx_ledger_entries_order_id ON ledger_entries (order_id);

CREATE TABLE IF NOT EXISTS platform_commission_rules (
  id VARCHAR(36) PRIMARY KEY,
  category_id VARCHAR(36) UNIQUE,
  name VARCHAR(128) NOT NULL,
  fee_percentage DOUBLE PRECISION NOT NULL DEFAULT 2.5,
  flat_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

