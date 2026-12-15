-- 006_finance_balances_withdrawals.sql
-- Buyer and seller balances, ledger transactions, and withdrawal payouts.

CREATE TABLE IF NOT EXISTS user_balances (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL UNIQUE,
  balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  withdrawable_balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  user_pin_hash TEXT,
  user_pin_plain VARCHAR(32),
  bank_code VARCHAR(64),
  account_holder_name VARCHAR(255),
  account_number VARCHAR(128),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_balance_transactions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  type VARCHAR(64) NOT NULL,
  order_id VARCHAR(36),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  signature TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_balance_tx_user_id ON user_balance_transactions (user_id);

CREATE TABLE IF NOT EXISTS user_withdrawals (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  status VARCHAR(64) NOT NULL,
  external_id VARCHAR(255) UNIQUE,
  xendit_disbursement_id VARCHAR(255),
  bank_code VARCHAR(64),
  account_holder_name VARCHAR(255),
  account_number VARCHAR(128),
  idempotency_key VARCHAR(128),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_withdrawals_user_id ON user_withdrawals (user_id);

CREATE TABLE IF NOT EXISTS seller_balances (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL UNIQUE,
  balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  withdrawable_balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  seller_pin_hash TEXT,
  seller_pin_plain VARCHAR(32),
  bank_code VARCHAR(64),
  account_holder_name VARCHAR(255),
  account_number VARCHAR(128),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS seller_balance_transactions (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  type VARCHAR(64) NOT NULL,
  order_id VARCHAR(36),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  signature TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_balance_tx_seller_id ON seller_balance_transactions (seller_id);

CREATE TABLE IF NOT EXISTS seller_withdrawals (
  id VARCHAR(36) PRIMARY KEY,
  seller_id VARCHAR(36) NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  status VARCHAR(64) NOT NULL,
  external_id VARCHAR(255) UNIQUE,
  xendit_disbursement_id VARCHAR(255),
  bank_code VARCHAR(64),
  account_holder_name VARCHAR(255),
  account_number VARCHAR(128),
  idempotency_key VARCHAR(128),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_withdrawals_seller_id ON seller_withdrawals (seller_id);

