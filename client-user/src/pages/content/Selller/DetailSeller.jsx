import { lazy, Suspense, useState, useEffect, useRef } from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { Star, ChevronDown, Loader2, ImageOff, Frown } from 'lucide-react';
import Error from '../../../layout/Error';
import SweetAlert from '../../../Ui/SweetAlert';
import { useDetailSeller } from '../../../hooks/Seller/useDetailSeller';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));

export default function DetailSeller() {
  const {
    sellerData,
    formatDate,
    ratings,
    isFollowing,
    loading,
    loadingFollow,
    error,
    followError,
    followSuccess,
    activeTab,
    sortBy,
    isImageZoomOpen,
    zoomTransform,
    zoomImageRef,
    visibleReviews,
    setActiveTab,
    setSortBy,
    setFollowError,
    setFollowSuccess,
    handleFollowToggle,
    handleAccessStore,
    handleProductClick,
    handleImageZoomOpen,
    handleImageZoomClose,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleLoadMore,
    sortedProducts,
    isOwnStore,
  } = useDetailSeller();

  const [isPriceDropdownOpen, setIsPriceDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsPriceDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const togglePriceDropdown = () => {
    setIsPriceDropdownOpen((prev) => !prev);
  };

  const handlePriceSort = (sortOption) => {
    setSortBy(sortOption);
    setIsPriceDropdownOpen(false);
  };

  if (loading) {
    return (
      <div className="mt-15 bg-gray-50 min-h-screen">
        <div className="max-w-[90%] mx-auto p-3">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-20 h-20 bg-gray-200 rounded-full animate-pulse"></div>
            <div>
              <div className="h-6 w-40 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-4 w-60 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="animate-pulse">
                <div className="aspect-square bg-gray-200 rounded"></div>
                <div className="h-4 mt-2 bg-gray-200 rounded"></div>
                <div className="h-4 mt-1 w-3/4 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return <Error message={error} />;
  }

  if (!sellerData) {
    return <Error message="Data seller tidak tersedia" />;
  }

  return (
    <HelmetProvider>
      <Helmet>
        <title>{sellerData.store_name || 'Toko di CIHUY STORE'}</title>
        <meta
          name="description"
          content={`Kunjungi toko ${sellerData.store_name} di CIHUY STORE. Lihat produk terbaik dan informasi toko.`}
        />
      </Helmet>
      <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          {/* Store Header Card */}
          <div className="bg-white border border-[#DCE3E9] rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border border-[#DCE3E9] bg-[#F8FAFC] flex-shrink-0">
                {sellerData.store_image_url ? (
                  <img
                    src={sellerData.store_image_url}
                    alt={sellerData.store_name}
                    className="w-full h-full object-contain cursor-zoom-in"
                    onClick={handleImageZoomOpen}
                  />
                ) : (
                  <div className="w-full h-full bg-[#FFEEB3]/40 flex items-center justify-center">
                    <ImageOff className="w-8 h-8 text-[#526470]" />
                  </div>
                )}
              </div>
              <div className="flex-grow min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#E8F9F2] border border-[#B4D7CD] text-[10px] font-bold text-[#059669]">
                    UMKM Terverifikasi
                  </span>
                  {isOwnStore && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/20 text-[10px] font-bold text-[#24333C]">
                      Toko Anda
                    </span>
                  )}
                </div>
                <h1 className="text-xl font-extrabold text-[#24333C] leading-tight truncate">
                  {sellerData.store_name}
                </h1>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#526470]">
                  <div className="flex items-center font-bold text-[#24333C]">
                    <Star className="w-3.5 h-3.5 text-[#F47321] mr-1" fill="currentColor" />
                    <span>{sellerData.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-[#DCE3E9]">|</span>
                  <span>{sellerData.followers} Pengikut</span>
                  <span className="text-[#DCE3E9]">|</span>
                  <span>{ratings.total_reviews} Ulasan</span>
                </div>
              </div>
              {isOwnStore ? (
                <button
                  type="button"
                  onClick={handleAccessStore}
                  className="px-4 py-2 text-xs font-bold rounded-[8px] bg-[#24333C] text-[#FFEEB3] hover:bg-[#1B272E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Buka Seller Center
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFollowToggle}
                  disabled={loadingFollow}
                  className={`px-4 py-2 text-xs font-bold rounded-[8px] border transition-colors whitespace-nowrap cursor-pointer ${
                    loadingFollow
                      ? 'bg-[#DCE3E9] border-[#DCE3E9] text-[#526470] cursor-not-allowed'
                      : isFollowing
                      ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                      : 'bg-[#F47321] border-[#F47321] text-white hover:bg-[#D96218]'
                  }`}
                >
                  {loadingFollow ? (
                    <span className="flex items-center justify-center">
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Memproses...
                    </span>
                  ) : isFollowing ? (
                    'Mengikuti'
                  ) : (
                    '+ Ikuti Toko'
                  )}
                </button>
              )}
            </div>

            {/* Store Navigation Tabs */}
            <div className="flex gap-2 mt-5 pt-4 border-t border-[#DCE3E9]">
              {[
                { id: 'produk', label: 'Produk Toko' },
                { id: 'toko', label: 'Tentang Toko' },
                { id: 'ulasan', label: `Ulasan (${ratings.total_reviews})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`px-4 py-2 rounded-[8px] font-bold text-xs border transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#24333C] border-[#24333C] text-[#FFEEB3]'
                      : 'bg-white border-[#DCE3E9] text-[#526470] hover:border-[#24333C] hover:text-[#24333C]'
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          {activeTab === 'produk' ? (
            <>
              {/* Product Filters */}
              <div className="bg-white border border-[#DCE3E9] rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-[#24333C] mr-1">Urutkan:</span>
                {[
                  { id: 'popular', label: 'Populer' },
                  { id: 'terbaru', label: 'Terbaru' },
                  { id: 'terlaris', label: 'Terlaris' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id)}
                    className={`px-3 py-1.5 rounded-[6px] border font-semibold transition-colors cursor-pointer ${
                      sortBy === opt.id
                        ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                        : 'bg-white border-[#DCE3E9] text-[#526470] hover:border-[#24333C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={togglePriceDropdown}
                    className={`px-3 py-1.5 rounded-[6px] border font-semibold flex items-center gap-1 cursor-pointer ${
                      sortBy === 'harga-termahal' || sortBy === 'harga-termurah'
                        ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                        : 'bg-white border-[#DCE3E9] text-[#526470] hover:border-[#24333C]'
                    }`}
                  >
                    Harga
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {isPriceDropdownOpen && (
                    <div className="absolute top-full left-0 mt-1 w-36 bg-white border border-[#DCE3E9] rounded-xl shadow-lg z-20 py-1">
                      <button
                        type="button"
                        onClick={() => handlePriceSort('harga-termurah')}
                        className="block w-full text-left px-3.5 py-2 text-xs font-medium text-[#24333C] hover:bg-[#FFEEB3]/40 cursor-pointer"
                      >
                        Termurah
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePriceSort('harga-termahal')}
                        className="block w-full text-left px-3.5 py-2 text-xs font-medium text-[#24333C] hover:bg-[#FFEEB3]/40 cursor-pointer"
                      >
                        Termahal
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Product Grid (4 cols desktop) */}
              {sortedProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                  <Suspense fallback={<div className="col-span-full text-center py-8 text-xs text-[#526470]">Memuat produk...</div>}>
                    {sortedProducts.map((product) => (
                      <div
                        key={product.id || product.productId}
                        onClick={() => handleProductClick(product.productId || product.id, product.product_name || product.name)}
                        className="cursor-pointer"
                      >
                        <ProductDesign
                          product={product}
                          compact={true}
                          theme="yellow"
                        />
                      </div>
                    ))}
                  </Suspense>
                </div>
              ) : (
                <div className="bg-white border border-[#DCE3E9] rounded-2xl p-10 text-center">
                  <Frown className="w-12 h-12 mx-auto text-[#8EA8C3]" />
                  <p className="text-sm font-semibold text-[#526470] mt-2">Tidak ada produk yang tersedia</p>
                </div>
              )}
            </>
          ) : activeTab === 'toko' ? (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-[#24333C] mb-4">Informasi Toko</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Nama Toko</h3>
                  <p className="text-[#24333C] font-semibold mt-1">{sellerData.store_name}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Alamat Toko</h3>
                  <p className="text-[#24333C] font-semibold mt-1">{sellerData.store_address}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Kontak</h3>
                  <p className="text-[#24333C] font-semibold mt-1">{sellerData.phone}</p>
                  <p className="text-[#526470] text-xs">{sellerData.name}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Bergabung Sejak</h3>
                  <p className="text-[#24333C] font-semibold mt-1">{sellerData.created_at}</p>
                </div>
              </div>
              <div className="pt-5 mt-5 border-t border-[#DCE3E9]">
                <h3 className="text-sm font-bold text-[#24333C] mb-2.5">Lokasi Toko</h3>
                {sellerData.latitude !== 0 && sellerData.longitude !== 0 ? (
                  <iframe
                    className="w-full aspect-video rounded-xl border border-[#DCE3E9]"
                    src={`https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d500!2d${sellerData.longitude}!3d${sellerData.latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${encodeURIComponent(
                      `${sellerData.latitude},${sellerData.longitude}`
                    )}!5e0!3m2!1sen!2sid!4v1697051234567!6m8!1m7!1s${encodeURIComponent(
                      sellerData.store_name
                    )}!2m2!1d${sellerData.latitude}!2d${sellerData.longitude}!3f0!4f0!5f0.7820865974627469`}
                    allowFullScreen=""
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  ></iframe>
                ) : (
                  <div className="aspect-video bg-[#F8FAFC] border border-[#DCE3E9] rounded-xl flex items-center justify-center">
                    <p className="text-[#526470] text-sm">Lokasi toko tidak tersedia</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl p-5 sm:p-6">
              <h2 className="text-lg font-extrabold text-[#24333C] mb-4">Ulasan Toko</h2>
              {ratings.total_reviews > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 border-b border-[#DCE3E9] pb-3 mb-4">
                    <div className="flex items-center gap-2 bg-[#FFEEB3] border border-[#24333C]/15 px-3 py-1.5 rounded-[8px]">
                      <span className="text-base font-extrabold text-[#24333C]">
                        {parseFloat(ratings.average_rating).toFixed(1)}
                      </span>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(parseFloat(ratings.average_rating)) ? 'text-[#F47321]' : 'text-[#DCE3E9]'
                            }`}
                            fill="currentColor"
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-[#526470] font-semibold">{ratings.total_reviews} Ulasan</span>
                  </div>
                  {ratings.ratings.slice(0, visibleReviews).map((review) => (
                    <div key={review.id} className="border-b border-[#DCE3E9] pb-4 last:border-b-0">
                      <div className="flex gap-3">
                        <div className="flex-shrink-0">
                          <img
                            src={review.users?.avatar || '/Logo-Aplikasi.svg'}
                            alt={review.users?.username || 'Pengguna Anonim'}
                            className="w-10 h-10 rounded-full object-contain border border-[#DCE3E9]"
                            onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-bold text-[#24333C]">
                              {review.users?.username || 'Pengguna Anonim'}
                            </span>
                            <span className="text-xs text-[#526470]">{formatDate(review.created_at)}</span>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-3.5 h-3.5 ${i < review.rating ? 'text-[#F47321]' : 'text-[#DCE3E9]'}`}
                                  fill="currentColor"
                                />
                              ))}
                            </div>
                            <span className="text-xs font-bold text-[#24333C]">{review.rating.toFixed(1)}</span>
                          </div>
                          <p className="text-xs text-[#526470] mb-1 font-semibold">
                            Produk: {review.products?.product_name || 'Produk tidak diketahui'}
                          </p>
                          <p className="text-sm text-[#24333C] leading-relaxed">
                            {review.review_text || 'Tidak ada ulasan teks'}
                          </p>
                          {review.review_images && review.review_images.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {review.review_images.map((image, idx) => (
                                <img
                                  key={idx}
                                  src={image}
                                  alt={`Review image ${idx + 1}`}
                                  className="w-16 h-16 object-contain rounded-lg border border-[#DCE3E9] hover:opacity-90 cursor-pointer transition-opacity"
                                  onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  {ratings.ratings.length > visibleReviews && (
                    <div className="text-center mt-4">
                      <button
                        type="button"
                        onClick={handleLoadMore}
                        className="px-5 py-2 text-xs font-bold rounded-[8px] bg-[#F47321] text-white hover:bg-[#D96218] transition-colors cursor-pointer"
                      >
                        Lihat Ulasan Lainnya
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Frown className="w-12 h-12 mx-auto text-[#8EA8C3]" />
                  <p className="text-[#526470] mt-2 text-sm">Belum ada ulasan untuk toko ini</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Image Zoom Modal */}
        {isImageZoomOpen && sellerData.store_image_url && (
          <div
            className="fixed inset-0 bg-[#24333C]/80 backdrop-blur-xs flex items-center justify-center z-50 p-4"
            onClick={handleImageZoomClose}
          >
            <div
              className="relative max-w-[90%] max-h-full"
              onClick={(e) => e.stopPropagation()}
              onWheel={handleWheel}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              ref={zoomImageRef}
            >
              <img
                src={sellerData.store_image_url}
                alt={`Zoomed ${sellerData.store_name}`}
                className="w-full h-auto max-h-[80vh] object-contain rounded-xl"
                style={{
                  transform: `scale(${zoomTransform.scale}) translate(${zoomTransform.x}px, ${zoomTransform.y}px)`,
                  transition: 'transform 0.1s',
                }}
              />
              <button
                type="button"
                onClick={handleImageZoomClose}
                className="absolute top-3 right-3 bg-[#F47321] text-white rounded-full w-8 h-8 flex items-center justify-center text-lg shadow-lg hover:bg-[#D96218] transition-colors"
                aria-label="Close zoom"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {/* Follow Alerts */}
        {followError && (
          <SweetAlert
            icon="error"
            title="Gagal!"
            text={followError}
            confirmButtonText="OK"
            onClose={() => setFollowError(null)}
          />
        )}
        {followSuccess && (
          <SweetAlert
            icon="success"
            title="Berhasil!"
            text={followSuccess}
            confirmButtonText="OK"
            timer={3000}
            timerProgressBar={true}
            onClose={() => setFollowSuccess(null)}
          />
        )}
      </div>
    </HelmetProvider>
  );
}