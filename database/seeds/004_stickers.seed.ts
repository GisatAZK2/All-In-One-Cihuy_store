import { wasInserted, type SeederModule } from './types';

const DEFAULT_STICKERS = [
  { id: 'stk-cihuy-halo', name: 'Halo Cihuy', image_url: '/Logo-Aplikasi.svg' },
  { id: 'stk-cihuy-makasih', name: 'Terima Kasih', image_url: '/BG-Logo-Aplikasi.svg' },
];

export const stickersSeeder: SeederModule = {
  name: '004_stickers',
  async run({ pool, knex, supabase }) {
    let inserted = 0;
    let skipped = 0;

    if (knex) {
      for (const sticker of DEFAULT_STICKERS) {
        const result = await knex('stickers').insert(sticker).onConflict('id').ignore();
        if (wasInserted(result)) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (pool) {
      for (const sticker of DEFAULT_STICKERS) {
        const res = await pool.query(
          `INSERT INTO stickers (id, name, image_url)
           VALUES ($1, $2, $3)
           ON CONFLICT (id) DO NOTHING`,
          [sticker.id, sticker.name, sticker.image_url]
        );
        if ((res.rowCount || 0) > 0) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (supabase) {
      const { data: existing, error: fetchError } = await supabase.from('stickers').select('id');
      if (fetchError) throw new Error(fetchError.message);

      const existingIds = new Set((existing || []).map((row) => row.id));
      const toInsert = DEFAULT_STICKERS.filter((stk) => !existingIds.has(stk.id));

      if (toInsert.length > 0) {
        const { error: insertError } = await supabase.from('stickers').insert(toInsert);
        if (insertError) throw new Error(insertError.message);
      }

      return { inserted: toInsert.length, skipped: DEFAULT_STICKERS.length - toInsert.length };
    }

    throw new Error('No database connection available.');
  },
};

