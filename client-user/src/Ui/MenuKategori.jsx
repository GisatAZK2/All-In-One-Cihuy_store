import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Tag } from 'lucide-react';

export const initialCategories = [
  {
    name: 'Buah-Buahan',
    icon: '/assets/ic-kategori/Ic-BuahBuahan.svg',
    category_id: '3c722a24-39f5-4e40-a72b-e110e96e3d80',
  },
  {
    name: 'Sayuran',
    icon: '/assets/ic-kategori/Ic-Sayuran.svg',
    category_id: 'ede016ea-7f96-4ad4-9c7a-0432f66280e9',
  },
  {
    name: 'Sembako',
    icon: '/assets/ic-kategori/Ic-Sembako.svg',
    category_id: 'e3a340d4-1adf-4633-ad5f-9da1325ed007',
  },
  {
    name: 'Makanan Ringan',
    icon: '/assets/ic-kategori/Ic-Snack.svg',
    category_id: '1453c189-4bcb-47ef-921c-5f4cf50bda6f',
  },
  {
    name: 'Makanan Berat',
    icon: '/assets/ic-kategori/Ic-MakananBerat.svg',
    category_id: '87aefa55-a9ba-4584-9be4-53742005e34d',
  },
];

const categorySlug = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function CategoryTile({ category }) {
  const [imageError, setImageError] = useState(false);
  const imageUrl = category.icon;
  const categoryPath = `/kategori/${categorySlug(category.name)}/${category.category_id}?categoryName=${encodeURIComponent(category.name)}`;

  return (
    <Link
      to={categoryPath}
      className="min-h-44 border-r border-b border-[#E7EAED] px-2.5 py-5 flex flex-col items-center justify-start text-center hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
    >
      <span className="w-[76px] h-[76px] flex items-center justify-center shrink-0">
        {imageUrl && !imageError ? (
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="w-full h-full object-contain"
            onError={() => setImageError(true)}
          />
        ) : (
          <Tag className="w-9 h-9 text-[#8EA8C3]" aria-hidden="true" />
        )}
      </span>
      <span className="mt-3 text-sm leading-5 font-medium text-[#24333C]">{category.name}</span>
    </Link>
  );
}

const MenuKategoriUI = ({ categories = initialCategories, loading = false }) => (
  <section id="kategori-bar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 scroll-mt-24">
    <div className="bg-white border border-[#E7EAED]">
      <h2 className="h-[74px] px-6 flex items-center border-b border-[#E7EAED] text-base font-semibold text-[#526470]">
        KATEGORI
      </h2>

      {loading ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="min-h-44 border-r border-b border-[#E7EAED] px-2.5 py-5 flex flex-col items-center gap-4">
              <div className="w-[76px] h-[76px] rounded-full bg-[#F1F4F6] animate-pulse" />
              <div className="h-4 w-20 rounded bg-[#F1F4F6] animate-pulse" />
            </div>
          ))}
        </div>
      ) : categories.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
          {categories.map((category) => (
            <CategoryTile key={category.category_id} category={category} />
          ))}
        </div>
      ) : (
        <p className="px-6 py-10 text-center text-sm text-[#526470]">Kategori belum tersedia.</p>
      )}
    </div>
  </section>
);

export default MenuKategoriUI;
