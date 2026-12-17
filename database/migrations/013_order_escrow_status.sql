-- Track whether order proceeds are awaiting payment, held in escrow, released, or refunded.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS escrow_status VARCHAR(32) DEFAULT 'pending';
