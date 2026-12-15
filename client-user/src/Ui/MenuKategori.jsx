import { Link, useLocation } from 'react-router-dom';
import { Award, Package, Sparkles, Tag } from 'lucide-react';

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

const MenuKategoriUI = ({
  categories = initialCategories,
  loading,
  onCategoryClick,
}) => {
  const location = useLocation();
  const isAllActive = location.pathname === '/home' || location.pathname === '/';

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 w-28 rounded-xl bg-white border border-[#DDE5EA] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section id="kategori-bar" className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      {/* Combined Horizontal Filter & Quick-Access Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2">
        {/* Category Filter Pills */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5">
          <Link
            to="/home?sort=Terdekat"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold border transition-colors whitespace-nowrap ${
              isAllActive
                ? 'bg-[#24333C] border-[#24333C] text-[#FFEEB3]'
                : 'bg-white border-[#DCE3E9] text-[#24333C] hover:border-[#24333C]'
            }`}
          >
            <Tag className="w-3 h-3" />
            <span>Semua Produk</span>
          </Link>

          {categories.map((category) => (
            <button
              key={category.category_id}
              type="button"
              onClick={() => onCategoryClick(category.category_id, category.name)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-[11px] font-medium bg-white border border-[#DCE3E9] text-[#24333C] hover:bg-[#FFEEB3] hover:border-[#24333C] transition-colors cursor-pointer whitespace-nowrap"
            >
              {category.icon ? (
                <img
                  src={category.icon}
                  alt=""
                  className="w-3.5 h-3.5 object-contain shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : null}
              <span>{category.name}</span>
            </button>
          ))}
        </div>

        {/* Quick Access Action Strip */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
          <Link
            to="/Trending"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-white border border-[#DCE3E9] text-[#24333C] hover:border-[#24333C] transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[#F47321]" />
            <span>Trending →</span>
          </Link>
          <Link
            to="/loyalty"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-white border border-[#DCE3E9] text-[#24333C] hover:border-[#24333C] transition-colors whitespace-nowrap"
          >
            <Award className="w-3 h-3 text-[#0D7A52]" />
            <span>Loyalty &amp; Afiliasi</span>
          </Link>
          <Link
            to="/StatusPesanan"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[7px] text-[11px] font-semibold bg-[#24333C] border border-[#24333C] text-white hover:bg-[#1B272E] transition-colors whitespace-nowrap"
          >
            <Package className="w-3 h-3 text-[#FFEEB3]" />
            <span>Status Pesanan</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default MenuKategoriUI;
