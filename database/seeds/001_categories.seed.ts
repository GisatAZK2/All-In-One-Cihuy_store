import type { SeederModule } from './types';

const DEFAULT_CATEGORIES = [
  {
    id: '1453c189-4bcb-47ef-921c-5f4cf50bda6f',
    name: 'Makanan Ringan',
    description: 'Makanan Ringan',
    image_url: 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/category-images/categories/1756949754-pngtree-hand-drawn-a-bunch-of-delicious-snack-design-elements-image_1085484.jpg',
    created_at: '2025-09-04 01:36:04',
    updated_at: '2025-09-04 01:36:04',
  },
  {
    id: '3c722a24-39f5-4e40-a72b-e110e96e3d80',
    name: 'Buah-Buahan',
    description: 'Buah Buah',
    image_url: 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/category-images/categories/1756949901-pngtree-fresh-fruits-and-vegetables-fruits-png-image_17286075.png',
    created_at: '2025-09-04 01:38:27',
    updated_at: '2025-09-04 01:38:27',
  },
  {
    id: '87aefa55-a9ba-4584-9be4-53742005e34d',
    name: 'Makanan Berat',
    description: 'Makanan Bera',
    image_url: 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/category-images/categories/1756949782-pngtree-chinese-large-pot-dish-hand-painted-material-vector-decoration-png-image_7164451.png',
    created_at: '2025-09-04 01:36:26',
    updated_at: '2025-09-04 01:36:26',
  },
  {
    id: 'e3a340d4-1adf-4633-ad5f-9da1325ed007',
    name: 'Sembako',
    description: 'Ini Sembak',
    image_url: 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/category-images/categories/1756949932-pngtree-a-gamabr-sembako-package-png-image_21038492.png',
    created_at: '2025-09-04 01:38:56',
    updated_at: '2025-09-04 01:38:56',
  },
  {
    id: 'ede016ea-7f96-4ad4-9c7a-0432f66280e9',
    name: 'Sayuran',
    description: 'Ini Sayuran',
    image_url: 'https://hihfiptclwrwuklojdec.supabase.co/storage/v1/object/public/category-images/categories/1756949329-pngtree-healthy-choices-a-medley-of-fresh-vegetables-png-image_17705604.png',
    created_at: '2025-09-04 01:28:54',
    updated_at: '2025-09-04 01:28:54',
  },
];

export const categoriesSeeder: SeederModule = {
  name: '001_categories',
  async run({ pool, knex, supabase }) {
    if (knex) {
      const ids = DEFAULT_CATEGORIES.map((category) => category.id);
      const existingIds = new Set(await knex('categories').whereIn('id', ids).pluck('id'));
      for (const category of DEFAULT_CATEGORIES) {
        await knex('categories').insert(category).onConflict('id').merge([
          'name', 'description', 'image_url', 'created_at', 'updated_at',
        ]);
      }
      return {
        inserted: DEFAULT_CATEGORIES.length - existingIds.size,
        skipped: existingIds.size,
      };
    }

    if (pool) {
      for (const category of DEFAULT_CATEGORIES) {
        await pool.query(
          `INSERT INTO categories (id, name, description, image_url, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             image_url = EXCLUDED.image_url,
             created_at = EXCLUDED.created_at,
             updated_at = EXCLUDED.updated_at`,
          [category.id, category.name, category.description, category.image_url, category.created_at, category.updated_at]
        );
      }
      return { inserted: DEFAULT_CATEGORIES.length, skipped: 0 };
    }

    if (supabase) {
      const { error } = await supabase.from('categories').upsert(DEFAULT_CATEGORIES, { onConflict: 'id' });
      if (error) throw new Error(error.message);
      return { inserted: DEFAULT_CATEGORIES.length, skipped: 0 };
    }

    throw new Error('No database connection available.');
  },
};
