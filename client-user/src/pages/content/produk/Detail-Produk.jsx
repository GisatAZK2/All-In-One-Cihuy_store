import React, { lazy, Suspense } from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { ShoppingCart, CreditCard, Store, ChevronLeft, ChevronRight, ArrowLeft, X, Loader2, Star, CircleX, Tag, Heart, ShieldCheck, MessageCircle, Minus, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import SweetAlert from '../../../Ui/SweetAlert';
import Error from '../../../layout/Error';
import Share from '../../../Ui/ShareProduk';
import ChatModal from '../StatusPesanan/ChatModal';
import { getChatList, sendMessage } from '../../../api/ChatGet';
import { getWishlist, toggleWishlist } from '../../../api/WishlistGet';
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
  const [wishlistError, setWishlistError] = React.useState('');
  const [mobilePurchaseMode, setMobilePurchaseMode] = React.useState(null);
  const [isMobilePurchaseSheetOpen, setIsMobilePurchaseSheetOpen] = React.useState(false);
  const [isRecommendationsVisible, setIsRecommendationsVisible] = React.useState(false);
  const [desktopChatSession, setDesktopChatSession] = React.useState(null);
  const [isStartingProductChat, setIsStartingProductChat] = React.useState(false);
  const wasMobilePurchaseSheetOpenRef = React.useRef(false);
  const mobileSheetCloseRef = React.useRef(null);
  const mobileSheetRef = React.useRef(null);
  const recommendationsRef = React.useRef(null);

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

  React.useEffect(() => {
    if (!product?.id) return undefined;
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (!token) {
      setWishlisted(false);
      return undefined;
    }

    let active = true;
    getWishlist()
      .then((items) => {
        if (active) setWishlisted(items.some((item) => item.product_id === product.id));
      })
      .catch(() => {
        if (active) setWishlisted(false);
      });

    return () => { active = false; };
  }, [product?.id]);

  const handleToggleWishlist = async () => {
    if (!product?.id) return;
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (!token) {
      setShowLoginAlert(true);
      return;
    }
    try {
      const data = await toggleWishlist(product.id);
      setWishlisted(Boolean(data.wishlisted));
      setWishlistError('');
    } catch (error) {
      setWishlistError(error.message || 'Wishlist gagal diperbarui. Silakan coba lagi.');
    }
  };

  const handleAskAboutProduct = async () => {
    if (localStorage.getItem('isLoggedIn') !== 'true') {
      setShowLoginAlert(true);
      return;
    }
    if (window.matchMedia('(max-width: 767px)').matches) {
      navigate(`/chat?product=${encodeURIComponent(product.id)}`);
      return;
    }

    setIsStartingProductChat(true);
    try {
      const message = await sendMessage({ sender_type: 'user', body: String(product.id), type: 'product' });
      const chatResponse = await getChatList();
      const chats = Array.isArray(chatResponse) ? chatResponse : chatResponse?.chats || [];
      const chat = chats.find((item) => item.id === message.chat_id);
      setDesktopChatSession({
        id: message.chat_id,
        sellerId: chat?.seller_id || product.seller?.id,
        storeName: chat?.store_name || product.seller?.store_name || 'Penjual',
        storeImage: chat?.store_image_url || product.seller?.store_image_url || '/placeholder-store.png',
      });
    } catch (chatError) {
      setAddToCartError(chatError.message || 'Gagal memulai chat dengan penjual.');
    } finally {
      setIsStartingProductChat(false);
    }
  };

  const showChatAlert = React.useCallback((_type, _title, message) => {
    setAddToCartError(message);
  }, [setAddToCartError]);

  // Get category name for display, with fallback for null/undefined product
  const categoryName = product ? getCategoryName(product.category_id) : 'Unknown Category';

  // Handle category button click
  const handleCategoryClick = () => {
    if (product?.category_id) {
      navigate(`/kategori/${sanitizeCategoryName(categoryName)}/${product.category_id}?categoryName=${encodeURIComponent(categoryName)}`);
    }
  };

  const availableStock = product?.variants?.length
    ? product.variants[currentVariantIndex]?.stock || 0
    : product?.stock || 0;

  const closeMobilePurchaseSheet = () => {
    setIsMobilePurchaseSheetOpen(false);
  };

  const openMobilePurchaseSheet = (mode) => {
    setAddToCartSuccess(false);
    setMobilePurchaseMode(mode);
    setIsMobilePurchaseSheetOpen(true);
  };

  React.useEffect(() => {
    const target = recommendationsRef.current;
    if (!target || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setIsRecommendationsVisible(entry.isIntersecting);
    }, { threshold: 0.01 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [loading]);

  React.useEffect(() => {
    if (!isMobilePurchaseSheetOpen) return undefined;
    mobileSheetCloseRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMobilePurchaseSheet();
      if (event.key !== 'Tab') return;
      const focusable = mobileSheetRef.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobilePurchaseSheetOpen]);

  React.useEffect(() => {
    if (isMobilePurchaseSheetOpen) {
      wasMobilePurchaseSheetOpenRef.current = true;
      return;
    }
    if (!wasMobilePurchaseSheetOpenRef.current) return;
    wasMobilePurchaseSheetOpenRef.current = false;
    const action = mobilePurchaseMode === 'cart' ? 'cart' : 'checkout';
    requestAnimationFrame(() => document.querySelector(`[data-mobile-purchase-action="${action}"]`)?.focus());
  }, [isMobilePurchaseSheetOpen, mobilePurchaseMode]);

  React.useEffect(() => {
    if (!isMobilePurchaseSheetOpen || mobilePurchaseMode !== 'cart' || !addToCartSuccess) return;
    setIsMobilePurchaseSheetOpen(false);
  }, [isMobilePurchaseSheetOpen, mobilePurchaseMode, addToCartSuccess]);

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

  const handleImageStep = (direction) => {
    if (validVariants.length > 1) {
      const activeVariantId = product.variants[currentVariantIndex]?.id;
      const currentVisibleIndex = validVariants.findIndex((variant) => variant.id === activeVariantId);
      const safeCurrentIndex = currentVisibleIndex >= 0 ? currentVisibleIndex : 0;
      const nextVisibleIndex = (safeCurrentIndex + direction + validVariants.length) % validVariants.length;
      const nextVariantIndex = product.variants.findIndex(
        (variant) => variant.id === validVariants[nextVisibleIndex].id
      );

      if (nextVariantIndex >= 0) {
        setCurrentVariantIndex(nextVariantIndex);
        setCurrentImageIndex(0);
        setQuantity(1);
      }
      return;
    }

    if (product.images.length > 1) {
      (direction > 0 ? handleNextImage : handlePrevImage)();
    }
  };

  return (
    <HelmetProvider>
      <Helmet>
        <title>{product.name}</title>
        <meta name="description" content={product.description} />
      </Helmet>
      <div className="min-h-screen bg-[#FFFDF7] px-0 pt-1 pb-36 sm:px-6 sm:py-8 sm:pb-8 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="relative flex w-full flex-col gap-6 border-x-0 border-y border-[#DDE5EA] bg-white p-2 sm:rounded-2xl sm:border sm:p-6 lg:flex-row">
            <div className="absolute right-3 top-3 z-30 flex items-center gap-2">
              <Share product={product} />
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={wishlisted ? 'Hapus dari Wishlist' : 'Simpan ke Wishlist'}
                title={wishlisted ? 'Hapus dari Wishlist' : 'Simpan ke Wishlist'}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] md:h-auto md:w-auto md:gap-1.5 md:rounded-lg md:px-3 md:py-1.5 md:text-xs md:font-semibold ${
                  wishlisted ? 'bg-red-50 border-red-200 text-red-600' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                <Heart className={`h-5 w-5 md:h-4 md:w-4 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} aria-hidden="true" />
                <span className="hidden md:inline">{wishlisted ? 'Tersimpan di Wishlist' : 'Simpan Wishlist'}</span>
              </button>
            </div>
            {wishlistError && (
              <p role="alert" className="absolute right-3 top-14 z-30 max-w-[260px] rounded-lg border border-red-200 bg-white px-3 py-2 text-xs text-red-700 shadow-sm">
                {wishlistError}
              </p>
            )}
            {/* Image Section */}
            <div className="lg:w-1/2 pt-0">
              <button
                type="button"
                onClick={() => navigate('/home?sort=Semua')}
                className="mb-2 hidden min-h-10 items-center gap-2 rounded-lg border border-[#DDE5EA] bg-white px-3 text-sm font-semibold text-[#24333C] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] md:inline-flex"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Kembali ke Beranda
              </button>
              <div className="relative w-full aspect-square overflow-hidden rounded-lg">
                <button
                  type="button"
                  onClick={() => navigate('/home?sort=Semua')}
                  aria-label="Kembali ke beranda"
                  title="Kembali ke beranda"
                  className="absolute left-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DDE5EA] bg-white/95 text-[#24333C] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] md:hidden"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-contain cursor-zoom-in"
                  loading="lazy"
                  onClick={() => handleZoomOpen(currentImage)}
                  onError={(e) => (e.target.src = 'https://placehold.co/300x200?text=Product')}
                />
                {thumbnailItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleImageStep(-1)}
                      className="absolute left-2 top-1/2 z-10 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full opacity-100 hover:bg-opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition cursor-pointer"
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleImageStep(1)}
                      className="absolute right-2 top-1/2 z-10 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-3 rounded-full opacity-100 hover:bg-opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition cursor-pointer"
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
                    className={`w-16 h-16 object-contain rounded-md cursor-pointer ${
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
            <div className="lg:w-1/2 flex flex-col gap-4 lg:pt-12">
              <div className="flex items-center gap-1">
                <h1 className="text-xl sm:text-2xl font-poppins font-semibold text-gray-900">{product.name}</h1>
                {isOwnStore && <span className="text-sm text-gray-500 ml-2">(Produk Anda)</span>}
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
                {price.original > price.discounted && (
                  <span className="text-sm text-gray-400 line-through">
                    Rp {formatPrice(price.original)}
                  </span>
                )}
                {price.discountPercentage > 0 && (
                  <span className="text-sm bg-red-600 text-white px-3 py-1 rounded-full">
                    {price.discountPercentage}% OFF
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
              <div className="hidden md:block">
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
              <div className="hidden flex-wrap gap-3 md:flex">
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
            </div>
          </div>

          {/* Seller Section */}
          <div className="mt-3 w-full border-y border-[#DDE5EA] bg-white p-4 shadow-none sm:mt-4 sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm">
            <h2 className="mb-3 text-xs font-bold uppercase text-[#526470]">Toko Penjual</h2>
            {loadingSeller ? (
              <SellerSkeleton />
            ) : errorSeller ? (
              <p className="text-sm text-red-500 font-inter">{errorSeller}</p>
            ) : (
              <div className="flex items-start gap-3">
                <img
                  src={product.seller.store_image_url}
                  alt={product.seller.store_name}
                  className="h-14 w-14 shrink-0 rounded-full border border-[#DDE5EA] object-cover"
                  loading="lazy"
                  onError={(e) => (e.target.src = 'https://via.placeholder.com/150?text=No+Image')}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold leading-tight text-[#24333C]">{product.seller.store_name}</h3>
                    {product.seller.is_verified_umkm && (
                      <span className="inline-flex items-center rounded-md bg-[#E8F4F0] px-2 py-1 text-[10px] font-semibold text-[#206B52]">
                        <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
                        UMKM Terverifikasi
                      </span>
                    )}
                    {product.seller.is_official && (
                      <span className="flex items-center rounded-md bg-[#EDF2F7] px-2 py-1 text-[10px] font-semibold text-[#40586C]">
                        <CheckCircle className="mr-1 h-3 w-3" aria-hidden="true" />
                        Official Store
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#526470]">
                    <div className="flex" aria-label={`${sellerInfo.rating.toFixed(1)} dari 5 bintang`}>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${i < Math.floor(sellerInfo.rating) ? 'fill-[#F47321] text-[#F47321]' : 'text-[#DDE5EA]'}`}
                        />
                      ))}
                    </div>
                    <span className="font-semibold text-[#24333C]">{sellerInfo.rating.toFixed(1)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{sellerInfo.followers} Pengikut</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleAskAboutProduct}
                      disabled={isStartingProductChat}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F47321] px-2 text-xs font-bold text-white transition-colors hover:bg-[#D96218] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                    >
                      {isStartingProductChat ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <MessageCircle className="h-4 w-4" aria-hidden="true" />}
                      Hubungi Penjual
                    </button>
                    <button
                      type="button"
                      onClick={handleVisitStore}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#24333C] px-2 text-xs font-bold text-[#FFEEB3] transition-colors hover:bg-[#1B272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
                    >
                      <Store className="h-4 w-4" aria-hidden="true" />
                      Kunjungi Toko
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Product Description */}
          <div className="mt-3 w-full border-y border-[#DDE5EA] bg-white p-4 shadow-none sm:mt-4 sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm">
            <h2 className="mb-2 text-xl font-extrabold text-[#24333C]">Deskripsi Produk</h2>
            <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-[#526470]">
              <Tag className="h-4 w-4 text-[#8EA8C3]" aria-hidden="true" />
              <span>Kategori:</span>
              <button
                type="button"
                onClick={handleCategoryClick}
                className="font-semibold text-[#24333C] underline decoration-[#8EA8C3] underline-offset-2 hover:text-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
                disabled={!product.category_id}
              >
                {categoryName}
              </button>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#526470]">
              {product.description || 'Tidak ada deskripsi tersedia.'}
            </p>
          </div>

          {/* Reviews Section */}
          <div className="mt-3 w-full border-y border-[#DDE5EA] bg-white p-4 shadow-none sm:mt-4 sm:rounded-2xl sm:border sm:p-6 sm:shadow-sm">
            <h2 className="mb-3 text-xl font-extrabold text-[#24333C]">Ulasan Produk</h2>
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
                            className="w-8 h-8 rounded-full object-contain"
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
                                className="w-16 h-16 object-contain rounded-md border border-gray-200 cursor-zoom-in hover:opacity-90 transition"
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
                                        className="w-6 h-6 rounded-full object-contain"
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
          <div ref={recommendationsRef} className="mt-4 w-full overflow-hidden">
            <h2 className="mb-4 px-4 text-lg font-poppins font-semibold text-gray-900 sm:px-0">Produk Terkait</h2>
            {loadingSuggestions ? (
              <div className="flex justify-center items-center">
                <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
                <span className="ml-2 text-yellow-600 text-sm font-poppins">Memuat Produk Terkait...</span>
              </div>
            ) : errorSuggestions ? (
              <p className="text-sm text-red-500 font-inter">{errorSuggestions}</p>
            ) : suggestions.length > 0 ? (
              <>
                <div className="home-product-grid mx-0 grid grid-cols-2 auto-rows-fr gap-2 px-1 pt-3 md:grid-cols-3 md:gap-4 md:px-0 md:pt-0 lg:grid-cols-4">
                  <Suspense fallback={<div className="col-span-full text-center py-6">Memuat saran produk...</div>}>
                    {suggestions.map((suggestion) => (
                      <ProductDesign key={suggestion.id} product={suggestion} />
                    ))}
                  </Suspense>
                </div>
                <p role="status" className="py-4 text-center text-xs font-medium text-[#526470]">
                  Tidak ada lagi produk yang ingin ditampilkan.
                </p>
              </>
            ) : (
              <div className="text-center py-6">
                <CircleX className="w-12 h-12 mx-auto text-gray-400" />
                <p className="text-sm text-gray-600 font-inter mt-2">Tidak ada saran produk saat ini.</p>
              </div>
            )}
          </div>

          {!isRecommendationsVisible && !isMobilePurchaseSheetOpen && (
            <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-[#DDE5EA] bg-white px-3 py-1.5 shadow-[0_-4px_14px_rgba(36,51,60,0.12)] md:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAskAboutProduct}
                  aria-label="Tanya penjual tentang produk"
                  title="Tanya penjual"
                  disabled={isStartingProductChat}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDE5EA] bg-white text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:cursor-wait disabled:opacity-50"
                >
                  {isStartingProductChat ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <MessageCircle className="h-5 w-5" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  onClick={() => openMobilePurchaseSheet('cart')}
                  data-mobile-purchase-action="cart"
                  aria-label="Masukkan ke Keranjang"
                  title="Masukkan ke Keranjang"
                  disabled={!isStockAvailable || isOwnStore || addToCartLoading || checkoutLoading}
                  className="inline-flex min-h-10 min-w-0 flex-[1.7] items-center justify-center gap-0.5 whitespace-nowrap rounded-lg border border-[#24333C] bg-[#FFEEB3] px-0.5 text-[10px] font-bold text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap text-[10px]">Masukkan Ke Keranjang</span>
                </button>
                <button
                  type="button"
                  onClick={() => openMobilePurchaseSheet('checkout')}
                  data-mobile-purchase-action="checkout"
                  aria-label="Beli Sekarang"
                  title="Beli Sekarang"
                  disabled={!isStockAvailable || isOwnStore || addToCartLoading || checkoutLoading}
                  className="inline-flex min-h-10 min-w-0 flex-1 items-center justify-center gap-0.5 whitespace-nowrap rounded-lg bg-[#F47321] px-0.5 text-[10px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap text-[10px]">Beli Sekarang</span>
                </button>
              </div>
            </div>
          )}

          {isMobilePurchaseSheetOpen && (
            <div
              className="fixed inset-0 z-[70] flex items-end bg-[#24333C]/60 md:hidden"
              onMouseDown={(event) => event.target === event.currentTarget && closeMobilePurchaseSheet()}
            >
              <section
                ref={mobileSheetRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="mobile-purchase-title"
                className="max-h-[86dvh] w-full overscroll-contain overflow-y-auto rounded-t-2xl bg-white shadow-2xl"
              >
                <header className="flex items-center justify-between border-b border-[#E8EDF0] px-4 py-3">
                  <h2 id="mobile-purchase-title" className="text-base font-bold text-[#24333C]">
                    {mobilePurchaseMode === 'cart' ? 'Tambah ke Keranjang' : 'Beli Sekarang'}
                  </h2>
                  <button
                    ref={mobileSheetCloseRef}
                    type="button"
                    onClick={closeMobilePurchaseSheet}
                    aria-label="Tutup pilihan produk"
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </header>

                <div className="space-y-4 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={currentImage}
                      alt={product.name}
                      className="h-20 w-20 shrink-0 rounded-lg bg-[#F1F4F6] object-contain p-1"
                      onError={(event) => { event.currentTarget.src = 'https://placehold.co/300x200?text=Product'; }}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 text-sm font-bold text-[#24333C]">{product.name}</h3>
                      {product.variants?.length > 0 && (
                        <p className="mt-1 truncate text-xs text-[#526470]">
                          Varian: {product.variants[currentVariantIndex]?.name}
                        </p>
                      )}
                      <p className="mt-1 text-sm font-extrabold text-[#F47321]">Rp {formatPrice(price.discounted)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-y border-[#E8EDF0] py-3">
                    <div>
                      <p className="text-sm font-bold text-[#24333C]">Jumlah</p>
                      <p className="mt-0.5 text-xs text-[#526470]" role="status">
                        Stok tersedia: {availableStock}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={decrementQuantity}
                        disabled={quantity <= 1 || !isStockAvailable || isOwnStore}
                        aria-label="Kurangi jumlah"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DDE5EA] text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <input
                        type="number"
                        value={quantity}
                        onChange={handleQuantityChange}
                        aria-label="Jumlah produk"
                        min="1"
                        max={availableStock}
                        disabled={!isStockAvailable || isOwnStore}
                        className="h-11 w-14 rounded-lg border border-[#DDE5EA] text-center text-base text-[#24333C] focus:outline-none focus:ring-2 focus:ring-[#F47321] disabled:bg-[#F1F4F6]"
                      />
                      <button
                        type="button"
                        onClick={incrementQuantity}
                        disabled={quantity >= availableStock || !isStockAvailable || isOwnStore}
                        aria-label="Tambah jumlah"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#DDE5EA] text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                <footer className="border-t border-[#E8EDF0] bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    onClick={mobilePurchaseMode === 'cart' ? handleAddToCart : handleCheckout}
                    disabled={addToCartLoading || checkoutLoading || !isStockAvailable || isOwnStore}
                    className={`inline-flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] disabled:cursor-not-allowed disabled:opacity-50 ${mobilePurchaseMode === 'cart' ? 'bg-[#FFEEB3] text-[#24333C]' : 'bg-[#F47321] text-white'}`}
                  >
                    {addToCartLoading || checkoutLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : mobilePurchaseMode === 'cart' ? (
                      <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                    )}
                    {addToCartLoading ? 'Menambahkan...' : checkoutLoading ? 'Memproses...' : mobilePurchaseMode === 'cart' ? 'Masukkan Ke Keranjang' : 'Beli Sekarang'}
                  </button>
                </footer>
              </section>
            </div>
          )}

          {desktopChatSession && (
            <ChatModal
              isOpen
              onClose={() => setDesktopChatSession(null)}
              chatId={desktopChatSession.id}
              sellerId={desktopChatSession.sellerId}
              storeName={desktopChatSession.storeName}
              storeImage={desktopChatSession.storeImage}
              userId={localStorage.getItem('userId')}
              showAlert={showChatAlert}
            />
          )}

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
