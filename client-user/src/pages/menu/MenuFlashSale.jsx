import { lazy, Suspense} from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import SweetAlert from '../../Ui/SweetAlert';
import { Loader2 } from 'lucide-react';
import { useMenuFlashSale } from '../../hooks/Menu/useMenuFlashSale';
import Error from '../../layout/Error';

const ProductDesign = lazy(() => import('../../Ui/ProductDesign'));

// Skeleton card produk pas loading
const ProductCardSkeleton = () => (
  <div className="flex animate-pulse flex-col overflow-hidden border-0 bg-white shadow-none md:rounded-xl md:border md:border-[#DDE5EA] md:shadow-lg">
    <div className="aspect-[4/3] w-full bg-[#F1F4F6] md:bg-gray-300" />
    <div className="space-y-3 p-3 md:p-4">
      <div className="h-5 w-3/4 rounded bg-gray-300" />
      <div className="h-4 w-1/2 rounded bg-gray-300" />
      <div className="h-5 w-1/3 rounded bg-gray-300" />
    </div>
  </div>
);

// Komponen utama Flash Sale Menu
const MenuFlashSale = () => {
  const { products, loading, error, showErrorAlert, setShowErrorAlert, timeLeft } = useMenuFlashSale();

  return (
    <HelmetProvider>
      <Helmet>
        <title>Flash Sale!!</title>
        <meta
          name="description"
          content="Temukan berbagai produk dengan diskon spesial hanya di Flash Sale! Jangan lewatkan penawaran terbatas ini."
        />
      </Helmet>
      <div className="min-h-screen bg-[#FFFDF7] text-[#24333C] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Alert error */}
          {showErrorAlert && (
            <SweetAlert
              icon="error"
              title="Gagal Memuat!"
              text={error}
              confirmButtonText="OK"
              onClose={() => setShowErrorAlert(false)}
            />
          )}

          {/* Solid Warm Butter Flash Sale Header */}
          <header className="bg-[#FFEEB3] border border-[#24333C]/15 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-white border border-[#24333C]/15 p-2 flex items-center justify-center shrink-0">
                <img
                  src="/assets/ic-menu/Ic-FlashSale.gif"
                  alt="Flash Sale Icon"
                  className="w-full h-full object-contain"
                  onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
                />
              </div>
              <div className="text-left">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-white border border-[#24333C]/15 text-[10px] font-bold uppercase tracking-wider text-[#F47321] mb-1">
                  Penawaran Terbatas UMKM
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#24333C]">
                  FLASH SALE
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono font-extrabold text-base sm:text-lg bg-white border border-[#24333C]/20 rounded-xl px-4 py-2.5 shrink-0">
              {loading || timeLeft.expired ? (
                <Loader2 className="w-5 h-5 text-[#F47321] animate-spin" />
              ) : (
                <>
                  <span className="bg-[#24333C] text-[#FFEEB3] rounded-[6px] px-2.5 py-1">
                    {String(timeLeft.hours).padStart(2, '0')}
                  </span>
                  <span className="text-[#24333C]">:</span>
                  <span className="bg-[#24333C] text-[#FFEEB3] rounded-[6px] px-2.5 py-1">
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </span>
                  <span className="text-[#24333C]">:</span>
                  <span className="bg-[#24333C] text-[#FFEEB3] rounded-[6px] px-2.5 py-1">
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </>
              )}
            </div>
          </header>

          {/* Render produk: loading, error, atau konten (4-col desktop grid matching Figma) */}
          {loading ? (
            <div className="home-product-grid -mx-4 grid grid-cols-2 gap-2 px-1 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 lg:grid-cols-4">
              {[...Array(8)].map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <div className="mt-4">
              <Error message={error} />
            </div>
          ) : products.length > 0 ? (
            <div className="home-product-grid -mx-4 grid grid-cols-2 gap-2 px-1 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 lg:grid-cols-4">
              <Suspense fallback={<ProductCardSkeleton />}>
                {products.map((product) => (
                  <ProductDesign
                    key={product.id}
                    product={product}
                    compact={true}
                    flashSale={true}
                  />
                ))}
              </Suspense>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl flex flex-col items-center justify-center py-14 px-6 text-center space-y-3">
              <img
                src="/assets/ic-animation/Ic-NoflashSale.gif"
                alt="No Flash Sale"
                className="w-28 h-28 object-contain"
                onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
              />
              <h2 className="text-lg font-extrabold text-[#24333C]">
                Belum Ada Produk Flash Sale
              </h2>
              <p className="text-sm text-[#526470] max-w-md">
                Cek kembali nanti untuk penawaran kilat lainnya dari UMKM terdekat.
              </p>
            </div>
          )}
        </div>
      </div>
    </HelmetProvider>
  );
};

export default MenuFlashSale;
