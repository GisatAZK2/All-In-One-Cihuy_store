import { wasInserted, type SeederModule } from './types';

const now = new Date();
const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);

const DEFAULT_VOUCHERS = [
  {
    id: 'vch-cihuy-lokal',
    code: 'CIHUYLOKAL',
    scope: 'platform',
    seller_id: null,
    title: 'Diskon Dukung UMKM Lokal 10%',
    description: 'Potongan 10% hingga Rp20.000 untuk belanja produk UMKM lokal minimal Rp50.000.',
    discount_type: 'percentage',
    discount_value: 10,
    max_discount: 20000,
    min_purchase: 50000,
    quota_total: 1000,
    quota_used: 0,
    per_user_limit: 3,
    is_active: true,
    start_time: now.toISOString(),
    end_time: nextYear.toISOString(),
  },
  {
    id: 'vch-hemat-15k',
    code: 'HEMAT15K',
    scope: 'platform',
    seller_id: null,
    title: 'Potongan Langsung Rp15.000',
    description: 'Potongan langsung Rp15.000 untuk transaksi minimal Rp100.000.',
    discount_type: 'fixed',
    discount_value: 15000,
    max_discount: 15000,
    min_purchase: 100000,
    quota_total: 500,
    quota_used: 0,
    per_user_limit: 2,
    is_active: true,
    start_time: now.toISOString(),
    end_time: nextYear.toISOString(),
  },
  {
    id: 'vch-ongkir-umkm',
    code: 'ONGKIRUMKM',
    scope: 'platform',
    seller_id: null,
    title: 'Subsidi Ongkir UMKM Rp10.000',
    description: 'Subsidi biaya pengiriman lokal sebesar Rp10.000 minimal belanja Rp35.000.',
    discount_type: 'fixed',
    discount_value: 10000,
    max_discount: 10000,
    min_purchase: 35000,
    quota_total: 1000,
    quota_used: 0,
    per_user_limit: 5,
    is_active: true,
    start_time: now.toISOString(),
    end_time: nextYear.toISOString(),
  },
];

export const vouchersSeeder: SeederModule = {
  name: '006_vouchers',
  async run({ pool, knex, supabase }) {
    let inserted = 0;
    let skipped = 0;

    if (knex) {
      for (const voucher of DEFAULT_VOUCHERS) {
        const result = await knex('vouchers').insert(voucher).onConflict('code').ignore();
        if (wasInserted(result)) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (pool) {
      for (const v of DEFAULT_VOUCHERS) {
        const res = await pool.query(
          `INSERT INTO vouchers (
             id, code, scope, seller_id, title, description, discount_type, discount_value,
             max_discount, min_purchase, quota_total, quota_used, per_user_limit, is_active,
             start_time, end_time
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
           ON CONFLICT (code) DO NOTHING`,
          [
            v.id,
            v.code,
            v.scope,
            v.seller_id,
            v.title,
            v.description,
            v.discount_type,
            v.discount_value,
            v.max_discount,
            v.min_purchase,
            v.quota_total,
            v.quota_used,
            v.per_user_limit,
            v.is_active,
            v.start_time,
            v.end_time,
          ]
        );
        if ((res.rowCount || 0) > 0) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (supabase) {
      const { data: existing, error } = await supabase.from('vouchers').select('code');
      if (error) throw new Error(error.message);
      const existingCodes = new Set((existing || []).map((v) => String(v.code || '').toUpperCase()));
      const toInsert = DEFAULT_VOUCHERS.filter((v) => !existingCodes.has(v.code));
      if (toInsert.length > 0) {
        const { error: insertErr } = await supabase.from('vouchers').insert(toInsert);
        if (insertErr) throw new Error(insertErr.message);
      }
      return { inserted: toInsert.length, skipped: DEFAULT_VOUCHERS.length - toInsert.length };
    }

    throw new Error('No database connection available.');
  },
};

