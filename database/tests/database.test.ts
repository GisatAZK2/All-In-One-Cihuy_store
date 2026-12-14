import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMigrationFiles } from '../src/migrate';
import { SEEDERS } from '../src/seed';

test('migration files load in strict ascending order with valid SQL', () => {
  const migrations = loadMigrationFiles();
  assert.equal(migrations.length, 7, 'Expected 7 structured migration files');

  const names = migrations.map((m) => m.name);
  assert.deepEqual(names, [
    '001_core_users_sellers_admins.sql',
    '002_catalog_products_categories.sql',
    '003_promotions_events_flash_discounts.sql',
    '004_commerce_carts_orders_ratings.sql',
    '005_communication_chats_stickers.sql',
    '006_finance_balances_withdrawals.sql',
    '007_system_wilayah_stats_indexes.sql',
  ]);

  for (const m of migrations) {
    assert.ok(m.sql.includes('CREATE TABLE IF NOT EXISTS'), `${m.name} should use idempotent CREATE TABLE IF NOT EXISTS`);
    assert.equal(m.checksum.length, 64, `${m.name} should have a SHA-256 checksum`);
  }
});

test('all core domain tables are covered by SQL migrations', () => {
  const fullSql = loadMigrationFiles()
    .map((m) => m.sql)
    .join('\n');

  const expectedTables = [
    'users',
    'sellers',
    'superadmin',
    'follows',
    'categories',
    'products',
    'product_variants',
    'events',
    'event_products',
    'flash_sales',
    'flash_sale_products',
    'store_discounts',
    'store_discount_items',
    'carts',
    'orders',
    'order_items',
    'order_details_items',
    'order_item_details',
    'ratings',
    'rating_replies',
    'stickers',
    'chats',
    'messages',
    'user_balances',
    'user_balance_transactions',
    'user_withdrawals',
    'seller_balances',
    'seller_balance_transactions',
    'seller_withdrawals',
    'seller_daily_stats',
    'seller_deletion_requests',
    'rate_limit_logs',
    'system_flags',
    'provinces',
    'regencies',
    'districts',
    'villages',
  ];

  for (const table of expectedTables) {
    assert.ok(
      fullSql.includes(`CREATE TABLE IF NOT EXISTS ${table}`),
      `Missing table definition in migrations: ${table}`
    );
  }
});

test('seeder registry is ordered and non-empty', () => {
  assert.equal(SEEDERS.length, 4);
  assert.deepEqual(
    SEEDERS.map((s) => s.name),
    ['001_categories', '002_system_flags', '003_superadmin', '004_stickers']
  );
});

