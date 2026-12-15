import { lazy, Suspense } from 'react';
import { MapPin, Package } from 'lucide-react';
import Error from '../../../layout/Error';
import { useHasilShort } from '../../../hooks/Produk/useProdukHasilShort';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));
const SkeletonProductCard = lazy(() => import('../../../Ui/SkeletonProductCard'));

const productTabs = [
  { value: 'Terdekat', label: 'Terdekat' },
  { value: 'Promo', label: 'Produk Promo' },
  { value: 'Terlaris', label: 'Terlaris' },
  { value: 'Terhemat', label: 'Terhemat' },
  { value: 'Semua', label: 'Semua produk' },
];

export default function HasilShort() {
  const {
    selectedOption,
    products,
    loading,
    error,
    userLocation,
    locationError,
    titleMap,
    requestLocationPermission,
    selectOption,
  } = useHasilShort();

  const needsLocation = selectedOption === 'Terdekat';
  const needsLocationPermission = needsLocation && !userLocation;
  const isLoading = loading;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" aria-labelledby="home-product-heading">
      <div className="bg-white border border-[#DDE5EA] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="border-b border-[#DDE5EA] pb-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="home-product-heading" className="text-lg sm:text-xl font-extrabold text-[#24333C] tracking-tight">
              {titleMap[selectedOption] || titleMap.Terdekat}
            </h2>
            {selectedOption === 'Terdekat' ? (
              <span className="text-xs font-semibold text-[#526470]">
                Flash sale, diskon toko, lalu terlaris
              </span>
            ) : null}
          </div>

          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex w-max min-w-full gap-2" role="group" aria-label="Filter produk">
              {productTabs.map((tab) => {
                const isSelected = selectedOption === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectOption(tab.value)}
                    className={`min-h-10 rounded-lg border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2 ${
                      isSelected
                        ? 'border-[#24333C] bg-[#FFEEB3] text-[#24333C]'
                        : 'border-[#DDE5EA] bg-white text-[#526470] hover:border-[#24333C]/50 hover:text-[#24333C]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" aria-label="Memuat produk">
            {Array.from({ length: 4 }).map((_, index) => (
              <Suspense key={index} fallback={<div className="h-72 rounded-2xl bg-[#F8FAFC] border border-[#DDE5EA] animate-pulse" />}>
                <SkeletonProductCard />
              </Suspense>
            ))}
          </div>
        ) : needsLocationPermission ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center space-y-3">
            <MapPin className="w-8 h-8 text-[#F47321]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#526470] max-w-md">
              Izinkan akses lokasi untuk mengurutkan produk UMKM dari yang paling dekat.
            </p>
            {locationError ? <p className="text-xs font-semibold text-[#C82828]">{locationError}</p> : null}
            <button
              type="button"
              onClick={requestLocationPermission}
              className="min-h-10 px-5 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] focus-visible:ring-offset-2 cursor-pointer"
            >
              Izinkan akses lokasi
            </button>
          </div>
        ) : error ? (
          <div className="py-6">
            <Error message={error} />
          </div>
        ) : products.length > 0 ? (
          <>
            {locationError && needsLocation ? (
              <p className="text-xs font-semibold text-[#C82828]">{locationError}</p>
            ) : null}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 auto-rows-fr">
              {products.map((product) => (
                <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                  <ProductDesign product={product} showDistance={needsLocation} />
                </Suspense>
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center space-y-2">
            <Package className="w-8 h-8 text-[#8EA8C3]" aria-hidden="true" />
            <p className="text-sm font-bold text-[#24333C]">
              {selectedOption === 'Promo' ? 'Belum ada promo aktif' : `Belum ada produk ${selectedOption.toLowerCase()}`}
            </p>
            <p className="text-xs text-[#526470] max-w-md">
              Coba pilihan produk lain untuk melihat penawaran UMKM yang tersedia.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
