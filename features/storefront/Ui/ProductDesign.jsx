import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { AddToCart } from '../api/CartGet';
import { useCart } from '../handlers/keranjangCount';
import SweetAlert from './SweetAlert';
import { Loader2, ShoppingCart, Star, ImageOff, Plus, Minus } from 'lucide-react';

// Utility to sanitize name for URL
const sanitizeName = (name) => {
  return name
    ? name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    : 'unnamed-product';
};

// Utility to parse image URLs
const parseImageUrls = (imageData) => {
  if (!imageData) return ['https://placehold.co/300x200?text=Product'];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return ['https://placehold.co/300x200?text=Product'];
};

// Component for displaying "No Image" placeholder
const NoImage = () => (
  <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center rounded-lg">
    <ImageOff className="w-12 h-12 text-gray-400 mb-2" />
    <span className="text-gray-500 text-sm font-inter">Gambar Tidak Tersedia</span>
  </div>
);

// Format price to IDR
const formatPrice = (price) => {
  return Number.isFinite(price) && price >= 0
    ? new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
      }).format(price).replace('Rp', '').trim()
    : 'N/A';
};

const ProductDesign = ({ product, compact = false, flashSale = false, showDistance = false, theme = 'orange' }) => {
  const { refreshCartCount } = useCart();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedQuantity, setAddedQuantity] = useState(1);
  const [addedVariantName, setAddedVariantName] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [slideDirection, setSlideDirection] = useState(null);
  const [addToCartLoading, setAddToCartLoading] = useState(false);
  const [loadingVariantId, setLoadingVariantId] = useState(null);
  const [addToCartError, setAddToCartError] = useState(null);
  const [addToCartSuccess, setAddToCartSuccess] = useState(false);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [showStockEmptyAlert, setShowStockEmptyAlert] = useState(false);
  const [showVariantPopup, setShowVariantPopup] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [isImagePopupOpen, setIsImagePopupOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const dragRef = useRef(null);
  const imageRefs = useRef([]);

  // Product properties
  const productName = product.name || product.product_name || 'Unnamed Product';
  const productId = product.id;
  const hasVariants = product.variants && product.variants.length > 0;

  // Image handling
  const productImages = parseImageUrls(product.images || product.product_image_url || product.image);
  const defaultImage = productImages[0] || 'https://placehold.co/300x200?text=Product';
  const allImages = hasVariants
    ? product.variants.map((variant, index) => {
        const variantImage = variant.image || (Array.isArray(variant.variant_image_url) ? variant.variant_image_url[0] : variant.variant_image_url);
        return variantImage ? parseImageUrls(variantImage)[0] || productImages[index % productImages.length] || defaultImage : productImages[index % productImages.length] || defaultImage;
      })
    : productImages.length > 0
      ? productImages
      : [defaultImage];

  // Price and discount
  const finalPrice = hasVariants
    ? product.variants[currentImageIndex]?.final_price ||
      product.variants[currentImageIndex]?.variant_price ||
      product.variants[currentImageIndex]?.price ||
      product.finalPrice ||
      product.product_price ||
      product.price ||
      0
    : product.finalPrice || product.product_price || product.price || 0;

  const discountPercentage = hasVariants
    ? Math.abs(product.variants[currentImageIndex]?.discountPercentage || product.variants[currentImageIndex]?.applied_discount || 0)
    : Math.abs(product.discountPercentage || 0);

  // Variant, stock, and other details
  const variantName = hasVariants
    ? product.variants[currentImageIndex]?.name || product.variants[currentImageIndex]?.variant_name
    : null;

  const stock = Math.max(
    hasVariants
      ? product.variants[currentImageIndex]?.stock || product.variants[currentImageIndex]?.variant_stock || 0
      : product.stock || product.finalStock || 0,
    0
  );

  const rating = Number.isFinite(product.rating) || Number.isFinite(product.avg_rating)
    ? (product.rating || product.avg_rating || 0)
    : 0;
  const sold = Number.isFinite(product.sold) || Number.isFinite(product.terjual)
    ? (product.sold || product.terjual || 0)
    : 0;
  const sellerName = typeof product.seller === 'object' && product.seller ? product.seller.name || product.seller_name || 'Toko Tidak Diketahui' : product.seller || product.seller_name || 'Toko Tidak Diketahui';

  // Theme-based colors
  const themeColors = {
    yellow: {
      primary: 'text-yellow-600 hover:text-yellow-700',
      bgPrimary: 'bg-yellow-400 hover:bg-yellow-500',
      bgLight: 'bg-yellow-100',
      border: 'border-yellow-400 hover:border-yellow-500',
    },
    orange: {
      primary: 'text-orange-600 hover:text-orange-700',
      bgPrimary: 'bg-orange-400 hover:bg-orange-500',
      bgLight: 'bg-orange-100',
      border: 'border-orange-400 hover:border-orange-500',
    },
  };
  const colors = themeColors[theme] || themeColors.orange;

  // Auto-advance carousel for multiple images
  useEffect(() => {
    if (allImages.length > 1) {
      const interval = setInterval(() => {
        setCurrentImageIndex((prevIndex) => {
          const newIndex = (prevIndex + 1) % allImages.length;
          setSlideDirection('right');
          setIsImageLoading(true);
          return newIndex;
        });
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [allImages.length]);

  // Preload images
  useEffect(() => {
    if (allImages.length > 0 && allImages[currentImageIndex]) {
      const image = new Image();
      image.src = allImages[currentImageIndex];
      image.onload = () => setIsImageLoading(false);
      image.onerror = () => {
        console.error(`Failed to load image: ${allImages[currentImageIndex]}`);
        setIsImageLoading(false);
      };
    } else {
      setIsImageLoading(false);
    }
  }, [currentImageIndex, allImages]);

  // Reset quantity when variant changes
  useEffect(() => {
    setQuantity(1);
  }, [currentImageIndex]);

  // Event handlers
  const handleDragStart = (e) => {
    setIsDragging(true);
    const x = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
    setStartX(x);
    e.stopPropagation();
  };

  const handleDragMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnd = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    const x = e.type === 'touchend' ? e.changedTouches[0].clientX : e.clientX;
    const deltaX = x - startX;
    const threshold = 50;

    if (deltaX > threshold && allImages.length > 1) {
      setCurrentImageIndex((prevIndex) => {
        const newIndex = (prevIndex - 1 + allImages.length) % allImages.length;
        setSlideDirection('left');
        setIsImageLoading(true);
        return newIndex;
      });
    } else if (deltaX < -threshold && allImages.length > 1) {
      setCurrentImageIndex((prevIndex) => {
        const newIndex = (prevIndex + 1) % allImages.length;
        setSlideDirection('right');
        setIsImageLoading(true);
        return newIndex;
      });
    }
    e.stopPropagation();
  };

  const handleImageClick = (index, e) => {
    e.stopPropagation();
    setSlideDirection(index > currentImageIndex ? 'right' : 'left');
    setCurrentImageIndex(index);
    setIsImageLoading(true);
  };

  const handleProductClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/detail/produk/${sanitizeName(productName)}/${productId}`;
  };

  const handleImagePopupClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedImageIndex(currentImageIndex);
    setIsImagePopupOpen(true);
  };

  const handleCloseImagePopup = (e) => {
    e.stopPropagation();
    setIsImagePopupOpen(false);
    setSelectedImageIndex(null);
  };

  const handleQuantityChange = (delta, e) => {
    e.stopPropagation();
    setQuantity((prev) => {
      const newQuantity = prev + delta;
      if (newQuantity < 1) return 1;
      if (newQuantity > stock) return stock;
      return newQuantity;
    });
  };

  const handleAddToCart = async (e, variantId = null) => {
    e.stopPropagation();
    if (stock <= 0) {
      setShowStockEmptyAlert(true);
      return;
    }

    if (localStorage.getItem('isLoggedIn') !== 'true') {
      setShowLoginAlert(true);
      return;
    }

    if (hasVariants && !variantId) {
      setShowVariantPopup(true);
      return;
    }

    setAddToCartLoading(true);
    setLoadingVariantId(variantId || null);
    setAddToCartError(null);
    try {
      const payload = {
        productId: productId,
        qty: quantity,
        ...(variantId && { variantId }),
      };
      await AddToCart(payload);
      await refreshCartCount();
      setAddedQuantity(quantity);
      if (variantId) {
        const variantIndex = product.variants.findIndex((v) => v.id === variantId);
        if (variantIndex !== -1) {
          setAddedVariantName(
            product.variants[variantIndex]?.name || product.variants[variantIndex]?.variant_name || null
          );
        }
      }
      setAddToCartSuccess(true);
      setShowVariantPopup(false);
      setQuantity(1);
    } catch (err) {
      console.error('Error adding to cart:', err);
      if (err.message.includes('Autentikasi gagal')) {
        setAddToCartError('Sesi login telah berakhir. Silakan login kembali.');
        setShowLoginAlert(true);
      } else if (err.message.includes('Stock tidak cukup')) {
        setAddToCartError('Stok tidak cukup untuk jumlah yang diminta.');
      } else {
        setAddToCartError(err.message || 'Gagal menambahkan ke keranjang. Coba lagi nanti.');
      }
    } finally {
      setAddToCartLoading(false);
      setLoadingVariantId(null);
    }
  };

  const handleVariantSelect = (variantId, variantIndex, e) => {
    e.stopPropagation();
    setSelectedVariantId(variantId);
    setCurrentImageIndex(variantIndex);
    handleAddToCart(e, variantId);
  };

  const handleCloseVariantPopup = (e) => {
    e.stopPropagation();
    setShowVariantPopup(false);
    setSelectedVariantId(null);
    setLoadingVariantId(null);
    setQuantity(1);
  };

  const isPopupLoading = loadingVariantId !== null;

  return (
    <>
      <div
        className={`relative bg-white border rounded-lg overflow-hidden transition-all duration-200 hover:shadow-xl hover:-translate-y-1 ${
          flashSale ? colors.border : 'border-gray-200 hover:border-gray-300'
        } ${compact ? 'p-2' : 'p-4'} w-full flex flex-col`}
        role="article"
        aria-label={`Produk ${productName}`}
      >
        <div className="flex flex-col h-full">
          {/* Image Section */}
          <div
            className="relative w-full aspect-square overflow-hidden cursor-pointer"
            ref={dragRef}
            onTouchStart={allImages.length > 1 ? handleDragStart : undefined}
            onTouchMove={allImages.length > 1 ? handleDragMove : undefined}
            onTouchEnd={allImages.length > 1 ? handleDragEnd : undefined}
            onMouseDown={allImages.length > 1 ? handleDragStart : undefined}
            onMouseMove={allImages.length > 1 ? handleDragMove : undefined}
            onMouseUp={allImages.length > 1 ? handleDragEnd : undefined}
            onMouseLeave={allImages.length > 1 ? handleDragEnd : undefined}
            onClick={handleImagePopupClick}
          >
            {isImageLoading && (
              <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center rounded-lg">
                <Loader2 className="w-6 h-6 text-gray-400 animate-spin mr-2" />
                <span className="text-gray-400 text-sm">Memuat</span>
              </div>
            )}
            <div
              className="flex w-full h-full transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentImageIndex * 100}%)` }}
            >
              {allImages.map((image, idx) => (
                <div key={`${image}-${idx}`} className="w-full h-full flex-shrink-0">
                  {image ? (
                    <img
                      loading="lazy"
                      src={image}
                      alt={`Gambar ${productName} - ${hasVariants ? (product.variants[idx]?.name || product.variants[idx]?.variant_name || 'Varian') : `Image ${idx + 1}`}`}
                      className="w-full h-full object-contain rounded-lg"
                      onLoad={() => setIsImageLoading(false)}
                      onError={(e) => {
                        console.error(`Failed to load image: ${image}`);
                        e.target.src = 'https://placehold.co/300x200?text=Product';
                      }}
                    />
                  ) : (
                    <NoImage />
                  )}
                </div>
              ))}
            </div>
            {allImages.length > 1 && (
              <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex gap-2">
                {allImages.map((_, idx) => (
                  <button
                    key={idx}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      currentImageIndex === idx
                        ? flashSale
                          ? 'bg-orange-500 scale-125'
                          : colors.bgPrimary
                        : flashSale
                        ? 'bg-orange-200 hover:bg-orange-300'
                        : 'bg-gray-300 hover:bg-yellow-300'
                    }`}
                    onClick={(e) => handleImageClick(idx, e)}
                    aria-label={`Pilih gambar ${idx + 1}`}
                  />
                ))}
              </div>
            )}
            {discountPercentage > 0 && (
              <div className={`absolute top-2 right-2 text-white text-sm font-bold px-2 py-1 rounded-md shadow-sm ${flashSale ? 'bg-orange-500 animate-bounce' : 'bg-red-500'}`}>
                {discountPercentage}% OFF
              </div>
            )}
            {flashSale && (
              <div className="absolute top-2 left-2 bg-orange-500 text-white text-sm font-bold px-2 py-1 rounded-md shadow-sm animate-pulse">
                Flash Sale
              </div>
            )}
          </div>
          {/* Content Section */}
          <div className={`flex-1 flex flex-col justify-between space-y-3 ${compact ? 'p-2' : 'p-4'}`}>
            <div className="flex-1 flex flex-col justify-between space-y-2">
              <a
                href={`/detail/produk/${sanitizeName(productName)}/${productId}`}
                onClick={handleProductClick}
                className="block"
              >
                <h3
                  className={`font-inter font-semibold text-gray-900 ${compact ? 'text-base line-clamp-2' : 'text-lg line-clamp-2'} ${flashSale ? 'text-orange-600 hover:text-orange-700' : colors.primary}`}
                >
                  {productName}
                </h3>
              </a>
              <a
                href={`/detail/produk/${sanitizeName(productName)}/${productId}`}
                onClick={handleProductClick}
                className="block"
              >
                <div className="flex items-center space-x-2">
                  <div className={`flex items-baseline font-semibold ${colors.primary}`}>
                    <span className="text-sm mr-1">Rp</span>
                    <span className={`${compact ? 'text-lg' : 'text-xl'}`}>{formatPrice(finalPrice)}</span>
                  </div>
                  {discountPercentage > 0 && (
                    <div className={`${colors.bgLight} text-${colors.primary.split(' ')[0]} text-sm font-medium py-1 px-2 rounded-md`}>
                      {discountPercentage}% OFF
                    </div>
                  )}
                </div>
              </a>
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <div className="flex items-center bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 mr-1" />
                  <span>{rating.toFixed(1)}</span>
                </div>
                <div className="h-4 border-l border-gray-300 mx-1" />
                <span>{sold.toLocaleString('id-ID')} Terjual</span>
              </div>
              {!compact && (
                <div className="flex flex-col space-y-2">
                  {showDistance && (
                    <div className="text-sm text-gray-600">
                      Jarak: {product.distanceInKm ? `${product.distanceInKm} km` : 'N/A'}
                    </div>
                  )}
                  <div className="text-sm text-gray-600">Stok: {stock}</div>
                  <div className="text-sm text-gray-600 truncate">Seller: {sellerName}</div>
                </div>
              )}
            </div>
            {hasVariants && (
              <div className="flex justify-center">
                <button
                  className={`text-sm font-inter font-medium text-gray-800 hover:${colors.primary} transition-all duration-200 text-center w-full py-2 ${
                    flashSale ? 'text-orange-600 hover:text-orange-700' : ''
                  } ${stock <= 0 ? 'cursor-not-allowed text-gray-400' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (stock <= 0) {
                      setShowStockEmptyAlert(true);
                    } else {
                      setShowVariantPopup(true);
                    }
                  }}
                  disabled={stock <= 0}
                  aria-label={`Pilih varian ${variantName}`}
                  title={variantName}
                >
                  {variantName || 'Pilih Varian'}
                  <div className={`h-0.5 mt-1 mx-auto w-1/3 transition-all duration-300 ${flashSale ? 'bg-orange-600' : colors.bgPrimary}`} />
                </button>
              </div>
            )}
            <div className="flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <button
                  onClick={(e) => handleQuantityChange(-1, e)}
                  disabled={quantity <= 1 || stock <= 0}
                  className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-inter font-semibold transition-all duration-200 ${
                    quantity <= 1 || stock <= 0
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : flashSale
                      ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                      : `${colors.bgLight} ${colors.primary}`
                  }`}
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-base font-inter text-gray-800">{quantity}</span>
                <button
                  onClick={(e) => handleQuantityChange(1, e)}
                  disabled={quantity >= stock || stock <= 0}
                  className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-inter font-semibold transition-all duration-200 ${
                    quantity >= stock || stock <= 0
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                      : flashSale
                      ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                      : `${colors.bgLight} ${colors.primary}`
                  }`}
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <button
                onClick={(e) => handleAddToCart(e)}
                disabled={addToCartLoading || stock <= 0}
                className={`flex items-center justify-center w-10 h-10 rounded-full text-base font-inter font-semibold text-white transition-all duration-200 shadow-md hover:shadow-lg ${
                  addToCartLoading || stock <= 0
                    ? 'bg-gray-400 opacity-50 cursor-not-allowed'
                    : flashSale
                    ? 'bg-orange-600 hover:bg-orange-700'
                    : colors.bgPrimary
                }`}
                aria-label={`Tambah ${productName} ke keranjang`}
              >
                {addToCartLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <ShoppingCart className="w-5 h-5" />
                )}
              </button>
            </div>
            {addToCartError && (
              <p className="text-center text-sm text-red-500 font-inter mt-2">{addToCartError}</p>
            )}
          </div>
        </div>
      </div>
      {/* Alerts and Popups */}
      {addToCartSuccess && (
        <SweetAlert
          icon="success"
          title="Berhasil!"
          text={`${productName}${hasVariants ? ` (${addedVariantName || variantName || 'Varian'})` : ''} (${addedQuantity} unit) telah ditambahkan ke keranjang`}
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
            window.location.href = '/login';
          }}
          onClose={() => setShowLoginAlert(false)}
        />
      )}
      {showStockEmptyAlert && (
        <SweetAlert
          icon="warning"
          title="Stok Habis"
          text="Maaf, stok lagi kosong atau telah habis."
          confirmButtonText="OK"
          onClose={() => setShowStockEmptyAlert(false)}
        />
      )}
      {showVariantPopup && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-2xl">
            <h2 className="text-lg font-inter font-semibold text-gray-900 mb-4 text-center">
              Pilih Varian {productName}
            </h2>
            <div className="space-y-4 max-h-80 overflow-y-auto">
              {product.variants.map((variant, index) => {
                const variantImage = variant.image || (Array.isArray(variant.variant_image_url) ? variant.variant_image_url[0] : variant.variant_image_url) || defaultImage;
                const variantStock = Math.max(variant.stock || variant.variant_stock || 0, 0);
                const variantDiscount = Math.abs(variant.discountPercentage || variant.applied_discount || 0);
                const isVariantLoading = loadingVariantId === variant.id;
                const buttonDisabled = variantStock <= 0 || isPopupLoading;
                return (
                  <div key={variant.id} className="flex items-center justify-between">
                    <button
                      onClick={(e) => handleVariantSelect(variant.id, index, e)}
                      disabled={buttonDisabled}
                      className={`relative flex-1 text-left p-4 rounded-lg border transition-all duration-200 flex items-center justify-between ${
                        selectedVariantId === variant.id
                          ? flashSale
                            ? 'border-orange-600 bg-orange-50'
                            : `${colors.border} ${colors.bgLight}`
                          : variantStock <= 0 || isPopupLoading
                          ? 'border-gray-200 bg-gray-100 cursor-not-allowed opacity-50'
                          : 'border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {isVariantLoading && (
                        <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-lg z-10">
                          <Loader2 className="w-5 h-5 text-gray-500 animate-spin" />
                        </div>
                      )}
                      <div className={`flex-1 ${isVariantLoading ? 'opacity-0' : ''}`}>
                        <p className="text-base font-inter font-medium text-gray-800 text-center">
                          {variant.name || variant.variant_name || 'Varian Tanpa Nama'}
                        </p>
                        <p className="text-sm text-gray-600 text-center mt-1">
                          {formatPrice(variant.final_price || variant.variant_price || variant.price || 0)}
                        </p>
                        {variantDiscount > 0 && (
                          <p className="text-sm text-gray-600 text-center mt-1">{variantDiscount}% OFF</p>
                        )}
                        <p className="text-sm text-gray-600 text-center mt-1">Stok: {variantStock}</p>
                        {!(variant.image || variant.variant_image_url) && (
                          <p className="text-sm text-gray-400 text-center mt-1">Menggunakan gambar produk</p>
                        )}
                      </div>
                      <img
                        loading="lazy"
                        src={variantImage}
                        alt={`Varian ${variant.name || variant.variant_name || 'Varian'}`}
                        className={`w-12 h-12 object-cover rounded-lg ${isVariantLoading ? 'opacity-0' : ''}`}
                        onError={(e) => {
                          console.error(`Failed to load variant image: ${variantImage}`);
                          e.target.src = 'https://placehold.co/300x200?text=Product';
                        }}
                      />
                    </button>
                    <div className="ml-3 flex items-center space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuantityChange(-1, e);
                        }}
                        disabled={quantity <= 1 || variantStock <= 0 || isPopupLoading}
                        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-inter font-semibold transition-all duration-200 ${
                          quantity <= 1 || variantStock <= 0 || isPopupLoading
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            : flashSale
                            ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                            : `${colors.bgLight} ${colors.primary}`
                        }`}
                        aria-label="Kurangi jumlah varian"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-base font-inter text-gray-800">{quantity}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuantityChange(1, e);
                        }}
                        disabled={quantity >= variantStock || variantStock <= 0 || isPopupLoading}
                        className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-inter font-semibold transition-all duration-200 ${
                          quantity >= variantStock || variantStock <= 0 || isPopupLoading
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            : flashSale
                            ? 'bg-orange-100 text-orange-600 hover:bg-orange-200'
                            : `${colors.bgLight} ${colors.primary}`
                        }`}
                        aria-label="Tambah jumlah varian"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={handleCloseVariantPopup}
                disabled={isPopupLoading}
                className={`px-4 py-2 text-sm font-inter font-semibold rounded-md transition-all duration-200 ${
                  isPopupLoading
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
      {isImagePopupOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity duration-300"
          onClick={handleCloseImagePopup}
        >
          <div
            className="relative w-[500px] h-[500px] max-w-[90vw] max-h-[90vh] bg-white rounded-lg shadow-2xl overflow-hidden mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              loading="lazy"
              src={allImages[selectedImageIndex] || defaultImage}
              alt={`Full-size ${productName} - ${hasVariants ? (product.variants[selectedImageIndex]?.name || product.variants[selectedImageIndex]?.variant_name || 'Varian') : `Image ${selectedImageIndex + 1}`}`}
              className="w-full h-full object-contain"
              onError={(e) => {
                console.error(`Failed to load popup image: ${allImages[selectedImageIndex]}`);
                e.target.src = 'https://placehold.co/300x200?text=Product';
              }}
            />
            <button
              onClick={handleCloseImagePopup}
              className={`absolute top-2 right-2 rounded-full w-8 h-8 flex items-center justify-center text-lg font-inter font-semibold text-white transition-all duration-200 ${
                flashSale ? 'bg-orange-600 hover:bg-orange-700' : colors.bgPrimary
              }`}
              aria-label="Close image popup"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
};

ProductDesign.propTypes = {
  product: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    name: PropTypes.string,
    product_name: PropTypes.string,
    price: PropTypes.number,
    finalPrice: PropTypes.number,
    product_price: PropTypes.number,
    originalPrice: PropTypes.number,
    discountPercentage: PropTypes.number,
    rating: PropTypes.number,
    avg_rating: PropTypes.number,
    sold: PropTypes.number,
    terjual: PropTypes.number,
    image: PropTypes.string,
    images: PropTypes.oneOfType([PropTypes.arrayOf(PropTypes.string), PropTypes.string]),
    product_image_url: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
    stock: PropTypes.number,
    finalStock: PropTypes.number,
    seller: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
    seller_name: PropTypes.string,
    distanceInKm: PropTypes.number,
    variants: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        name: PropTypes.string,
        variant_name: PropTypes.string,
        price: PropTypes.number,
        final_price: PropTypes.number,
        variant_price: PropTypes.number,
        original_price: PropTypes.number,
        applied_discount: PropTypes.number,
        discountPercentage: PropTypes.number,
        image: PropTypes.string,
        variant_image_url: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
        stock: PropTypes.number,
        variant_stock: PropTypes.number,
      })
    ),
  }).isRequired,
  compact: PropTypes.bool,
  flashSale: PropTypes.bool,
  showDistance: PropTypes.bool,
  theme: PropTypes.string,
};

export default ProductDesign;