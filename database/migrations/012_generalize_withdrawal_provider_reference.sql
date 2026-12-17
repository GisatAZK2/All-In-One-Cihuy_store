-- Remove the old provider-specific naming from withdrawal references.
DO $$
DECLARE
  target_table TEXT;
BEGIN
  FOREACH target_table IN ARRAY ARRAY['user_withdrawals', 'seller_withdrawals'] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND information_schema.columns.table_name = target_table
        AND column_name = 'xendit_disbursement_id'
    ) AND NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND information_schema.columns.table_name = target_table
        AND column_name = 'provider_disbursement_id'
    ) THEN
      EXECUTE format('ALTER TABLE %I RENAME COLUMN xendit_disbursement_id TO provider_disbursement_id', target_table);
    END IF;
  END LOOP;
END $$;
