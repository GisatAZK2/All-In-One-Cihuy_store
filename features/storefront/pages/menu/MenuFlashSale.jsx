import { lazy, Suspense} from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import SweetAlert from '../../Ui/SweetAlert';
import { Loader2 } from 'lucide-react';
import { useMenuFlashSale } from '../../hooks/Menu/useMenuFlashSale';

const ProductDesign = lazy(() => import('../../Ui/ProductDesign'));

// Skeleton card produk pas loading
const ProductCardSkeleton = () => (
  <div className="bg-white rounded-xl shadow-lg p-4 animate-pulse flex flex-col border-2 border-transparent">
    <div className="w-full h-32 bg-gray-300 rounded-lg mb-4" />
    <div className="h-5 bg-gray-300 rounded w-3/4 mb-2" />
    <div className="h-4 bg-gray-300 rounded w-1/2 mb-2" />
    <div className="h-5 bg-gray-300 rounded w-1/3" />
  </div>
);

// Komponen utama Flash Sale Menu
const MenuFlashSale = () => {
  const { flashSale, products, loading, error, showErrorAlert, setShowErrorAlert, timeLeft } = useMenuFlashSale();

  // Fungsi buat text header berdasarkan status
  const getHeaderText = () => {
    if (loading) return 'Loading Flash Sale...';
    if (!flashSale) return 'FLASH SALE';
    return flashSale.display_status === 'ongoing' ? 'FLASH SALE SEDANG BERLANGSUNG!' : 'FLASH SALE SEGERA DIMULAI!';
  };

  return (
    <HelmetProvider>
      <Helmet>
        <title>Flash Sale!!</title>
        <meta
          name="description"
          content="Temukan berbagai produk dengan diskon spesial hanya di Flash Sale! Jangan lewatkan penawaran terbatas ini."
        />
      </Helmet>
      <div className="px-4 sm:px-6 md:px-8 py-6 min-h-screen">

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

        {/* Header dengan timer, selalu tampil */}
        <header className="mt-15 mb-8">
          <div className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between shadow-lg">
            <div className="flex items-center gap-4 mb-4 sm:mb-0">
              <img
                src="/assets/ic-menu/Ic-FlashSale.gif"
                alt="Flash Sale Icon"
                className="w-12 h-12 sm:w-16 sm:h-16 animate-bounce"
                onError={(e) => (e.target.src = 'https://via.placeholder.com/32')}
              />
              <div className="text-left">
                <h1 className="text-lg sm:text-2xl font-poppins font-extrabold tracking-wide">
                  {getHeaderText()}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-3 font-robotoSlab font-extrabold text-lg sm:text-2xl">
              {loading || timeLeft.expired ? (
                <Loader2 className="w-8 h-8 text-yellow-200 animate-spin" />
              ) : (
                <>
                  <span className="bg-black bg-opacity-50 rounded-lg px-3 py-2 shadow-md">
                    {String(timeLeft.hours).padStart(2, '0')}
                  </span>
                  <span className="text-2xl">:</span>
                  <span className="bg-black bg-opacity-50 rounded-lg px-3 py-2 shadow-md">
                    {String(timeLeft.minutes).padStart(2, '0')}
                  </span>
                  <span className="text-2xl">:</span>
                  <span className="bg-black bg-opacity-50 rounded-lg px-3 py-2 shadow-md">
                    {String(timeLeft.seconds).padStart(2, '0')}
                  </span>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Render produk: loading, error, atau konten */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
            {[...Array(5)].map((_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>

        ) : error ? (
          <div className="mt-4">
            <Error message={error} /> 
          </div>

        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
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
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
            <img
              src="/assets/ic-animation/Ic-NoflashSale.gif"
              alt="No Flash Sale"
              className="w-32 h-32 sm:w-48 sm:h-48 animate-bounce"
              onError={(e) => (e.target.src = 'https://via.placeholder.com/48')}
            />
            <h2 className="text-lg sm:text-xl font-poppins font-semibold text-red-600">
              BELUM ADA PRODUK FLASH SALE
            </h2>
            <p className="text-sm sm:text-base text-gray-600 font-inter mt-2">
              Cek kembali nanti untuk penawaran menarik lainnya!
            </p>
          </div>
        )}
      </div>
    </HelmetProvider>
  );
};

export default MenuFlashSale;