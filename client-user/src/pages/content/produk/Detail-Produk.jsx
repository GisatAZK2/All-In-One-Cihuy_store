import React, { lazy, Suspense } from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { ShoppingCart, CreditCard, Store, ChevronLeft, ChevronRight, X, Loader2, Star, CircleX, Tag, Truck, Heart, Share2, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import SweetAlert from '../../../Ui/SweetAlert';
import Error from '../../../layout/Error';
import Share from '../../../Ui/ShareProduk';
import { useProductDetail } from '../../../hooks/Produk/useDetailProduk';
import { initialCategories, getCategoryName, sanitizeCategoryName } from '../../../utils/Produk/ProdukDetailUtils';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));

// SellerSkeleton component for loading state
const SellerSkeleton = () => (
  <div className="flex items-center gap-4 animate-pulse">
    <div className="w-14 h-14 bg-gray-200 rounded-full"></div>
    <div className="flex-1">
      <div className="h-4 w-3/4 bg-gray-200 rounded mb-2"></div>
      <div className="h-3 w-full bg-gray-200 rounded mb-1"></div>
      <div className="h-3 w-1/2 bg-gray-200 rounded"></div>
    </div>
    <div className="h-8 w-24 bg-gray-200 rounded-full"></div>
  </div>
);

// DetailProduk component
export default function DetailProduk({ initialProduct = null }) {
  const navigate = useNavigate();
  const [wishlisted, setWishlisted] = React.useState(false);
  const [affiliateStatus, setAffiliateStatus] = React.useState('');

  const {
    product,
    suggestions,
    ratings,
    sellerInfo,
    loading,
    loadingSuggestions,
    loadingRatings,
    loadingSeller,
    error,
    errorSuggestions,
    errorRatings,
    errorSeller,
    currentImageIndex,
    currentVariantIndex,
    isZoomOpen,
    zoomTransform,
    quantity,
    addToCartLoading,
    checkoutLoading,
    addToCartError,
    addToCartSuccess,
    showLoginAlert,
    showStockAlert,
    showOwnStoreAlert,
    zoomImageSrc,
    displayedReviews,
    zoomImageRef,
    isOwnStore,
    price,
    currentImage,
    isStockAvailable,
    setCurrentImageIndex,
    setCurrentVariantIndex,
    setIsZoomOpen,
    setZoomTransform,
    setQuantity,
    setAddToCartError,
    setAddToCartSuccess,
    setShowLoginAlert,
    setShowStockAlert,
    setShowOwnStoreAlert,
    setZoomImageSrc,
    setDisplayedReviews,
    handleQuantityChange,
    incrementQuantity,
    decrementQuantity,
    handleAddToCart,
    handleCheckout,
    handleVisitStore,
    handleVariantClick,
    handleZoomOpen,
    handleZoomClose,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handlePrevImage,
    handleNextImage,
    formatPrice,
    formatDate,
  } = useProductDetail({ initialProduct });

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    if (ref) {
      sessionStorage.setItem('cihuy_affiliate_ref', ref);
      fetch(`/growth/affiliate/track/${encodeURIComponent(ref)}`, { method: 'POST' }).catch(() => {});
    }
  }, [product?.id]);

  const handleToggleWishlist = async () => {
    if (!product?.id) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setShowLoginAlert(true);
      return;
    }
    try {
      const res = await fetch('/growth/wishlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ product_id: product.id }),
      });
      const data = await res.json();
      if (res.ok) setWishlisted(Boolean(data.wishlisted));
    } catch {
      // ignore
    }
  };

  const handleCreateAffiliate = async () => {
    if (!product?.id) return;
    const token = localStorage.getItem('token');
    if (!token) {
      setShowLoginAlert(true);
      return;
    }
    try {
      const res = await fetch('/growth/affiliate/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        credentials: 'include',
        body: JSON.stringify({ product_id: product.id }),
      });
      const data = await res.json();
      if (res.ok && data?.link?.code) {
        const shareUrl = `${window.location.origin}${window.location.pathname}?ref=${data.link.code}`;
        navigator.clipboard?.writeText(shareUrl);
        setAffiliateStatus(`Link affiliate ${data.link.code} disalin!`);
        setTimeout(() => setAffiliateStatus(''), 3000);
      }
    } catch {
      // ignore
    }
  };

  // Get category name for display, with fallback for null/undefined product
  const categoryName = product ? getCategoryName(product.category_id) : 'Unknown Category';

  // Handle category button click
  const handleCategoryClick = () => {
    if (product?.category_id) {
      navigate(`/kategori/${sanitizeCategoryName(categoryName)}/${product.category_id}?categoryName=${encodeURIComponent(categoryName)}`);
    }
  };

  // Determine shipping label based on sellerInfo (from detailed seller fetch)
  const shippingLabel = sellerInfo?.is_delivery_available || sellerInfo?.delivery_fee > 0
    ? 'Ongkir Tersedia'
    : 'Tidak Ada Ongkir';

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-yellow-500 animate-spin" />
        <span className="mt-4 text-yellow-600 text-lg font-poppins font-medium">Memuat Produk...</span>
      </div>
    );
  }

  if (error || !product) {
    return <Error message={error || 'Produk tidak tersedia'} />;
  }

  // Filter variants to include only those with valid image URLs
  const validVariants = product.variants && product.variants.length > 0 
    ? product.variants.filter(variant => variant.image && typeof variant.image === 'string' && variant.image.trim() !== '') 
    : [];

  // Use product images if no valid variants
  const thumbnailItems = validVariants.length > 0 
    ? validVariants 
    : product.images.map(img => ({ image: img }));

  return (
    <HelmetProvider>
      <Helmet>
        <title>{product.name}</title>
        <meta name="description" content={product.description} />
      </Helmet>
      <div className="min-h-screen bg-[#FFFDF7] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white border border-[#DDE5EA] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row gap-6">
            {/* Image Section */}
            <div className="lg:w-1/2">
              <div className="relative w-full aspect-square overflow-hidden rounded-lg">
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-cover cursor-zoom-in"
                  loading="lazy"
                  onClick={() => handleZoomOpen(currentImage)}
                  onError={(e) => (e.target.src = 'https://placehold.co/300x200?text=Product')}
                />
                {thumbnailItems.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full hover:bg-opacity-70 transition"
                      aria-label="Next image"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>
              <div className="flex gap-2 mt-3 overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                {thumbnailItems.map((item, index) => (
                  <img
                    key={index}
                    src={item.image}
                    alt={`Thumbnail ${index}`}
                    className={`w-16 h-16 object-cover rounded-md cursor-pointer ${
                      index === (validVariants.length > 0 ? currentVariantIndex : currentImageIndex)
                        ? 'border-2 border-yellow-500'
                        : 'border border-gray-200 hover:border-yellow-300 transition'
                    }`}
                    loading="lazy"
                    onClick={() =>
                      validVariants.length > 0 ? handleVariantClick(index) : setCurrentImageIndex(index)
                    }
                    onError={(e) => (e.target.src = 'https://placehold.co/100x100?text=Thumbnail')}
                  />
                ))}
              </div>
            </div>

            {/* Product Details Section */}
            <div className="lg:w-1/2 flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-poppins font-semibold text-gray-900">{product.name}</h1>
                {isOwnStore && <span className="text-sm text-gray-500 ml-2">(Produk Anda)</span>}
              </div>
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-emerald-600" />
                <span className="text-sm font-inter text-gray-700">{categoryName}</span>
                <button
                  onClick={handleCategoryClick}
                  className="ml-2 px-3.5 py-1.5 text-xs font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C] rounded-[6px] hover:border-[#24333C] transition-colors flex items-center cursor-pointer"
                  disabled={!product.category_id}
                >
                  Lihat Kategori Produk
                </button>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${i < Math.floor(ratings.average_rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                    />
                  ))}
                  <span className="ml-1 text-sm text-gray-600">{ratings.average_rating.toFixed(1)}</span>
                </div>
                <span className="text-gray-300">|</span>
                <span className="text-sm text-gray-600">{ratings.total_reviews} Ulasan</span>
                <span className="text-gray-300">|</span>
                <span className="text-sm text-gray-600">
                  {product.sold > 0 ? `${product.sold} Terjual` : 'Belum Terjual'}
                </span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-2xl font-robotoSlab font-bold text-red-600">
                  Rp {formatPrice(price.discounted)}
                </span>
                {product.discount > 0 && (
                  <span className="text-sm text-gray-400 line-through">
                    Rp {formatPrice(price.original)}
                  </span>
                )}
                {product.discount > 0 && (
                  <span className="text-sm bg-red-600 text-white px-3 py-1 rounded-full">
                    {product.discount}% OFF
                  </span>
                )}
              </div>
              {product.variants && product.variants.length > 0 && (
                <div>
                  <h3 className="text-base font-poppins font-medium text-gray-700">Varian:</h3>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {product.variants.map((variant, index) => (
                      <button
                        key={variant.id}
                        onClick={() => handleVariantClick(index)}
                        className={`px-4 py-2 text-xs font-bold rounded-xl border transition cursor-pointer ${
                          currentVariantIndex === index
                            ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                            : 'bg-[#F8FAFC] border-[#DDE5EA] text-[#526470] hover:border-[#24333C]'
                        } ${variant.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                        disabled={variant.stock <= 0}
                      >
                        {variant.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <h3 className="text-base font-poppins font-medium text-gray-700">Jumlah:</h3>
                <div className="flex items-center gap-3 mt-2">
                  <button
                    onClick={decrementQuantity}
                    disabled={quantity <= 1 || !isStockAvailable || isOwnStore}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition text-xl font-bold"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={quantity}
                    onChange={handleQuantityChange}
                    className="w-16 text-center border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-base py-2"
                    min="1"
                    max={product.variants && product.variants.length > 0 ? product.variants[currentVariantIndex]?.stock : product.stock}
                    disabled={!isStockAvailable || isOwnStore}
                  />
                  <button
                    onClick={incrementQuantity}
                    disabled={
                      quantity >=
                        (product.variants && product.variants.length > 0 ? product.variants[currentVariantIndex]?.stock : product.stock) ||
                      !isStockAvailable ||
                      isOwnStore
                    }
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition text-xl font-bold"
                  >
                    +
                  </button>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Stok: {product.variants && product.variants.length > 0 ? product.variants[currentVariantIndex]?.stock : product.stock}
                </p>
                {!isStockAvailable && (
                  <div className="mt-2">
                    <span className="text-sm font-poppins font-medium text-white bg-red-600 px-3 py-1 rounded-full">
                      {product.variants && product.variants.length > 0 ? 'Stock Varian Telah Habis' : 'Stock Telah Habis'}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={handleAddToCart}
                  disabled={addToCartLoading || checkoutLoading || !isStockAvailable || isOwnStore}
                  className={`flex-1 py-3 px-6 text-sm font-bold rounded-xl border flex items-center justify-center transition cursor-pointer ${
                    addToCartLoading || checkoutLoading || !isStockAvailable || isOwnStore
                      ? 'bg-[#DDE5EA] border-[#DDE5EA] text-[#526470] cursor-not-allowed'
                      : 'bg-[#FFEEB3] border-[#24333C] text-[#24333C] hover:bg-[#ffe38a]'
                  }`}
                >
                  {addToCartLoading ? (
                    <span className="flex items-center">
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Menambahkan...
                    </span>
                  ) : (
                    <>
                      <ShoppingCart className="w-5 h-5 mr-2" />
                      Tambah ke Keranjang
                    </>
                  )}
                </button>
                <button
                  onClick={handleCheckout}
                  disabled={addToCartLoading || checkoutLoading || !isStockAvailable || isOwnStore}
                  className={`flex-1 py-3 px-6 text-sm font-bold rounded-xl flex items-center justify-center transition cursor-pointer ${
                    addToCartLoading || checkoutLoading || !isStockAvailable || isOwnStore
                      ? 'bg-[#DDE5EA] text-[#526470] cursor-not-allowed'
                      : 'bg-[#F47321] text-white hover:bg-[#D96218]'
                  }`}
                >
                  {checkoutLoading ? (
                    <span className="flex items-center">
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Memproses...
                    </span>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5 mr-2" />
                      Beli Sekarang
                    </>
                  )}
                </button>
              </div>
              {addToCartError && (
                <SweetAlert
                  icon="error"
                  title="Gagal!"
                  text={addToCartError}
                  confirmButtonText="OK"
                  onClose={() => setAddToCartError(null)}
                />
              )}
              {addToCartSuccess && (
                <SweetAlert
                  icon="success"
                  title="Berhasil!"
                  text={`${product.name} telah ditambahkan ke keranjang`}
                  confirmButtonText="OK"
                  timer={2000}
                  timerProgressBar={true}
                  onClose={() => setAddToCartSuccess(false)}
                />
              )}
              {showLoginAlert && (
                <SweetAlert
                  icon="warning"
                  title="ANDA PERLU LOGIN"
                  text="Silakan login terlebih dahulu untuk menambahkan produk ke keranjang."
                  confirmButtonText="SIAP"
                  cancelButtonText="Batal"
                  showCancelButton={true}
                  onConfirm={() => {
                    setShowLoginAlert(false);
                    navigate('/login');
                  }}
                  onClose={() => setShowLoginAlert(false)}
                />
              )}
              {showStockAlert && (
                <SweetAlert
                  icon="warning"
                  title="Stok Kosong"
                  text="Maaf, stok produk atau varian ini tidak tersedia."
                  confirmButtonText="OK"
                  onClose={() => setShowStockAlert(false)}
                />
              )}
              {showOwnStoreAlert && (
                <SweetAlert
                  icon="error"
                  title="Tidak Dapat Membeli"
                  text="Anda tidak dapat membeli barang dari toko sendiri."
                  confirmButtonText="OK"
                  onClose={() => setShowOwnStoreAlert(false)}
                />
              )}
              <Share product={product} />
              <div className="mt-3 flex flex-wrap gap-2 items-center">
                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    wishlisted ? 'bg-red-50 border-red-200 text-red-600' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                  {wishlisted ? 'Tersimpan di Wishlist' : 'Simpan Wishlist'}
                </button>
                <button
                  type="button"
                  onClick={handleCreateAffiliate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FFEEB3] bg-[#FFFDF7] text-[#24333C] text-xs font-semibold hover:bg-[#FFEEB3]"
                >
                  <Share2 className="w-4 h-4 text-[#F47321]" /> Bagikan Link Affiliate (Komisi 3%)
                </button>
                {affiliateStatus && <span className="text-xs text-emerald-700 font-medium">{affiliateStatus}</span>}
              </div>
            </div>
          </div>

          {/* Seller Section */}
          <div className="mt-4 bg-white rounded-2xl shadow-sm p-4 sm:p-6">
            <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Toko Penjual</h2>
            {loadingSeller ? (
              <SellerSkeleton />
            ) : errorSeller ? (
              <p className="text-sm text-red-500 font-inter">{errorSeller}</p>
            ) : (
              <div className="flex items-center gap-4 flex-wrap">
                <img
                  src={product.seller.store_image_url}
                  alt={product.seller.store_name}
                  className="w-14 h-14 rounded-full object-cover border border-gray-200"
                  loading="lazy"
                  onError={(e) => (e.target.src = 'https://via.placeholder.com/150?text=No+Image')}
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-poppins font-semibold text-gray-800">{product.seller.store_name}</h3>
                    {product.seller.is_verified_umkm && (
                      <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-full inline-flex items-center">
                        <ShieldCheck className="w-3 h-3 mr-1" aria-hidden="true" />
                        UMKM Terverifikasi
                      </span>
                    )}
                    {product.seller.is_official && (
                      <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded-full flex items-center">
                        <CheckCircle className="w-3 h-3 mr-1" aria-hidden="true" />
                        Official Store
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{product.seller.store_address}</p>
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < Math.floor(sellerInfo.rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                    <span>{sellerInfo.rating.toFixed(1)}</span>
                    <span className="text-gray-300 mx-2">|</span>
                    <span>{sellerInfo.followers} Pengikut</span>
                    <span className="text-gray-300 mx-2">|</span>
                    <span className={`flex items-center ${shippingLabel === 'Ongkir Tersedia' ? 'text-green-600' : 'text-gray-600'}`}>
                      <Truck className="w-4 h-4 mr-1" aria-hidden="true" />
                      {shippingLabel}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleVisitStore}
                  className="px-4 py-2 text-xs font-bold bg-[#24333C] text-[#FFEEB3] rounded-[8px] hover:bg-[#1B272E] transition-colors flex items-center cursor-pointer"
                >
                  <Store className="w-5 h-5 mr-2" />
                  Kunjungi Toko
                </button>
              </div>
            )}
          </div>

          {/* Product Description */}
          <div className="mt-4 bg-white rounded-2xl shadow-sm p-4 sm:p-6">
            <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Deskripsi Produk</h2>
            <p className="text-sm text-gray-600 font-inter whitespace-pre-wrap">
              {product.description || 'Tidak ada deskripsi tersedia.'}
            </p>
          </div>

          {/* Reviews Section */}
          <div className="mt-4 bg-white rounded-2xl shadow-sm p-4 sm:p-6">
            <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Ulasan Produk</h2>
            {loadingRatings ? (
              <div className="flex justify-center items-center">
                <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
                <span className="ml-2 text-yellow-600 text-sm font-poppins">Memuat Ulasan...</span>
              </div>
            ) : errorRatings ? (
              <p className="text-sm text-red-500 font-inter">{errorRatings}</p>
            ) : ratings.total_reviews > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-gray-200 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold text-yellow-600">{ratings.average_rating.toFixed(1)}</span>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-5 h-5 ${i < Math.round(ratings.average_rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">({ratings.total_reviews} ulasan)</span>
                </div>
                {ratings.ratings.slice(0, displayedReviews).map((review) => (
                  <div key={review.id} className="border-b border-gray-100 pb-4 last:border-b-0">
                    <div className="flex gap-3">
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                          <img
                            src={review.avatar || '/Logo-Aplikasi.svg'}
                            alt={review.user_name}
                            className="w-8 h-8 rounded-full object-cover"
                            loading="lazy"
                            onError={(e) => (e.target.src = 'https://via.placeholder.com/40?text=User')}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-gray-800">{review.user_name}</span>
                        </div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-4 h-4 ${i < Math.round(review.rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`}
                              />
                            ))}
                          </div>
                          <span className="text-sm text-gray-600">{review.rating.toFixed(1)}</span>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{review.review_text}</p>
                        {review.review_images && review.review_images.length > 0 && (
                          <div className="grid grid-cols-3 gap-2 mb-1">
                            {review.review_images.map((image, idx) => (
                              <img
                                key={idx}
                                src={image}
                                alt={`Review image ${idx + 1}`}
                                className="w-16 h-16 object-cover rounded-md border border-gray-200 cursor-zoom-in hover:opacity-90 transition"
                                loading="lazy"
                                onClick={() => handleZoomOpen(image)}
                                onError={(e) => (e.target.src = 'https://placehold.co/80x80?text=Review')}
                              />
                            ))}
                          </div>
                        )}
                        <p className="text-sm text-gray-500">{formatDate(review.created_at)}</p>
                        {review.rating_replies && review.rating_replies.length > 0 && (
                          <div className="mt-3 ml-2 pl-3 border-l-2 border-gray-200 relative">
                            <div className="absolute top-0 -left-1 w-1.5 h-1.5 bg-gray-200 rounded-full"></div>
                            {review.rating_replies.map((reply, index) => (
                              <div key={index} className="mb-3 last:mb-0">
                                <div className="flex gap-2 items-start">
                                  <div className="flex-shrink-0">
                                    <div className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center">
                                      <img
                                        src={reply.sellers.store_image_url || 'https://via.placeholder.com/32?text=Store'}
                                        alt={reply.sellers.store_name}
                                        className="w-6 h-6 rounded-full object-cover"
                                        loading="lazy"
                                        onError={(e) => (e.target.src = 'https://via.placeholder.com/32?text=Store')}
                                      />
                                    </div>
                                  </div>
                                  <div className="flex-1 bg-gray-50 p-2 rounded-md">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-sm font-medium text-gray-800">{reply.sellers.store_name}</span>
                                      <span className="text-sm text-gray-500">(Penjual)</span>
                                    </div>
                                    <p className="text-sm text-gray-600">{reply.reply_text}</p>
                                    <p className="text-sm text-gray-500 mt-1">{formatDate(reply.created_at)}</p>
                                  </div>
                                </div>
                                {index < review.rating_replies.length - 1 && (
                                  <div className="ml-3 mt-1 mb-1 h-3 border-l-2 border-gray-200 border-dashed"></div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {ratings.ratings.length > displayedReviews && (
                  <div className="text-center mt-3">
                    <button
                      onClick={() => setDisplayedReviews(ratings.ratings.length)}
                      className="px-4 py-2 text-sm font-poppins font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                    >
                      Lihat {ratings.ratings.length - displayedReviews} ulasan lainnya...
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-6">
                <CircleX className="w-12 h-12 mx-auto text-gray-400" />
                <p className="text-sm text-gray-600 font-inter mt-2">Belum ada ulasan untuk produk ini.</p>
              </div>
            )}
          </div>

          {/* Suggestions Section */}
          <div className="mt-4">
            <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Produk Terkait</h2>
            {loadingSuggestions ? (
              <div className="flex justify-center items-center">
                <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
                <span className="ml-2 text-yellow-600 text-sm font-poppins">Memuat Produk Terkait...</span>
              </div>
            ) : errorSuggestions ? (
              <p className="text-sm text-red-500 font-inter">{errorSuggestions}</p>
            ) : suggestions.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <Suspense fallback={<div className="col-span-full text-center py-6">Memuat saran produk...</div>}>
                  {suggestions.map((suggestion) => (
                    <ProductDesign key={suggestion.id} product={suggestion} />
                  ))}
                </Suspense>
              </div>
            ) : (
              <div className="text-center py-6">
                <CircleX className="w-12 h-12 mx-auto text-gray-400" />
                <p className="text-sm text-gray-600 font-inter mt-2">Tidak ada saran produk saat ini.</p>
              </div>
            )}
          </div>

          {/* Zoom Modal */}
          {isZoomOpen && (
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50"
              onClick={handleZoomClose}
            >
              <div
                className="relative max-w-4xl max-h-[80vh]"
                onClick={(e) => e.stopPropagation()}
                onWheel={handleWheel}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                ref={zoomImageRef}
              >
                <img
                  src={zoomImageSrc || currentImage}
                  alt={product.name}
                  className="w-full h-auto max-h-[80vh] object-contain"
                  loading="lazy"
                  style={{
                    transform: `scale(${zoomTransform.scale}) translate(${zoomTransform.x}px, ${zoomTransform.y}px)`,
                    transition: 'transform 0.2s ease-out',
                  }}
                  onError={(e) => (e.target.src = 'https://placehold.co/300x200?text=Image')}
                />
                <button
                  onClick={handleZoomClose}
                  className="absolute top-3 right-3 bg-[#F47321] text-white p-2 rounded-full hover:bg-[#D96218] transition-colors cursor-pointer"
                  aria-label="Close zoom"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </HelmetProvider>
  );
}

DetailProduk.propTypes = {
  initialProduct: PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string,
    description: PropTypes.string,
    price: PropTypes.number,
    stock: PropTypes.number,
    sold: PropTypes.number,
    category_id: PropTypes.string,
    keywords: PropTypes.arrayOf(PropTypes.string),
    images: PropTypes.arrayOf(PropTypes.string),
    seller: PropTypes.shape({
      id: PropTypes.string,
      store_name: PropTypes.string,
      store_image_url: PropTypes.string,
      store_address: PropTypes.string,
      is_official: PropTypes.bool,
      is_delivery_available: PropTypes.bool,
      delivery_fee: PropTypes.number,
    }),
    variants: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        price: PropTypes.number,
        stock: PropTypes.number,
        image: PropTypes.string,
      })
    ),
  }),
};