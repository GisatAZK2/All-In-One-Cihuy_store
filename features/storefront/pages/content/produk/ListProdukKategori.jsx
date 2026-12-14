import React, { Suspense, lazy } from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import Error from '../../../layout/Error';
import { useCategoryProducts } from '../../../hooks/Produk/useProdukKategori';

const SkeletonProductCard = lazy(() => import('../../../Ui/SkeletonProductCard'));
const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));

export default function ProdukKategori() {
  const { products, loading, error, categoryName } = useCategoryProducts();

  if (loading) {
    return (
      <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen text-gray-800 font-inter px-4 sm:px-6 md:px-8 py-8">
        <div className="h-6 w-48 sm:w-64 bg-gray-200 rounded mb-6 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, index) => (
            <Suspense key={index} fallback={<div>Loading...</div>}>
              <SkeletonProductCard compact />
            </Suspense>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return <Error message={error} />;
  }

  return (
    <HelmetProvider>
      <Helmet>
        <title>Kategori {categoryName}</title>
        <meta name="description" content={`Lihat produk terbaru di kategori ${categoryName} di CIHUY Store.`} />
      </Helmet>
      <div className="mt-10 bg-gradient-to-b from-gray-50 to-white min-h-screen text-gray-800 font-inter px-4 sm:px-6 md:px-8 py-8">
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-800 mb-6">{categoryName}</h1>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-4 auto-rows-fr">
          {products.length > 0 ? (
            products.map((product) => (
              <Suspense key={product.id} fallback={<SkeletonProductCard compact />}>
                <ProductDesign
                  product={product}
                />
              </Suspense>
            ))
          ) : (
            <div className="col-span-full flex flex-col items-center justify-center py-16 sm:py-20 text-center">
              <img
                src="/assets/icon/Ic-NoKategori.svg"
                alt="Empty Box Icon"
                className="w-16 h-16 sm:w-20 sm:h-20 text-gray-400 mb-4"
              />
              <h2 className="text-lg sm:text-xl md:text-2xl font-inter font-semibold text-gray-800 mb-2">
                Tidak Ada Produk di Kategori "{categoryName}"
              </h2>
              <p className="text-sm sm:text-base text-gray-500 max-w-md mb-6">
                Maaf, sepertinya belum ada produk yang tersedia di kategori ini. Jelajahi kategori lain atau kembali ke
                beranda untuk menemukan produk menarik!
              </p>
              <button
                onClick={() => (window.location.href = '/')}
                className="bg-orange-400 text-white font-inter font-semibold px-6 py-2.5 rounded-lg hover:bg-orange-500 focus:ring-2 focus:ring-orange-400 focus:outline-none transition-all duration-200 text-sm sm:text-base"
              >
                KEMBALI
              </button>
            </div>
          )}
        </div>
      </div>
    </HelmetProvider>
  );
}