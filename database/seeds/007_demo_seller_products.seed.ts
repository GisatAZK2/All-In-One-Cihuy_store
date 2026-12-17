import type { SeederModule } from './types';

const DEMO_SELLER = {
  id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a1001',
  email: 'demo.seller@cihuy.test',
  name: 'Pemilik Warung Cihuy Demo',
  business_name: 'Warung Cihuy Demo',
  phone: '081234567890',
  store_name: 'Warung Cihuy Demo',
  store_address: 'Jl. Demo UMKM No. 1',
  provinsi: 'Jawa Barat',
  kabupaten: 'Bandung',
  kecamatan: 'Coblong',
  kelurahan: 'Dago',
  kode_pos: '40135',
  latitude: -6.8841,
  longitude: 107.6131,
  is_delivery_available: true,
  delivery_fee: 5000,
  role: 'seller',
  is_deleted: false,
};

const DEMO_PRODUCTS = [
  {
    id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a2001',
    category_id: '1453c189-4bcb-47ef-921c-5f4cf50bda6f',
    product_name: 'Keripik Pisang Cihuy',
    product_description: 'Keripik pisang renyah buatan Warung Cihuy Demo.',
    product_price: 22000,
    min_price: 22000,
    max_price: 26000,
    stock: 50,
    variants: [
      { id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a3001', variant_name: 'Original', variant_price: 22000, variant_stock: 30 },
      { id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a3002', variant_name: 'Cokelat', variant_price: 26000, variant_stock: 20 },
    ],
  },
  {
    id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a2002',
    category_id: '87aefa55-a9ba-4584-9be4-53742005e34d',
    product_name: 'Nasi Ayam Bakar',
    product_description: 'Nasi hangat dengan ayam bakar dan sambal rumahan.',
    product_price: 28000,
    min_price: 28000,
    max_price: 28000,
    stock: 25,
    variants: [],
  },
  {
    id: 'd7c1e5a4-f1ab-4d8c-9f11-6814454a2003',
    category_id: 'ede016ea-7f96-4ad4-9c7a-0432f66280e9',
    product_name: 'Paket Sayur Segar',
    product_description: 'Paket sayuran segar pilihan untuk kebutuhan harian.',
    product_price: 18000,
    min_price: 18000,
    max_price: 18000,
    stock: 40,
    variants: [],
  },
];

function productRow(product: (typeof DEMO_PRODUCTS)[number], serializeJson = true) {
  const { variants, ...fields } = product;
  return {
    ...fields,
    seller_id: DEMO_SELLER.id,
    seller_name: DEMO_SELLER.store_name,
    seller_email: DEMO_SELLER.email,
    terjual: 0,
    product_image_url: null,
    keywords: serializeJson ? JSON.stringify([fields.product_name]) : [fields.product_name],
    product_data: serializeJson ? JSON.stringify({ is_demo_seed: true }) : { is_demo_seed: true },
  };
}

export const demoSellerProductsSeeder: SeederModule = {
  name: '007_demo_seller_products',
  async run({ knex, pool, supabase }) {
    if (knex) {
      if (!(await knex.schema.hasTable('categories'))) throw new Error('Run database migrations and category seed before demo catalog seed.');
      const categoryIds = [...new Set(DEMO_PRODUCTS.map((product) => product.category_id))];
      const existingCategories = new Set(await knex('categories').whereIn('id', categoryIds).pluck('id'));
      if (existingCategories.size !== categoryIds.length) throw new Error('One or more demo product categories are missing.');

      await knex('sellers').insert(DEMO_SELLER).onConflict('id').merge();
      for (const product of DEMO_PRODUCTS) {
        await knex('products').insert(productRow(product)).onConflict('id').merge();
        for (const variant of product.variants) {
          await knex('product_variants').insert({
            ...variant,
            product_id: product.id,
            seller_id: DEMO_SELLER.id,
            variant_image_url: null,
            variant_data: JSON.stringify({ is_demo_seed: true }),
          }).onConflict('id').merge();
        }
      }
      return { inserted: DEMO_PRODUCTS.length + DEMO_PRODUCTS[0].variants.length + 1, skipped: 0 };
    }

    if (pool) {
      const categoryResult = await pool.query('SELECT id FROM categories WHERE id = ANY($1::varchar[])', [
        [...new Set(DEMO_PRODUCTS.map((product) => product.category_id))],
      ]);
      if (categoryResult.rowCount !== new Set(DEMO_PRODUCTS.map((product) => product.category_id)).size) {
        throw new Error('One or more demo product categories are missing.');
      }
      const sellerColumns = Object.keys(DEMO_SELLER);
      await pool.query(
        `INSERT INTO sellers (${sellerColumns.join(', ')}) VALUES (${sellerColumns.map((_, index) => `$${index + 1}`).join(', ')})
         ON CONFLICT (id) DO UPDATE SET ${sellerColumns.filter((column) => column !== 'id').map((column) => `${column}=EXCLUDED.${column}`).join(', ')}`,
        sellerColumns.map((column) => (DEMO_SELLER as Record<string, unknown>)[column])
      );
      for (const product of DEMO_PRODUCTS) {
        const row = productRow(product, false);
        const columns = Object.keys(row);
        await pool.query(
          `INSERT INTO products (${columns.join(', ')}) VALUES (${columns.map((_, index) => `$${index + 1}`).join(', ')})
           ON CONFLICT (id) DO UPDATE SET ${columns.filter((column) => column !== 'id').map((column) => `${column}=EXCLUDED.${column}`).join(', ')}`,
          columns.map((column) => (row as Record<string, unknown>)[column])
        );
        for (const variant of product.variants) {
          const variantRow = { ...variant, product_id: product.id, seller_id: DEMO_SELLER.id, variant_image_url: null, variant_data: { is_demo_seed: true } };
          const variantColumns = Object.keys(variantRow);
          await pool.query(
            `INSERT INTO product_variants (${variantColumns.join(', ')}) VALUES (${variantColumns.map((_, index) => `$${index + 1}`).join(', ')})
             ON CONFLICT (id) DO UPDATE SET ${variantColumns.filter((column) => column !== 'id').map((column) => `${column}=EXCLUDED.${column}`).join(', ')}`,
            variantColumns.map((column) => (variantRow as Record<string, unknown>)[column])
          );
        }
      }
      return { inserted: DEMO_PRODUCTS.length + DEMO_PRODUCTS[0].variants.length + 1, skipped: 0 };
    }

    if (supabase) {
      const { error: sellerError } = await supabase.from('sellers').upsert(DEMO_SELLER, { onConflict: 'id' });
      if (sellerError) throw new Error(sellerError.message);
      for (const product of DEMO_PRODUCTS) {
        const { error: productError } = await supabase.from('products').upsert(productRow(product, false), { onConflict: 'id' });
        if (productError) throw new Error(productError.message);
        if (product.variants.length) {
          const { error: variantError } = await supabase.from('product_variants').upsert(
            product.variants.map((variant) => ({ ...variant, product_id: product.id, seller_id: DEMO_SELLER.id, variant_data: { is_demo_seed: true } })),
            { onConflict: 'id' }
          );
          if (variantError) throw new Error(variantError.message);
        }
      }
      return { inserted: DEMO_PRODUCTS.length + DEMO_PRODUCTS[0].variants.length + 1, skipped: 0 };
    }

    throw new Error('No database connection available.');
  },
};
