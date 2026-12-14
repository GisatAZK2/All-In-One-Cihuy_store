import React, { Suspense, lazy } from 'react';
import SkeletonProductCard from '../../../Ui/SkeletonProductCard';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));

function Produk({ title, products, loading }) {

  return (
    <div className="px-4 sm:px-6 md:px-8 py-6">
      {loading ? (
        <SkeletonSectionProduk title={title} count={title === 'REKOMENDASI UNTUK KAMU' ? 6 : 8} />
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 sm:py-16 text-center">
          <img
            src="/assets/icon/Ic-NoKategori.svg"
            alt="Empty Box Icon"
            className="w-12 h-12 sm:w-14 sm:h-14 text-gray-400 mb-3"
          />
          <h2 className="text-sm sm:text-base font-inter font-semibold text-gray-800 mb-2">
            Tidak Ada Produk yang Tersedia
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 max-w-sm mb-4">
            Maaf, sepertinya belum ada produk yang tersedia. Jelajahi halaman lain untuk menemukan penawaran menarik!
          </p>
        </div>
      ) : (
        <>
          <div className="sticky mb-20 top-16 z-20 backdrop-blur-sm">
            <h2 className="font-poppins font-bold text-xl sm:text-2xl mb-6 tracking-tight text-gray-900 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent text-center">
              {title}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 auto-rows-fr">
            {products.map((product) => (
              <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                <ProductDesign product={product} />
              </Suspense>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function SkeletonSectionProduk({ title, count }) {
  if (typeof window === 'undefined') return null;

  return (
    <div className="px-4 sm:px-6 md:px-8 py-6">
      <div className="sticky top-16 z-20 bg-white/80 backdrop-blur-sm py-1">
        <div className="h-7 sm:h-8 w-48 sm:w-64 bg-gray-200 rounded-lg mb-6 animate-pulse mx-auto" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {Array.from({ length: count }).map((_, index) => (
          <SkeletonProductCard key={index} />
        ))}
      </div>
    </div>
  );
}

export default Produk;