import { wasInserted, type SeederModule } from './types';

const DEFAULT_COMMISSION_RULES = [
  {
    id: 'rule-default-platform',
    category_id: null,
    name: 'Tarif Platform Standar UMKM',
    fee_percentage: 2.5,
    flat_fee: 0,
    is_active: true,
  },
  {
    id: 'rule-cat-makanan',
    category_id: 'cat-makanan-minuman',
    name: 'Komisi Kuliner & Minuman Lokal',
    fee_percentage: 2.0,
    flat_fee: 0,
    is_active: true,
  },
  {
    id: 'rule-cat-elektronik',
    category_id: 'cat-elektronik-gadget',
    name: 'Komisi Elektronik & Gadget',
    fee_percentage: 3.0,
    flat_fee: 0,
    is_active: true,
  },
];

export const commissionRulesSeeder: SeederModule = {
  name: '005_commission_rules',
  async run({ pool, knex, supabase }) {
    let inserted = 0;
    let skipped = 0;

    if (knex) {
      for (const rule of DEFAULT_COMMISSION_RULES) {
        const result = await knex('platform_commission_rules').insert(rule).onConflict('id').ignore();
        if (wasInserted(result)) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (pool) {
      for (const rule of DEFAULT_COMMISSION_RULES) {
        const res = await pool.query(
          `INSERT INTO platform_commission_rules (id, category_id, name, fee_percentage, flat_fee, is_active)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO NOTHING`,
          [rule.id, rule.category_id, rule.name, rule.fee_percentage, rule.flat_fee, rule.is_active]
        );
        if ((res.rowCount || 0) > 0) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (supabase) {
      const { data: existing, error } = await supabase
        .from('platform_commission_rules')
        .select('id');
      if (error) throw new Error(error.message);
      const existingIds = new Set((existing || []).map((r) => r.id));
      const toInsert = DEFAULT_COMMISSION_RULES.filter((r) => !existingIds.has(r.id));
      if (toInsert.length > 0) {
        const { error: insertErr } = await supabase.from('platform_commission_rules').insert(toInsert);
        if (insertErr) throw new Error(insertErr.message);
      }
      return { inserted: toInsert.length, skipped: DEFAULT_COMMISSION_RULES.length - toInsert.length };
    }

    throw new Error('No database connection available.');
  },
};

