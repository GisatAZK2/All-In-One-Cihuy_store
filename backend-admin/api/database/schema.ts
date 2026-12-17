const { getKnex, getProviderName } = require('./provider');

async function createTableIfMissing(knex, tableName, builder) {
  const exists = await knex.schema.hasTable(tableName);
  if (!exists) {
    await knex.schema.createTable(tableName, builder);
  }
}

async function createIndexSafe(knex, tableName, columns, indexName) {
  try {
    await knex.schema.alterTable(tableName, (table) => {
      table.index(columns, indexName);
    });
  } catch {
    // Ignore if index already exists on dialect
  }
}

async function ensureSchema(knex = getKnex()) {
  const provider = getProviderName();
  const useJsonColumn = provider === 'postgres';

  await createTableIfMissing(knex, 'users', (t) => {
    t.string('id', 36).primary();
    t.string('email', 255).notNullable().unique();
    t.string('username', 255);
    t.text('password');
    t.string('otp_code', 32);
    t.timestamp('otp_expires_at');
    t.boolean('verified').defaultTo(false);
    t.text('avatar');
    t.string('google_id', 255);
    t.string('nama_penerima', 255);
    t.string('no_telepon', 64);
    t.text('alamat_lengkap');
    t.string('provinsi', 255);
    t.string('kota_kabupaten', 255);
    t.string('kecamatan', 255);
    t.string('kelurahan', 255);
    t.string('kode_pos', 32);
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'sellers', (t) => {
    t.string('id', 36).primary();
    t.string('email', 255).notNullable().unique();
    t.string('name', 255);
    t.string('business_name', 255);
    t.string('phone', 64);
    t.string('store_name', 255);
    t.text('store_address');
    t.string('provinsi', 255);
    t.string('kabupaten', 255);
    t.string('kecamatan', 255);
    t.string('kelurahan', 255);
    t.string('kode_pos', 32);
    t.double('latitude');
    t.double('longitude');
    t.boolean('is_delivery_available').defaultTo(false);
    t.double('delivery_fee').defaultTo(0);
    t.text('store_image_url');
    t.string('role', 50).defaultTo('seller');
    t.boolean('is_deleted').defaultTo(false);
    t.string('deletion_status', 64);
    t.timestamp('deletion_request_date');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'superadmin', (t) => {
    t.string('id', 36).primary();
    t.string('username', 255).notNullable().unique();
    t.string('email', 255).notNullable().unique();
    t.text('password').notNullable();
    t.string('role', 50).defaultTo('admin');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'categories', (t) => {
    t.string('id', 36).primary();
    t.string('name', 255).notNullable();
    t.text('description');
    t.text('image_url');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'products', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).index();
    t.string('category_id', 36).index();
    t.string('seller_name', 255);
    t.string('seller_email', 255);
    t.string('product_name', 255).notNullable();
    t.text('product_description');
    t.double('product_price').notNullable().defaultTo(0);
    t.double('min_price').defaultTo(0);
    t.double('max_price').defaultTo(0);
    t.integer('stock').notNullable().defaultTo(0);
    t.integer('terjual').notNullable().defaultTo(0);
    t.text('product_image_url');
    if (useJsonColumn) t.jsonb('keywords');
    else t.text('keywords');
    if (useJsonColumn) t.jsonb('product_data');
    else t.text('product_data');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'product_variants', (t) => {
    t.string('id', 36).primary();
    t.string('product_id', 36).notNullable().index();
    t.string('seller_id', 36).index();
    t.string('variant_name', 255).notNullable();
    t.double('variant_price').notNullable().defaultTo(0);
    t.integer('variant_stock').notNullable().defaultTo(0);
    t.text('variant_image_url');
    if (useJsonColumn) t.jsonb('variant_data');
    else t.text('variant_data');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'events', (t) => {
    t.string('id', 36).primary();
    t.string('title', 255).notNullable();
    t.text('description');
    t.text('banner_url');
    t.timestamp('start_time').notNullable();
    t.timestamp('end_time').notNullable();
    if (useJsonColumn) {
      t.jsonb('categories');
      t.jsonb('rules');
    } else {
      t.text('categories');
      t.text('rules');
    }
    t.integer('min_stock');
    t.double('min_discount');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'event_products', (t) => {
    t.string('id', 36).primary();
    t.string('event_id', 36).notNullable().index();
    t.string('seller_id', 36).index();
    t.string('product_id', 36).notNullable().index();
    t.string('variant_id', 36);
    t.integer('event_stock').notNullable().defaultTo(0);
    t.double('event_discount').notNullable().defaultTo(0);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'flash_sales', (t) => {
    t.string('id', 36).primary();
    t.string('name', 255);
    t.string('product_id', 36);
    t.double('discount_percentage');
    t.integer('flash_stock');
    t.timestamp('start_time').notNullable();
    t.timestamp('end_time').notNullable();
    t.string('timezone', 64);
    t.string('status', 32).defaultTo('active');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'flash_sale_products', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).index();
    t.string('flash_sale_id', 36).notNullable().index();
    t.string('product_id', 36).notNullable().index();
    t.string('variant_id', 36);
    t.integer('flash_stock').notNullable().defaultTo(0);
    t.double('discount_percentage').notNullable().defaultTo(0);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'store_discounts', (t) => {
    t.string('id', 36).primary();
    t.string('store_id', 36).notNullable().index();
    t.string('name', 255);
    t.double('percentage');
    t.timestamp('start_time').notNullable();
    t.timestamp('end_time').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'store_discount_items', (t) => {
    t.string('id', 36).primary();
    t.string('discount_id', 36).notNullable().index();
    t.string('product_id', 36).notNullable().index();
    t.string('variant_id', 36);
    t.integer('stock').notNullable().defaultTo(0);
    t.double('discount_percentage').notNullable().defaultTo(0);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'carts', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().unique();
    if (useJsonColumn) t.jsonb('items');
    else t.text('items');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'orders', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('seller_id', 36).index();
    t.double('total_price').notNullable().defaultTo(0);
    t.double('delivery_fee').notNullable().defaultTo(0);
    t.double('shipping_cost');
    t.string('status', 64).notNullable().defaultTo('pending').index();
    t.string('pickup_method', 32).notNullable().defaultTo('diambil');
    t.string('payment_method', 32).notNullable().defaultTo('cod');
    t.string('payment_status', 32).defaultTo('pending');
    t.string('payment_channel', 64);
    t.string('payment_id', 255);
    t.text('payment_url');
    t.text('payment_data');
    t.timestamp('payment_expiry');
    t.timestamp('confirm_deadline');
    t.timestamp('pickup_deadline');
    t.timestamp('delivery_deadline');
    t.timestamp('confirm_by_buyers_deadline');
    t.timestamp('rating_deadline');
    t.text('cancel_reason');
    t.boolean('refund_requested').defaultTo(false);
    t.string('refund_status', 64);
    t.string('escrow_status', 32).defaultTo('pending');
    t.timestamp('refunded_at');
    if (useJsonColumn) {
      t.jsonb('buyer_address');
      t.jsonb('seller_address');
    } else {
      t.text('buyer_address');
      t.text('seller_address');
    }
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'order_items', (t) => {
    t.string('id', 36).primary();
    t.string('order_id', 36).notNullable().index();
    t.string('product_id', 36).notNullable().index();
    t.string('variant_id', 36);
    t.integer('quantity').notNullable().defaultTo(1);
    t.double('price_per_item').notNullable().defaultTo(0);
    if (useJsonColumn) t.jsonb('discount_source');
    else t.text('discount_source');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  const orderDetailsBuilder = (t) => {
    t.string('id', 36).primary();
    t.string('order_id', 36).notNullable().index();
    t.string('order_item_id', 36);
    t.string('product_id', 36).notNullable();
    t.string('product_name', 255);
    t.double('product_price');
    t.double('final_price');
    t.double('discount_percentage').defaultTo(0);
    t.text('product_image_url');
    t.string('variant_id', 36);
    t.string('variant_name', 255);
    t.double('variant_price');
    t.double('variant_final_price');
    t.double('variant_discount_percentage').defaultTo(0);
    t.text('variant_image_url');
    t.integer('quantity').defaultTo(1);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  };

  await createTableIfMissing(knex, 'order_details_items', orderDetailsBuilder);
  await createTableIfMissing(knex, 'order_item_details', orderDetailsBuilder);

  await createTableIfMissing(knex, 'ratings', (t) => {
    t.string('id', 36).primary();
    t.string('order_id', 36).index();
    t.string('order_item_id', 36).index();
    t.string('product_id', 36).notNullable().index();
    t.string('variant_id', 36);
    t.string('user_id', 36).notNullable().index();
    t.double('rating').notNullable();
    t.text('review_text');
    if (useJsonColumn) {
      t.jsonb('review_images');
      t.jsonb('product_snapshot');
    } else {
      t.text('review_images');
      t.text('product_snapshot');
    }
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'rating_replies', (t) => {
    t.string('id', 36).primary();
    t.string('rating_id', 36).notNullable().unique();
    t.string('seller_id', 36).notNullable().index();
    t.text('reply_text').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'follows', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('seller_id', 36).notNullable().index();
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.unique(['user_id', 'seller_id']);
  });

  await createTableIfMissing(knex, 'stickers', (t) => {
    t.string('id', 36).primary();
    t.string('name', 255).notNullable();
    t.text('image_url').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'chats', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('seller_id', 36).index();
    t.string('admin_id', 36);
    t.string('type', 32).notNullable().defaultTo('seller');
    t.integer('queue_number');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'messages', (t) => {
    t.string('id', 36).primary();
    t.string('chat_id', 36).notNullable().index();
    t.string('sender_type', 32).notNullable();
    t.string('sender_id', 36).notNullable();
    t.text('body').notNullable();
    t.string('type', 32).notNullable().defaultTo('text');
    if (useJsonColumn) t.jsonb('meta');
    else t.text('meta');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'user_balances', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().unique();
    t.double('balance').notNullable().defaultTo(0);
    t.double('withdrawable_balance').notNullable().defaultTo(0);
    t.text('user_pin_hash');
    t.string('bank_code', 64);
    t.string('account_holder_name', 255);
    t.string('account_number', 128);
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'user_balance_transactions', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.double('amount').notNullable();
    t.string('type', 64).notNullable();
    t.string('order_id', 36);
    t.timestamp('timestamp').defaultTo(knex.fn.now());
    t.text('signature');
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'user_withdrawals', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.double('amount').notNullable();
    t.string('status', 64).notNullable();
    t.string('external_id', 255).unique();
    t.string('provider_disbursement_id', 255);
    t.string('bank_code', 64);
    t.string('account_holder_name', 255);
    t.string('account_number', 128);
    t.string('idempotency_key', 128);
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'seller_balances', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().unique();
    t.double('balance').notNullable().defaultTo(0);
    t.double('withdrawable_balance').notNullable().defaultTo(0);
    t.text('seller_pin_hash');
    t.string('bank_code', 64);
    t.string('account_holder_name', 255);
    t.string('account_number', 128);
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'seller_balance_transactions', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().index();
    t.double('amount').notNullable();
    t.string('type', 64).notNullable();
    t.string('order_id', 36);
    t.timestamp('timestamp').defaultTo(knex.fn.now());
    t.text('signature');
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'seller_withdrawals', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().index();
    t.double('amount').notNullable();
    t.string('status', 64).notNullable();
    t.string('external_id', 255).unique();
    t.string('provider_disbursement_id', 255);
    t.string('bank_code', 64);
    t.string('account_holder_name', 255);
    t.string('account_number', 128);
    t.string('idempotency_key', 128);
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'seller_daily_stats', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().index();
    t.string('date', 32).notNullable();
    t.integer('orders_count').defaultTo(0);
    t.integer('new_customers_count').defaultTo(0);
    t.double('total_sales').defaultTo(0);
    t.unique(['seller_id', 'date']);
  });

  await createTableIfMissing(knex, 'seller_deletion_requests', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().index();
    t.text('reason');
    t.string('status', 64).defaultTo('pending');
    t.text('admin_notes');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'rate_limit_logs', (t) => {
    t.string('id', 36).primary();
    t.string('ip_address', 128).notNullable();
    t.string('endpoint', 255).notNullable();
    t.text('user_agent');
    t.string('email', 255);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'system_flags', (t) => {
    t.string('key', 255).primary();
    t.text('value');
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'provinces', (t) => {
    t.string('id', 32).primary();
    t.string('name', 255).notNullable();
  });

  await createTableIfMissing(knex, 'regencies', (t) => {
    t.string('id', 32).primary();
    t.string('province_id', 32);
    t.string('name', 255).notNullable();
  });

  await createTableIfMissing(knex, 'districts', (t) => {
    t.string('id', 32).primary();
    t.string('regency_id', 32);
    t.string('name', 255).notNullable();
  });

  await createTableIfMissing(knex, 'villages', (t) => {
    t.string('id', 32).primary();
    t.string('district_id', 32);
    t.string('name', 255).notNullable();
  });

  // Composite indexes ported from Service-Chat Go setupDatabaseOptimizations + core lookup paths
  await createIndexSafe(knex, 'messages', ['chat_id', 'created_at'], 'idx_messages_chat_id_created_at');
  await createIndexSafe(knex, 'chats', ['user_id', 'seller_id'], 'idx_chats_user_seller');
  await createIndexSafe(knex, 'rate_limit_logs', ['ip_address', 'endpoint', 'created_at'], 'idx_rate_limit_lookup');

  // === Stage 1-3 Tables (Escrow Ledger, Disputes, KYC, Audit Logs, Notifications, Vouchers, Loyalty, Affiliate, Wishlist) ===
  await createTableIfMissing(knex, 'escrow_holds', (t) => {
    t.string('id', 36).primary();
    t.string('order_id', 36).notNullable().unique();
    t.string('buyer_id', 36).notNullable().index();
    t.string('seller_id', 36).notNullable().index();
    t.double('gross_amount').notNullable().defaultTo(0);
    t.double('platform_fee').notNullable().defaultTo(0);
    t.double('net_seller_amount').notNullable().defaultTo(0);
    t.string('status', 32).notNullable().defaultTo('held').index();
    t.text('frozen_reason');
    t.timestamp('released_at');
    t.timestamp('refunded_at');
    t.string('idempotency_key', 128).unique();
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'ledger_entries', (t) => {
    t.string('id', 36).primary();
    t.string('journal_id', 36).notNullable().index();
    t.string('account_type', 64).notNullable();
    t.string('owner_id', 36).notNullable().index();
    t.string('order_id', 36).index();
    t.string('entry_type', 16).notNullable();
    t.double('amount').notNullable();
    t.double('balance_after');
    t.text('description');
    t.string('idempotency_key', 128);
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'platform_commission_rules', (t) => {
    t.string('id', 36).primary();
    t.string('category_id', 36).unique();
    t.string('name', 128).notNullable();
    t.double('fee_percentage').notNullable().defaultTo(2.5);
    t.double('flat_fee').notNullable().defaultTo(0);
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'seller_kyc_submissions', (t) => {
    t.string('id', 36).primary();
    t.string('seller_id', 36).notNullable().index();
    t.string('owner_name', 255).notNullable();
    t.string('nik', 32).notNullable();
    t.string('nib_number', 64);
    t.text('ktp_url');
    t.text('nib_url');
    t.text('store_photo_url');
    t.string('status', 32).notNullable().defaultTo('pending').index();
    t.text('admin_notes');
    t.string('reviewed_by', 36);
    t.timestamp('reviewed_at');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'disputes', (t) => {
    t.string('id', 36).primary();
    t.string('order_id', 36).notNullable().unique();
    t.string('buyer_id', 36).notNullable().index();
    t.string('seller_id', 36).notNullable().index();
    t.string('escrow_id', 36);
    t.string('reason_category', 64).notNullable();
    t.text('description').notNullable();
    if (useJsonColumn) t.jsonb('evidence_urls');
    else t.text('evidence_urls');
    t.string('status', 48).notNullable().defaultTo('open').index();
    t.text('seller_response');
    if (useJsonColumn) t.jsonb('seller_evidence_urls');
    else t.text('seller_evidence_urls');
    t.double('proposed_refund_amount').defaultTo(0);
    t.double('resolved_refund_amount').defaultTo(0);
    t.string('admin_id', 36);
    t.text('resolution_notes');
    t.string('chat_id', 36);
    t.timestamp('seller_deadline');
    t.timestamp('resolved_at');
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'dispute_messages', (t) => {
    t.string('id', 36).primary();
    t.string('dispute_id', 36).notNullable().index();
    t.string('sender_role', 32).notNullable();
    t.string('sender_id', 36).notNullable();
    t.string('sender_name', 255);
    t.text('body').notNullable();
    t.text('attachment_url');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'admin_audit_logs', (t) => {
    t.string('id', 36).primary();
    t.string('admin_id', 36).notNullable().index();
    t.string('admin_email', 255);
    t.string('action', 128).notNullable();
    t.string('target_type', 64).notNullable();
    t.string('target_id', 64);
    t.text('summary');
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.string('ip_address', 128);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'notifications', (t) => {
    t.string('id', 36).primary();
    t.string('recipient_type', 32).notNullable();
    t.string('recipient_id', 36).notNullable();
    t.string('title', 255).notNullable();
    t.text('message').notNullable();
    t.string('category', 64).notNullable().defaultTo('system');
    t.text('link_url');
    t.boolean('is_read').notNullable().defaultTo(false);
    if (useJsonColumn) t.jsonb('metadata');
    else t.text('metadata');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'vouchers', (t) => {
    t.string('id', 36).primary();
    t.string('code', 64).notNullable().unique();
    t.string('scope', 32).notNullable().defaultTo('platform');
    t.string('seller_id', 36).index();
    t.string('title', 255).notNullable();
    t.text('description');
    t.string('discount_type', 32).notNullable().defaultTo('fixed');
    t.double('discount_value').notNullable().defaultTo(0);
    t.double('max_discount');
    t.double('min_purchase').notNullable().defaultTo(0);
    t.integer('quota_total').notNullable().defaultTo(100);
    t.integer('quota_used').notNullable().defaultTo(0);
    t.integer('per_user_limit').notNullable().defaultTo(1);
    t.boolean('is_active').notNullable().defaultTo(true);
    t.timestamp('start_time').notNullable();
    t.timestamp('end_time').notNullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'voucher_usages', (t) => {
    t.string('id', 36).primary();
    t.string('voucher_id', 36).notNullable().index();
    t.string('user_id', 36).notNullable().index();
    t.string('order_id', 36);
    t.double('discount_amount').notNullable().defaultTo(0);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'loyalty_wallets', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().unique();
    t.integer('coins_balance').notNullable().defaultTo(0);
    t.integer('lifetime_earned').notNullable().defaultTo(0);
    t.string('tier', 32).notNullable().defaultTo('bronze');
    t.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'loyalty_transactions', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('order_id', 36);
    t.string('type', 32).notNullable();
    t.integer('coins').notNullable();
    t.text('description');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'affiliate_links', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('product_id', 36).notNullable();
    t.string('seller_id', 36);
    t.string('code', 64).notNullable().unique();
    t.double('commission_rate').notNullable().defaultTo(5);
    t.integer('clicks_count').notNullable().defaultTo(0);
    t.integer('conversions_count').notNullable().defaultTo(0);
    t.double('total_commission').notNullable().defaultTo(0);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'affiliate_commissions', (t) => {
    t.string('id', 36).primary();
    t.string('affiliate_link_id', 36).notNullable();
    t.string('affiliate_user_id', 36).notNullable().index();
    t.string('order_id', 36).notNullable();
    t.double('order_amount').notNullable().defaultTo(0);
    t.double('commission_amount').notNullable().defaultTo(0);
    t.string('status', 32).notNullable().defaultTo('pending');
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  await createTableIfMissing(knex, 'wishlists', (t) => {
    t.string('id', 36).primary();
    t.string('user_id', 36).notNullable().index();
    t.string('product_id', 36).notNullable();
    t.string('variant_id', 36);
    t.timestamp('created_at').defaultTo(knex.fn.now());
  });

  // Safe incremental columns for sellers & orders on local SQL providers
  const addColumnIfMissing = async (tableName: string, column: string, cb: (t: any) => void) => {
    const has = await knex.schema.hasColumn(tableName, column);
    if (!has) {
      await knex.schema.alterTable(tableName, cb);
    }
  };
  for (const tableName of ['user_withdrawals', 'seller_withdrawals']) {
    const hasLegacyProviderColumn = await knex.schema.hasColumn(tableName, 'xendit_disbursement_id');
    const hasProviderColumn = await knex.schema.hasColumn(tableName, 'provider_disbursement_id');
    if (hasLegacyProviderColumn && !hasProviderColumn) {
      await knex.schema.alterTable(tableName, (table) => table.renameColumn('xendit_disbursement_id', 'provider_disbursement_id'));
    } else if (!hasProviderColumn) {
      await addColumnIfMissing(tableName, 'provider_disbursement_id', (table) => table.string('provider_disbursement_id', 255));
    }
  }
  await addColumnIfMissing('sellers', 'kyc_status', (t) => t.string('kyc_status', 32).defaultTo('unverified'));
  await addColumnIfMissing('sellers', 'is_verified_umkm', (t) => t.boolean('is_verified_umkm').defaultTo(false));
  await addColumnIfMissing('sellers', 'is_suspended', (t) => t.boolean('is_suspended').defaultTo(false));
  await addColumnIfMissing('sellers', 'suspended_reason', (t) => t.text('suspended_reason'));
  await addColumnIfMissing('sellers', 'suspended_at', (t) => t.timestamp('suspended_at'));
  await addColumnIfMissing('sellers', 'verified_at', (t) => t.timestamp('verified_at'));
  await addColumnIfMissing('sellers', 'nib_number', (t) => t.string('nib_number', 64));
  await addColumnIfMissing('sellers', 'ktp_url', (t) => t.text('ktp_url'));
  await addColumnIfMissing('sellers', 'nib_url', (t) => t.text('nib_url'));
  await addColumnIfMissing('sellers', 'store_photo_url', (t) => t.text('store_photo_url'));
  await addColumnIfMissing('sellers', 'per_km_fee', (t) => t.double('per_km_fee').defaultTo(2500));
  await addColumnIfMissing('sellers', 'min_delivery_fee', (t) => t.double('min_delivery_fee').defaultTo(5000));
  await addColumnIfMissing('sellers', 'max_delivery_radius_km', (t) => t.double('max_delivery_radius_km').defaultTo(15));

  await addColumnIfMissing('orders', 'voucher_code', (t) => t.string('voucher_code', 64));
  await addColumnIfMissing('orders', 'voucher_discount', (t) => t.double('voucher_discount').defaultTo(0));
  await addColumnIfMissing('orders', 'loyalty_coins_used', (t) => t.integer('loyalty_coins_used').defaultTo(0));
  await addColumnIfMissing('orders', 'loyalty_discount', (t) => t.double('loyalty_discount').defaultTo(0));
  await addColumnIfMissing('orders', 'affiliate_code', (t) => t.string('affiliate_code', 64));
  await addColumnIfMissing('orders', 'pickup_qr_token', (t) => t.string('pickup_qr_token', 128));
  await addColumnIfMissing('orders', 'delivery_proof_url', (t) => t.text('delivery_proof_url'));
  await addColumnIfMissing('orders', 'delivery_confirmed_at', (t) => t.timestamp('delivery_confirmed_at'));
  await addColumnIfMissing('orders', 'distance_km', (t) => t.double('distance_km'));
  await addColumnIfMissing('orders', 'escrow_status', (t) => t.string('escrow_status', 32).defaultTo('pending'));
  await addColumnIfMissing('orders', 'payment_data', (t) => t.text('payment_data'));

  await addColumnIfMissing('user_balances', 'withdrawable_balance', (t) => t.double('withdrawable_balance'));
  await knex('user_balances')
    .whereNull('withdrawable_balance')
    .update({ withdrawable_balance: knex.ref('balance') });
}

module.exports = { ensureSchema };
