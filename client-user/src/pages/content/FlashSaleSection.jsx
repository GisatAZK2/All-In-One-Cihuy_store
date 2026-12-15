import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenuFlashSale } from '../../hooks/Menu/useMenuFlashSale';

const ProductDesign = lazy(() => import('../../Ui/ProductDesign'));
const INITIAL_PRODUCT_COUNT = 8;
const PRODUCT_GRID_CLASS = 'grid grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4';

function ProductSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DDE5EA] bg-white animate-pulse">
      <div className="aspect-[4/3] bg-[#F1F4F6]" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-[#F1F4F6]" />
        <div className="h-4 w-1/2 rounded bg-[#F1F4F6]" />
        <div className="h-3 w-2/3 rounded bg-[#F1F4F6]" />
      </div>
    </div>
  );
}

export default function FlashSaleSection() {
  const { flashSale, products, loading, error, timeLeft, retryFetch } = useMenuFlashSale();
  const [visibleCount, setVisibleCount] = useState(INITIAL_PRODUCT_COUNT);
  const productGridRef = useRef(null);

  useEffect(() => {
    setVisibleCount(INITIAL_PRODUCT_COUNT);
  }, [products]);

  const showNextProductRow = () => {
    const grid = productGridRef.current;
    const columnCount = grid
      ? Math.max(1, window.getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length)
      : 2;

    setVisibleCount((count) => Math.min(count + columnCount, products.length));
  };

  const visibleProducts = products.slice(0, visibleCount);
  const hasMoreProducts = visibleCount < products.length;
  const hours = String(timeLeft.hours).padStart(2, '0');
  const minutes = String(timeLeft.minutes).padStart(2, '0');
  const seconds = String(timeLeft.seconds).padStart(2, '0');
  const saleStatus = flashSale?.display_status === 'ongoing' ? 'Sedang berlangsung' : 'Segera dimulai';

  return (
    <section className="mx-auto w-[calc(100%-2rem)] px-0 py-6 sm:w-[calc(100%-3rem)] lg:w-[calc(100%-300px)]" aria-labelledby="home-flash-sale-heading">
      <div className="space-y-5 rounded-3xl border border-[#DDE5EA] bg-white p-5 sm:p-6">
        <header className="sticky top-24 z-30 -mx-5 space-y-4 border-b border-[#24333C]/15 bg-[#FFEEB3] px-5 pb-4 pt-2 shadow-sm before:absolute before:inset-x-0 before:-top-8 before:h-8 before:bg-[#FFFDF7] before:pointer-events-none sm:-mx-6 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="home-flash-sale-heading" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-[#24333C] sm:text-xl">
                <img
                  src="/assets/ic-menu/Ic-FlashSale.gif"
                  alt=""
                  className="h-5 w-5 object-contain"
                  onError={(event) => { event.currentTarget.src = '/Logo-Aplikasi.svg'; }}
                />
                Flash Sale
              </h2>
              <p className="mt-1 text-xs font-medium text-[#526470]">
                {loading ? 'Memuat penawaran' : flashSale ? `${saleStatus}, sesi ${flashSale.label}` : 'Penawaran produk UMKM'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] px-3 py-2 text-sm font-extrabold tabular-nums text-[#24333C]"
                role="timer"
                aria-label={loading ? 'Memuat waktu Flash Sale' : `Waktu tersisa ${timeLeft.hours} jam, ${timeLeft.minutes} menit, ${timeLeft.seconds} detik`}
              >
                {loading || timeLeft.expired ? (
                  <Loader2 className="h-5 w-5 animate-spin text-[#F47321]" aria-hidden="true" />
                ) : (
                  <>
                    <span className="rounded-[6px] bg-[#24333C] px-2.5 py-1 text-[#FFEEB3]" aria-label={`${hours} jam`}>{hours}</span>
                    <span aria-hidden="true" className="text-[#24333C]">:</span>
                    <span className="rounded-[6px] bg-[#24333C] px-2.5 py-1 text-[#FFEEB3]" aria-label={`${minutes} menit`}>{minutes}</span>
                    <span aria-hidden="true" className="text-[#24333C]">:</span>
                    <span className="rounded-[6px] bg-[#24333C] px-2.5 py-1 text-[#FFEEB3]" aria-label={`${seconds} detik`}>{seconds}</span>
                  </>
                )}
              </div>
              <Link
                to="/flash-sale/active"
                className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#DDE5EA] px-3.5 text-xs font-bold text-[#24333C] transition-colors hover:border-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
              >
                Lihat semua
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {loading ? (
          <div className={`${PRODUCT_GRID_CLASS} auto-rows-fr`} role="status" aria-label="Memuat produk Flash Sale" aria-busy="true">
            {Array.from({ length: 4 }).map((_, index) => <ProductSkeleton key={index} />)}
          </div>
        ) : error ? (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-[#F1C7C7] bg-[#FFF8F7] p-5" role="alert">
            <div>
              <h3 className="text-sm font-bold text-[#24333C]">Flash Sale tidak dapat dimuat</h3>
              <p className="mt-1 text-xs text-[#526470]">{error}</p>
            </div>
            <button
              type="button"
              onClick={retryFetch}
              className="min-h-10 rounded-lg bg-[#24333C] px-4 text-xs font-bold text-white transition-colors hover:bg-[#1B272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
            >
              Coba lagi
            </button>
          </div>
        ) : products.length > 0 ? (
          <>
            <div id="home-flash-sale-grid" ref={productGridRef} className={`${PRODUCT_GRID_CLASS} auto-rows-fr`}>
              {visibleProducts.map((product) => (
                <Suspense key={product.id} fallback={<ProductSkeleton />}>
                  <ProductDesign product={product} compact flashSale />
                </Suspense>
              ))}
            </div>
            {hasMoreProducts ? (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={showNextProductRow}
                  aria-controls="home-flash-sale-grid"
                  className="min-h-11 rounded-xl border border-[#24333C] bg-[#FFEEB3] px-5 text-sm font-bold text-[#24333C] transition-colors hover:border-[#F47321] hover:bg-[#F47321] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
                >
                  Tampilkan Lebih Banyak
                </button>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center space-y-2 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] px-4 py-10 text-center">
            <img
              src="/assets/ic-animation/Ic-NoflashSale.gif"
              alt=""
              className="h-28 w-28 object-contain"
              onError={(event) => { event.currentTarget.src = '/Logo-Aplikasi.svg'; }}
            />
            <h3 className="text-sm font-bold text-[#24333C]">Belum ada produk Flash Sale</h3>
            <p className="max-w-md text-xs text-[#526470]">
              Penawaran kilat dari toko UMKM akan tampil di sini saat tersedia.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
