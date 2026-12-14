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
      <div className="mt-15 bg-gray-50 min-h-screen">
        {/* Store Header */}
        <div className="bg-white shadow-sm sticky top-0 z-10">
          <div className="max-w-[90%] mx-auto p-3">
            <div className="flex items-center space-x-3">
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-yellow-400 flex-shrink-0">
                {sellerData.store_image_url ? (
                  <img
                    src={sellerData.store_image_url}
                    alt={sellerData.store_name}
                    className="w-full h-full object-cover cursor-zoom-in"
                    onClick={handleImageZoomOpen}
                  />
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                    <ImageOff className="w-10 h-10 text-gray-400" />
                  </div>
                )}
              </div>
              <div className="flex-grow">
                <h1 className="text-lg font-bold text-gray-900 leading-tight">
                  {sellerData.store_name}
                  {isOwnStore && <span className="text-xs text-gray-500 ml-2">(Toko Anda)</span>}
                </h1>
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
                  <div className="flex items-center">
                    <Star className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" />
                    <span>{sellerData.rating.toFixed(1)}</span>
                  </div>
                  <span className="text-gray-300">|</span>
                  <span>{sellerData.followers} Pengikut</span>
                  <span className="text-gray-300">|</span>
                  <span>{ratings.total_reviews} Ulasan</span>
                </div>
              </div>
              {isOwnStore ? (
                <button
                  onClick={handleAccessStore}
                  className="px-3 py-1.5 text-sm font-medium rounded-full bg-yellow-400 text-white hover:bg-yellow-500 transition-colors whitespace-nowrap"
                >
                  AKSES SEKARANG
                </button>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  disabled={loadingFollow}
                  className={`px-3 py-1.5 text-sm font-medium rounded-full transition-colors whitespace-nowrap ${
                    loadingFollow
                      ? 'bg-gray-400 cursor-not-allowed'
                      : isFollowing
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      : 'bg-yellow-400 text-white hover:bg-yellow-500'
                  }`}
                >
                  {loadingFollow ? (
                    <span className="flex items-center justify-center">
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Memproses...
                    </span>
                  ) : isFollowing ? (
                    'Berhenti Ikuti'
                  ) : (
                    '+ Ikuti'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Store Navigation */}
        <div className="bg-white shadow-sm sticky top-16 z-10">
          <div className="max-w-[90%] mx-auto">
            <div className="flex border-b">
              <button
                className={`px-3 py-2 font-medium text-sm flex-1 text-center ${
                  activeTab === 'produk'
                    ? 'text-yellow-500 border-b-2 border-yellow-500'
                    : 'text-gray-600 hover:text-yellow-500'
                }`}
                onClick={() => setActiveTab('produk')}
              >
                Produk
              </button>
              <button
                className={`px-3 py-2 font-medium text-sm flex-1 text-center ${
                  activeTab === 'toko'
                    ? 'text-yellow-500 border-b-2 border-yellow-500'
                    : 'text-gray-600 hover:text-yellow-500'
                }`}
                onClick={() => setActiveTab('toko')}
              >
                Tentang Toko
              </button>
              <button
                className={`px-3 py-2 font-medium text-sm flex-1 text-center ${
                  activeTab === 'ulasan'
                    ? 'text-yellow-500 border-b-2 border-yellow-500'
                    : 'text-gray-600 hover:text-yellow-500'
                }`}
                onClick={() => setActiveTab('ulasan')}
              >
                Ulasan
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-[90%] mx-auto p-3">
          {activeTab === 'produk' ? (
            <>
              {/* Product Filters */}
              <div className="bg-white rounded-lg shadow-sm p-2 mb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-gray-700">Urutkan:</span>
                  <button
                    onClick={() => setSortBy('popular')}
                    className={`px-2 py-1 rounded-full ${
                      sortBy === 'popular' ? 'bg-yellow-100 text-yellow-600' : 'bg-white border hover:border-yellow-300'
                    }`}
                  >
                    Popular
                  </button>
                  <button
                    onClick={() => setSortBy('terbaru')}
                    className={`px-2 py-1 rounded-full ${
                      sortBy === 'terbaru' ? 'bg-yellow-100 text-yellow-600' : 'bg-white border hover:border-yellow-300'
                    }`}
                  >
                    Terbaru
                  </button>
                  <button
                    onClick={() => setSortBy('terlaris')}
                    className={`px-2 py-1 rounded-full ${
                      sortBy === 'terlaris' ? 'bg-yellow-100 text-yellow-600' : 'bg-white border hover:border-yellow-300'
                    }`}
                  >
                    Terlaris
                  </button>
                  <div className="relative" ref={dropdownRef}>
                    <button
                      onClick={togglePriceDropdown}
                      className={`px-2 py-1 rounded-full flex items-center gap-1 ${
                        sortBy === 'harga-termahal' || sortBy === 'harga-termurah'
                          ? 'bg-yellow-100 text-yellow-600'
                          : 'bg-white border hover:border-yellow-300'
                      }`}
                    >
                      Harga
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    {isPriceDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                        <button
                          onClick={() => handlePriceSort('harga-termurah')}
                          className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-yellow-50 hover:text-yellow-600"
                        >
                          Termurah
                        </button>
                        <button
                          onClick={() => handlePriceSort('harga-termahal')}
                          className="block w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-yellow-50 hover:text-yellow-600"
                        >
                          Termahal
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Product Grid */}
              {sortedProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 sm:gap-4">
                  <Suspense fallback={<div className="col-span-full text-center py-8">Memuat produk...</div>}>
                    {sortedProducts.map((product) => (
                      <div
                        key={product.id || product.productId}
                        onClick={() => handleProductClick(product.productId || product.id, product.product_name || product.name)}
                        className="cursor-pointer"
                      >
                        <ProductDesign
                          product={product} // Data already normalized in useDetailSeller
                          compact={true}
                          theme="yellow"
                        />
                      </div>
                    ))}
                  </Suspense>
                </div>
              ) : (
                <div className="bg-white rounded-lg p-6 text-center">
                  <Frown className="w-16 h-16 mx-auto text-gray-400" />
                  <p className="text-gray-500 mt-2">Tidak ada produk yang tersedia</p>
                </div>
              )}
            </>
          ) : activeTab === 'toko' ? (
            <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4">
              <h2 className="text-lg font-bold mb-4">Informasi Toko</h2>
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-gray-800">Nama Toko</h3>
                  <p className="text-gray-500 text-sm">{sellerData.store_name}</p>
                </div>
                <div>
                  <h3 className="font-medium text-gray-800">Alamat Toko</h3>
                  <p className="text-gray-500 text-sm">{sellerData.store_address}</p>
                </div>
                <div>
                  <h3 className="font-medium text-gray-800">Kontak</h3>
                  <p className="text-gray-500 text-sm">{sellerData.phone}</p>
                  <p className="text-gray-500 text-sm">{sellerData.name}</p>
                </div>
                <div>
                  <h3 className="font-medium text-gray-800">Bergabung Sejak</h3>
                  <p className="text-gray-500 text-sm">{sellerData.created_at}</p>
                </div>
                <div className="pt-4 border-t">
                  <h3 className="font-medium text-gray-800 mb-2">Lokasi Toko</h3>
                  {sellerData.latitude !== 0 && sellerData.longitude !== 0 ? (
                    <iframe
                      className="w-full aspect-video rounded-lg"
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
                    <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500 text-sm">Lokasi toko tidak tersedia</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-sm p-3 sm:p-4">
              <h2 className="text-lg font-bold text-gray-800 mb-4">Ulasan Toko</h2>
              {ratings.total_reviews > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3 border-b border-gray-200 pb-3 mb-4">
                    <div className="flex items-center gap-2 bg-yellow-50 px-3 py-1.5 rounded-lg">
                      <span className="text-lg font-semibold text-yellow-600">
                        {parseFloat(ratings.average_rating).toFixed(1)}
                      </span>
                      <div className="flex">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < Math.round(parseFloat(ratings.average_rating)) ? 'text-yellow-400' : 'text-gray-300'
                            }`}
                            fill="currentColor"
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-xs text-gray-500 font-medium">{ratings.total_reviews} Ulasan</span>
                  </div>
                  {ratings.ratings.slice(0, visibleReviews).map((review) => (
                    <div key={review.id} className="border-b border-gray-200 pb-4">
                      <div className="flex gap-3">
                        <div className="flex-shrink-0">
                          <img
                            src={review.users?.avatar || '/Logo-Aplikasi.svg'}
                            alt={review.users?.username || 'Pengguna Anonim'}
                            className="w-10 h-10 rounded-full object-cover border border-yellow-400"
                            onError={(e) => (e.target.src = 'https://placehold.co/40x40?text=User')}
                          />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-semibold text-gray-800">
                              {review.users?.username || 'Pengguna Anonim'}
                            </span>
                            <span className="text-xs text-gray-500">{formatDate(review.created_at)}</span>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star
                                  key={i}
                                  className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400' : 'text-gray-300'}`}
                                  fill="currentColor"
                                />
                              ))}
                            </div>
                            <span className="text-sm font-medium text-yellow-600">{review.rating.toFixed(1)}</span>
                          </div>
                          <p className="text-sm text-gray-700 mb-2 font-medium">
                            Produk: {review.products?.product_name || 'Produk tidak diketahui'}
                          </p>
                          <p className="text-sm text-gray-600 leading-relaxed">
                            {review.review_text || 'Tidak ada ulasan teks'}
                          </p>
                          {review.review_images && review.review_images.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {review.review_images.map((image, idx) => (
                                <img
                                  key={idx}
                                  src={image}
                                  alt={`Review image ${idx + 1}`}
                                  className="w-16 h-16 object-cover rounded-md border border-gray-200 hover:opacity-90 cursor-pointer transition-opacity"
                                  onError={(e) => (e.target.src = 'https://placehold.co/80x80?text=Review')}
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
                        onClick={handleLoadMore}
                        className="px-4 py-1.5 text-sm font-medium rounded-full bg-yellow-400 text-white hover:bg-yellow-500 transition-colors"
                      >
                        Lihat Lainnya
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Frown className="w-16 h-16 mx-auto text-gray-400" />
                  <p className="text-gray-500 mt-2 text-sm">Belum ada ulasan untuk toko ini</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Image Zoom Modal */}
        {isImageZoomOpen && sellerData.store_image_url && (
          <div
            className="fixed inset-0 bg-opacity-90 backdrop-blur-sm flex items-center justify-center z-50"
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
                className="w-full h-auto max-h-[80vh] object-contain"
                style={{
                  transform: `scale(${zoomTransform.scale}) translate(${zoomTransform.x}px, ${zoomTransform.y}px)`,
                  transition: 'transform 0.1s',
                }}
              />
              <button
                onClick={handleImageZoomClose}
                className="absolute top-4 right-4 bg-yellow-400 text-gray-900 rounded-full w-8 h-8 flex items-center justify-center text-lg shadow-lg hover:bg-yellow-500 transition-colors"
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