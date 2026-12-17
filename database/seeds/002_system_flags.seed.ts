import { wasInserted, type SeederModule } from './types';

const DEFAULT_FLAGS = [
  { key: 'maintenance_mode', value: 'false' },
  { key: 'registration_enabled', value: 'true' },
  { key: 'seller_registration_enabled', value: 'true' },
  { key: 'platform_fee_percentage', value: '0' },
];

export const systemFlagsSeeder: SeederModule = {
  name: '002_system_flags',
  async run({ pool, knex, supabase }) {
    let inserted = 0;
    let skipped = 0;

    if (knex) {
      for (const flag of DEFAULT_FLAGS) {
        const result = await knex('system_flags').insert(flag).onConflict('key').ignore();
        if (wasInserted(result)) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (pool) {
      for (const flag of DEFAULT_FLAGS) {
        const res = await pool.query(
          `INSERT INTO system_flags (key, value)
           VALUES ($1, $2)
           ON CONFLICT (key) DO NOTHING`,
          [flag.key, flag.value]
        );
        if ((res.rowCount || 0) > 0) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (supabase) {
      const { data: existing, error: fetchError } = await supabase
        .from('system_flags')
        .select('key');
      if (fetchError) throw new Error(fetchError.message);

      const existingKeys = new Set((existing || []).map((row) => row.key));
      const toInsert = DEFAULT_FLAGS.filter((flag) => !existingKeys.has(flag.key));

      if (toInsert.length > 0) {
        const { error: insertError } = await supabase.from('system_flags').insert(toInsert);
        if (insertError) throw new Error(insertError.message);
      }

      return { inserted: toInsert.length, skipped: DEFAULT_FLAGS.length - toInsert.length };
    }

    throw new Error('No database connection available.');
  },
};

