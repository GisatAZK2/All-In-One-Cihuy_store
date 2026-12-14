import type { SeederModule } from './types';

const DEFAULT_CATEGORIES = [
  {
    id: 'cat-makanan-minuman',
    name: 'Makanan & Minuman',
    description: 'Kuliner lokal, jajanan, dan minuman segar UMKM sekitar.',
    image_url: '/assets/ic-kategori/makanan.png',
  },
  {
    id: 'cat-fashion-pakaian',
    name: 'Fashion & Pakaian',
    description: 'Pakaian pria, wanita, dan aksesoris harian.',
    image_url: '/assets/ic-kategori/fashion.png',
  },
  {
    id: 'cat-elektronik-gadget',
    name: 'Elektronik & Gadget',
    description: 'Perangkat elektronik, aksesoris HP, dan perlengkapan kerja.',
    image_url: '/assets/ic-kategori/elektronik.png',
  },
  {
    id: 'cat-kesehatan-kecantikan',
    name: 'Kesehatan & Kecantikan',
    description: 'Skincare, perawatan tubuh, dan kebutuhan kesehatan.',
    image_url: '/assets/ic-kategori/kesehatan.png',
  },
  {
    id: 'cat-rumah-tangga',
    name: 'Rumah Tangga',
    description: 'Perlengkapan dapur, dekorasi, dan kebutuhan rumah harian.',
    image_url: '/assets/ic-kategori/rumah.png',
  },
  {
    id: 'cat-hobi-olahraga',
    name: 'Hobi & Olahraga',
    description: 'Peralatan olahraga, koleksi hobi, dan aktivitas luar ruang.',
    image_url: '/assets/ic-kategori/olahraga.png',
  },
];

export const categoriesSeeder: SeederModule = {
  name: '001_categories',
  async run({ pool, supabase }) {
    let inserted = 0;
    let skipped = 0;

    if (pool) {
      for (const category of DEFAULT_CATEGORIES) {
        const res = await pool.query(
          `INSERT INTO categories (id, name, description, image_url)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [category.id, category.name, category.description, category.image_url]
        );
        if ((res.rowCount || 0) > 0) inserted += 1;
        else skipped += 1;
      }
      return { inserted, skipped };
    }

    if (supabase) {
      const { data: existing, error: fetchError } = await supabase
        .from('categories')
        .select('id, name');
      if (fetchError) throw new Error(fetchError.message);

      const existingIds = new Set((existing || []).map((row) => row.id));
      const existingNames = new Set((existing || []).map((row) => String(row.name || '').toLowerCase()));

      const toInsert = DEFAULT_CATEGORIES.filter(
        (cat) => !existingIds.has(cat.id) && !existingNames.has(cat.name.toLowerCase())
      );

      if (toInsert.length > 0) {
        const { error: insertError } = await supabase.from('categories').insert(toInsert);
        if (insertError) throw new Error(insertError.message);
      }

      return { inserted: toInsert.length, skipped: DEFAULT_CATEGORIES.length - toInsert.length };
    }

    throw new Error('No database connection available (set DATABASE_URL or SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).');
  },
};

