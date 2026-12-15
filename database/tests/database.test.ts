import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMigrationFiles } from '../src/migrate';
import { SEEDERS } from '../src/seed';

test('migration files load in strict ascending order with valid SQL', () => {
  const migrations = loadMigrationFiles();
  assert.equal(migrations.length, 10, 'Expected 10 structured migration files');

  const names = migrations.map((m) => m.name);
  assert.deepEqual(names, [
    '001_core_users_sellers_admins.sql',
    '002_catalog_products_categories.sql',
    '003_promotions_events_flash_discounts.sql',
    '004_commerce_carts_orders_ratings.sql',
    '005_communication_chats_stickers.sql',
    '006_finance_balances_withdrawals.sql',
    '007_system_wilayah_stats_indexes.sql',
    '008_stage1_security_escrow_ledger.sql',
    '009_stage2_disputes_kyc_audit_notifications.sql',
    '010_stage3_hyperlocal_vouchers_loyalty_affiliate_wishlist.sql',
  ]);

  for (const m of migrations) {
    assert.ok(m.sql.trim().length > 0, `${m.name} should not be empty`);
    assert.equal(m.checksum.length, 64, `${m.name} should have a SHA-256 checksum`);
  }
});

test('all core and Stage 1-3 tables are covered by SQL migrations', () => {
  const fullSql = loadMigrationFiles()
    .map((m) => m.sql)
    .join('\n');

  const expectedTables = [
    'users', 'sellers', 'superadmin', 'follows',
    'categories', 'products', 'product_variants',
    'events', 'event_products', 'flash_sales', 'flash_sale_products',
    'store_discounts', 'store_discount_items',
    'carts', 'orders', 'order_items', 'order_details_items', 'order_item_details',
    'ratings', 'rating_replies', 'stickers', 'chats', 'messages',
    'user_balances', 'user_balance_transactions', 'user_withdrawals',
    'seller_balances', 'seller_balance_transactions', 'seller_withdrawals',
    'seller_daily_stats', 'seller_deletion_requests', 'rate_limit_logs', 'system_flags',
    'provinces', 'regencies', 'districts', 'villages',
    // Stage 1
    'escrow_holds', 'ledger_entries', 'platform_commission_rules',
    // Stage 2
    'seller_kyc_submissions', 'disputes', 'dispute_messages', 'admin_audit_logs', 'notifications',
    // Stage 3
    'vouchers', 'voucher_usages', 'loyalty_wallets', 'loyalty_transactions',
    'affiliate_links', 'affiliate_commissions', 'wishlists',
  ];

  for (const table of expectedTables) {
    assert.ok(
      fullSql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `Missing table definition in migrations: ${table}`
    );
  }

  assert.ok(fullSql.includes('DROP COLUMN IF EXISTS user_pin_plain'));
  assert.ok(fullSql.includes('DROP COLUMN IF EXISTS seller_pin_plain'));
});

test('seeder registry is ordered and includes Stage 1-3 seeders', () => {
  assert.equal(SEEDERS.length, 6);
  assert.deepEqual(
    SEEDERS.map((s) => s.name),
    [
      '001_categories',
      '002_system_flags',
      '003_superadmin',
      '004_stickers',
      '005_commission_rules',
      '006_vouchers',
    ]
  );
});
