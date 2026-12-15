-- Repair deployments where user_balances predates withdrawable_balance.
-- Backfill from balance to preserve FinanceModel's legacy fallback semantics.
ALTER TABLE user_balances
  ADD COLUMN IF NOT EXISTS withdrawable_balance DOUBLE PRECISION;

UPDATE user_balances
SET withdrawable_balance = COALESCE(balance, 0)
WHERE withdrawable_balance IS NULL;

ALTER TABLE user_balances
  ALTER COLUMN withdrawable_balance SET DEFAULT 0;

ALTER TABLE user_balances
  ALTER COLUMN withdrawable_balance SET NOT NULL;
