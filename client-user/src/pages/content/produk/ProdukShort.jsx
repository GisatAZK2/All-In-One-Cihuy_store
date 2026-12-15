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
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white border border-[#DDE5EA] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE5EA] pb-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#24333C] tracking-tight">
              {titleMap[selectedOption] || 'Produk UMKM Terdekat'}
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C]">
              {selectedOption || 'Terdekat'}
            </span>
          </div>
        </div>
        {showSpinner || loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-72 rounded-2xl bg-[#F8FAFC] border border-[#DDE5EA] animate-pulse" />
            ))}
          </div>
        ) : locationPermission === 'prompt' || locationPermission === 'denied' ? (
          selectedOption === 'Terdekat' ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
                <MapPin className="w-7 h-7 text-[#F47321]" />
              </div>
              <p className="text-sm font-semibold text-[#526470] max-w-md">
                Aktifkan izin lokasi untuk melihat produk UMKM terdekat dari posisi Anda secara otomatis.
              </p>
              <button
                type="button"
                onClick={requestLocationPermission}
                className="px-5 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Izinkan Akses Lokasi
              </button>
            </div>
          ) : (
            <>
              {locationError ? (
                <p className="text-center text-xs font-semibold text-[#F47321] mb-3">{locationError}</p>
              ) : null}
              {error ? (
                <div className="mt-4">
                  <Error message={error} />
                </div>
              ) : products.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-fr">
                  {products.map((product) => (
                    <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                      <ProductDesign product={product} showDistance={selectedOption === 'Terdekat'} />
                    </Suspense>
                  ))}
                </div>
              ) : (
                <div className="text-center text-xs font-semibold text-[#526470] py-10">
                  {`Tidak ada produk ${selectedOption.toLowerCase()} ditemukan`}
                </div>
              )}
            </>
          )
        ) : (
          <>
            {locationError ? (
              <p className="text-center text-xs font-semibold text-[#F47321] mb-3">{locationError}</p>
            ) : null}
            {error ? (
              <div className="mt-4">
                <Error message={error} />
              </div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-fr">
                {products.map((product) => (
                  <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                    <ProductDesign product={product} showDistance={selectedOption === 'Terdekat'} />
                  </Suspense>
                ))}
              </div>
            ) : (
              <div className="text-center text-xs font-semibold text-[#526470] py-10">
                {selectedOption === 'Terdekat'
                  ? 'Tidak ada produk ditemukan'
                  : `Tidak ada produk ${selectedOption.toLowerCase()} ditemukan`}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}