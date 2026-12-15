import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { MapPin, Package } from 'lucide-react';
import Error from '../../../layout/Error';
import { useHasilShort } from '../../../hooks/Produk/useProdukHasilShort';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));
const SkeletonProductCard = lazy(() => import('../../../Ui/SkeletonProductCard'));
const PRODUCT_BATCH_SIZE = 12;
const PRODUCT_GRID_CLASS = 'grid grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4';

const productTabs = [
  { value: 'Semua', label: 'Semua Produk' },
  { value: 'Terdekat', label: 'Terdekat' },
  { value: 'Promo', label: 'Produk Promo' },
  { value: 'Terlaris', label: 'Terlaris' },
  { value: 'Terhemat', label: 'Terhemat' },
];

export default function HasilShort() {
  const {
    selectedOption,
    products,
    loading,
    error,
    userLocation,
    locationError,
    requestLocationPermission,
    selectOption,
  } = useHasilShort();

  const needsLocation = selectedOption === 'Terdekat';
  const needsLocationPermission = needsLocation && !userLocation;
  const isLoading = loading;
  const [visibleCount, setVisibleCount] = useState(PRODUCT_BATCH_SIZE);
  const productGridRef = useRef(null);

  useEffect(() => {
    setVisibleCount(PRODUCT_BATCH_SIZE);
  }, [products, selectedOption]);

  const visibleProducts = products.slice(0, visibleCount);
  const hasMoreProducts = visibleCount < products.length;

  const showNextProductRow = () => {
    const grid = productGridRef.current;
    const columnCount = grid
      ? Math.max(1, window.getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length)
      : 2;

    setVisibleCount((count) => Math.min(count + columnCount, products.length));
  };

  return (
    <section className="w-[calc(100%_-_2rem)] sm:w-[calc(100%_-_3rem)] xl:w-[calc(100%_-_300px)] max-w-none mx-auto py-6" aria-labelledby="home-product-heading">
      <div className="bg-white border border-[#DDE5EA] rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="sticky top-24 z-30 -mx-5 sm:-mx-6 px-5 sm:px-6 pt-2 pb-4 bg-white border-b border-[#DDE5EA] shadow-sm space-y-4 before:content-[''] before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-[#FFFDF7] before:pointer-events-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="home-product-heading" className="text-lg sm:text-xl font-extrabold text-[#24333C] tracking-tight">
              Rekomendasi Produk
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
          <div className={`${PRODUCT_GRID_CLASS} auto-rows-fr`} aria-label="Memuat produk">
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
            <div id="home-product-grid" ref={productGridRef} className={`${PRODUCT_GRID_CLASS} auto-rows-fr`}>
              {visibleProducts.map((product) => (
                <Suspense key={product.id} fallback={<SkeletonProductCard />}>
                  <ProductDesign product={product} showDistance={needsLocation} />
                </Suspense>
              ))}
            </div>
            {hasMoreProducts ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={showNextProductRow}
                  aria-controls="home-product-grid"
                  className="min-h-11 px-5 rounded-xl border border-[#24333C] bg-[#FFEEB3] text-[#24333C] text-sm font-bold hover:bg-[#F47321] hover:text-white hover:border-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2 transition-colors"
                >
                  Tampilkan Lebih Banyak
                </button>
              </div>
            ) : null}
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
