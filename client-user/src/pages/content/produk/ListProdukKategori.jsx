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
      <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-7xl mx-auto">
          <div className="h-14 w-64 bg-white border border-[#DCE3E9] rounded-xl mb-6 animate-pulse" />
          <div className="home-product-grid -mx-4 grid grid-cols-2 gap-2 px-1 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Suspense key={index} fallback={<div>Loading...</div>}>
                <SkeletonProductCard compact />
              </Suspense>
            ))}
          </div>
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
      <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="bg-white border border-[#DCE3E9] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-1">
                Kategori Pilihan
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#24333C]">{categoryName}</h1>
            </div>
            <span className="text-xs font-semibold text-[#526470]">
              {products.length} produk tersedia
            </span>
          </div>

          <div className="home-product-grid -mx-4 grid grid-cols-2 auto-rows-fr gap-2 px-1 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 lg:grid-cols-4">
            {products.length > 0 ? (
              products.map((product) => (
                <Suspense key={product.id} fallback={<SkeletonProductCard compact />}>
                  <ProductDesign
                    product={product}
                  />
                </Suspense>
              ))
            ) : (
              <div className="col-span-full bg-white border border-[#DCE3E9] rounded-2xl flex flex-col items-center justify-center py-14 px-6 text-center">
                <img
                  src="/assets/icon/Ic-NoKategori.svg"
                  alt="Empty Box Icon"
                  className="w-16 h-16 mb-4 opacity-80"
                />
                <h2 className="text-lg font-extrabold text-[#24333C] mb-2">
                  Tidak Ada Produk di Kategori "{categoryName}"
                </h2>
                <p className="text-sm text-[#526470] max-w-md mb-5">
                  Belum ada produk yang tersedia di kategori ini. Jelajahi kategori lain atau kembali ke beranda.
                </p>
                <button
                  type="button"
                  onClick={() => (window.location.href = '/home?sort=Semua')}
                  className="bg-[#F47321] hover:bg-[#D96218] text-white font-bold px-5 py-2.5 rounded-[8px] transition-colors text-xs cursor-pointer"
                >
                  Kembali ke Beranda
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </HelmetProvider>
  );
}
