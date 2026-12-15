import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import SkeletonProductCard from '../../../Ui/SkeletonProductCard';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));

function Produk({ title, badge, products, loading, seeAllHref }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white border border-[#DDE5EA] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE5EA] pb-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#24333C] tracking-tight">
              {title}
            </h2>
            {badge ? (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ECF7F3] border border-[#B4D7CD] text-[#0D7A52]">
                {badge}
              </span>
            ) : null}
          </div>
          {seeAllHref ? (
            <Link
              to={seeAllHref}
              className="text-xs font-bold text-[#F47321] hover:underline"
            >
              Lihat Semua →
            </Link>
          ) : null}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: title?.includes('REKOMENDASI') ? 4 : 8 }).map((_, index) => (
              <SkeletonProductCard key={index} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Package className="w-10 h-10 text-[#8EA8C3] mx-auto" />
            <h3 className="text-sm font-bold text-[#24333C]">Tidak Ada Produk Tersedia</h3>
            <p className="text-xs text-[#526470] max-w-sm mx-auto">
              Belum ada produk UMKM yang sesuai pada bagian ini. Jelajahi kategori lain untuk menemukan penawaran terbaik.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-fr">
            {products.map((product) => (
              <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                <ProductDesign product={product} showDistance={true} />
              </Suspense>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function SkeletonSectionProduk({ count = 4 }) {
  if (typeof window === 'undefined') return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: count }).map((_, index) => (
          <SkeletonProductCard key={index} />
        ))}
      </div>
    </div>
  );
}

export default Produk;
