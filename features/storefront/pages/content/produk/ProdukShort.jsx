import { lazy, Suspense } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import Error from '../../../layout/Error';
import { useHasilShort } from '../../../hooks/Produk/useProdukHasilShort';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));
const SkeletonProductCard = lazy(() => import('../../../Ui/SkeletonProductCard'));

// HasilShort component for displaying sorted products
export default function HasilShort() {
  // Initialize state and handlers from custom hook
  const {
    selectedOption,
    products,
    loading,
    error,
    locationPermission,
    locationError,
    showSpinner,
    titleMap,
    requestLocationPermission,
  } = useHasilShort();

  return (
    <div className="px-4 sm:px-6 md:px-8 py-6">
      {/* Sticky section title */}
      <div className="sticky top-16 z-20 mb-20 backdrop-blur-sm">
        <h2 className="font-poppins font-bold text-xl sm:text-2xl mb-6 tracking-tight text-gray-900 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent text-center">
          {titleMap[selectedOption] || 'PRODUK TERDEKAT'}
        </h2>
      </div>
      {showSpinner || loading ? (
        /* Loading state with spinner */
        <div className="flex flex-col items-center justify-center min-h-[50vh]">
          <Loader2 className="w-12 h-12 text-yellow-400 animate-spin" />
          <span className="mt-4 text-yellow-600 text-base sm:text-lg font-poppins font-medium">
            Memuat Produk...
          </span>
        </div>
      ) : locationPermission === 'prompt' || locationPermission === 'denied' ? (
        selectedOption === 'Terdekat' ? (
          /* Location permission prompt for nearby products */
          <div className="flex flex-col items-center justify-center min-h-[50vh] px-4">
            <MapPin className="w-24 h-24 sm:w-32 sm:h-32 text-yellow-400 mb-4" />
            <p className="text-center text-gray-600 font-poppins text-base sm:text-lg md:text-xl mb-6 max-w-md">
              Aktifkan lokasi untuk melihat produk di sekitar Anda
            </p>
            <button
              onClick={requestLocationPermission}
              className="bg-yellow-400 hover:bg-yellow-500 text-white font-poppins font-semibold py-3 px-6 rounded-lg shadow-lg transition-all duration-300 text-sm sm:text-base"
            >
              IZINKAN SEKARANG
            </button>
          </div>
        ) : (
          /* Non-nearby products with error or product grid */
          <>
            {locationError && (
              <p className="text-center text-sm text-yellow-600 mb-4 font-poppins">{locationError}</p>
            )}
            {error ? (
              <div className="mt-4">
                <Error message={error} />
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 auto-rows-fr">
                {products.map((product) => (
                  <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                    <ProductDesign product={product} showDistance={selectedOption === 'Terdekat'} />
                  </Suspense>
                ))}
              </div>
            ) : (
              <div className="col-span-full text-center text-gray-500 font-poppins py-10">
                {`Tidak ada produk ${selectedOption.toLowerCase()} ditemukan`}
              </div>
            )}
          </>
        )
      ) : (
        /* Products with location granted */
        <>
          {locationError && (
            <p className="text-center text-sm text-yellow-600 mb-4 font-poppins">{locationError}</p>
          )}
          {error ? (
            <div className="mt-4">
              <Error message={error} />
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 auto-rows-fr">
              {products.map((product) => (
                <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                  <ProductDesign product={product} showDistance={selectedOption === 'Terdekat'} />
                </Suspense>
              ))}
            </div>
          ) : (
            <div className="col-span-full text-center text-gray-500 font-poppins py-10">
              {selectedOption === 'Terdekat'
                ? 'Tidak ada produk ditemukan'
                : `Tidak ada produk ${selectedOption.toLowerCase()} ditemukan`}
            </div>
          )}
        </>
      )}
    </div>
  );
}