import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { AddToCart } from '../api/CartGet';
import { useCart } from '../handlers/keranjangCount';
import SweetAlert from './SweetAlert';
import { Loader2, ShoppingCart, Star, ImageOff, Plus, Minus, MapPin, X } from 'lucide-react';

const sanitizeName = (name) =>
  name
    ? name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
    : 'unnamed-product';

const parseImageUrls = (imageData) => {
  if (!imageData) return [];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return [];
};

const NoImage = () => (
  <div className="w-full h-full bg-[#F8FAFC] flex flex-col items-center justify-center text-[#8EA8C3] p-4">
    <ImageOff className="w-9 h-9 mb-1.5" />
    <span className="text-[11px] font-semibold">Foto Produk UMKM</span>
  </div>
);

const formatPrice = (price) => {
  return Number.isFinite(price) && price >= 0
    ? new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
      })
        .format(price)
        .replace('Rp', '')
        .trim()
    : '0';
};

const ProductDesign = ({ product, compact = false, flashSale = false, showDistance = false }) => {
  const { refreshCartCount } = useCart() || { refreshCartCount: async () => {} };
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedQuantity, setAddedQuantity] = useState(1);
  const [addedVariantName, setAddedVariantName] = useState(null);
  const [failedImages, setFailedImages] = useState({});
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

  const productName = product.name || product.product_name || 'Produk UMKM';
  const productId = product.id;
  const hasVariants = product.variants && product.variants.length > 0;

  const productImages = parseImageUrls(product.images || product.product_image_url || product.image);
  const defaultImage = productImages[0] || '';
  const allImages = hasVariants
    ? product.variants.map((variant, index) => {
        const variantImage =
          variant.image ||
          (Array.isArray(variant.variant_image_url)
            ? variant.variant_image_url[0]
            : variant.variant_image_url);
        return variantImage
          ? parseImageUrls(variantImage)[0] ||
              productImages[index % productImages.length] ||
              defaultImage
          : productImages[index % productImages.length] || defaultImage;
      })
    : productImages;

  const finalPrice = hasVariants
    ? product.variants[currentImageIndex]?.final_price ||
      product.variants[currentImageIndex]?.variant_price ||
      product.variants[currentImageIndex]?.price ||
      product.finalPrice ||
      product.product_price ||
      product.price ||
      0
    : product.finalPrice || product.product_price || product.price || 0;

  const originalPrice = Number(product.original_price || product.originalPrice || product.product_price || finalPrice);

  const discountPercentage = hasVariants
    ? Math.abs(
        product.variants[currentImageIndex]?.discountPercentage ||
          product.variants[currentImageIndex]?.applied_discount ||
          0
      )
    : Math.abs(product.discountPercentage || 0);

  const variantName = hasVariants
    ? product.variants[currentImageIndex]?.name || product.variants[currentImageIndex]?.variant_name
    : null;

  const stock = Math.max(
    hasVariants
      ? product.variants[currentImageIndex]?.stock ||
          product.variants[currentImageIndex]?.variant_stock ||
          0
      : product.stock || product.finalStock || 0,
    0
  );

  const rating =
    Number.isFinite(product.rating) || Number.isFinite(product.avg_rating)
      ? product.rating || product.avg_rating || 0
      : 0;
  const sold =
    Number.isFinite(product.sold) || Number.isFinite(product.terjual)
      ? product.sold || product.terjual || 0
      : 0;
  const sellerName =
    typeof product.seller === 'object' && product.seller
      ? product.seller.name || product.seller_name || 'UMKM Lokal'
      : product.seller || product.seller_name || 'UMKM Lokal';

  useEffect(() => {
    setQuantity(1);
  }, [currentImageIndex]);

  const handleProductClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/detail/produk/${sanitizeName(productName)}/${productId}`;
  };

  const handleQuantityChange = (delta, e) => {
    e.stopPropagation();
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > stock) return stock;
      return next;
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
        productId,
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
            product.variants[variantIndex]?.name ||
              product.variants[variantIndex]?.variant_name ||
              null
          );
        }
      }
      setAddToCartSuccess(true);
      setShowVariantPopup(false);
      setQuantity(1);
    } catch (err) {
      if (err?.message?.includes('Autentikasi gagal')) {
        setAddToCartError('Sesi login telah berakhir. Silakan login kembali.');
        setShowLoginAlert(true);
      } else if (err?.message?.includes('Stock tidak cukup')) {
        setAddToCartError('Stok tidak cukup.');
      } else {
        setAddToCartError(err?.message || 'Gagal menambahkan ke keranjang.');
      }
    } finally {
      setAddToCartLoading(false);
      setLoadingVariantId(null);
    }
  };

  const activeImageSrc = allImages[currentImageIndex];

  return (
    <>
      <article
        className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#24333C] ${
          flashSale ? 'border-[#F47321]' : 'border-[#DDE5EA]'
        }`}
        aria-label={`Produk ${productName}`}
      >
        {/* Top Image Box */}
        <div
          ref={dragRef}
          onClick={() => {
            if (activeImageSrc && !failedImages[currentImageIndex]) {
              setSelectedImageIndex(currentImageIndex);
              setIsImagePopupOpen(true);
            }
          }}
          className="relative w-full aspect-[4/3] bg-[#F8FAFC] border-b border-[#DDE5EA] overflow-hidden cursor-pointer"
        >
          {activeImageSrc && !failedImages[currentImageIndex] ? (
            <img
              loading="lazy"
              src={activeImageSrc}
              alt={productName}
              className="w-full h-full object-cover"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [currentImageIndex]: true }))
              }
            />
          ) : (
            <NoImage />
          )}

          {allImages.length > 1 ? (
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 bg-white/85 px-2 py-1 rounded-full border border-[#DDE5EA]">
              {allImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentImageIndex(idx);
                  }}
                  aria-label={`Foto ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    currentImageIndex === idx ? 'w-3.5 bg-[#24333C]' : 'w-1.5 bg-[#8EA8C3]'
                  }`}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Card Body */}
        <div className={`flex-1 flex flex-col justify-between gap-2.5 ${compact ? 'p-3' : 'p-4'}`}>
          <div className="space-y-1.5">
            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
              {flashSale || discountPercentage > 0 ? (
                <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] text-[10px] font-bold">
                  {flashSale ? 'Flash Sale' : `Diskon ${discountPercentage}%`}
                </span>
              ) : null}
              {product.distanceInKm != null && product.distanceInKm !== '' && Number.isFinite(Number(product.distanceInKm)) ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8FAFC] border border-[#DDE5EA] text-[#526470] text-[10px] font-semibold">
                  <MapPin className="w-2.5 h-2.5 text-[#F47321]" />
                  <span>{Number(product.distanceInKm).toFixed(1)} km</span>
                </span>
              ) : null}
            </div>

            {/* Aligned Title */}
            <a href={`/detail/produk/${sanitizeName(productName)}/${productId}`} onClick={handleProductClick}>
              <h3 className="font-bold text-sm text-[#24333C] line-clamp-2 min-h-[40px] hover:text-[#F47321] transition-colors leading-snug">
                {productName}
              </h3>
            </a>

            {/* Price */}
            <div className="flex items-baseline gap-2 pt-0.5">
              <span className="text-base font-extrabold text-[#F47321] tabular-nums">
                Rp {formatPrice(finalPrice)}
              </span>
              {discountPercentage > 0 && originalPrice > finalPrice ? (
                <span className="text-[11px] text-[#8EA8C3] line-through tabular-nums">
                  Rp {formatPrice(originalPrice)}
                </span>
              ) : null}
            </div>

            {/* Store + Rating Meta */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#526470] truncate">
              <span className="truncate font-medium text-[#24333C]">{sellerName}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-[#24333C]">
                <Star className="w-3 h-3 text-[#F47321] fill-[#F47321]" />
                {rating.toFixed(1)}
              </span>
              <span>({sold.toLocaleString('id-ID')})</span>
            </div>
          </div>

          {/* Actions Row */}
          <div className="space-y-2 pt-2 border-t border-[#DDE5EA]">
            {hasVariants ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (stock <= 0) setShowStockEmptyAlert(true);
                  else setShowVariantPopup(true);
                }}
                disabled={stock <= 0}
                className="w-full py-1 px-2 rounded-lg bg-[#FFFDF7] border border-[#DDE5EA] hover:border-[#24333C] text-[11px] font-bold text-[#24333C] truncate cursor-pointer"
              >
                Varian: {variantName || 'Pilih Varian'}
              </button>
            ) : null}

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center border border-[#DDE5EA] rounded-xl bg-[#F8FAFC] p-0.5">
                <button
                  type="button"
                  onClick={(e) => handleQuantityChange(-1, e)}
                  disabled={quantity <= 1 || stock <= 0}
                  className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#24333C] hover:bg-white disabled:opacity-40 cursor-pointer"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="px-2 text-xs font-bold text-[#24333C] tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={(e) => handleQuantityChange(1, e)}
                  disabled={quantity >= stock || stock <= 0}
                  className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#24333C] hover:bg-white disabled:opacity-40 cursor-pointer"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <button
                type="button"
                onClick={(e) => handleAddToCart(e)}
                disabled={addToCartLoading || stock <= 0}
                className="flex-1 h-8 px-3 rounded-xl bg-[#FFEEB3] hover:bg-[#F47321] border border-[#24333C] hover:border-[#F47321] text-[#24333C] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-45 cursor-pointer"
              >
                {addToCartLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{stock <= 0 ? 'Habis' : '+ Keranjang'}</span>
                  </>
                )}
              </button>
            </div>

            {addToCartError ? (
              <p className="text-[11px] font-medium text-[#C82828] text-center">{addToCartError}</p>
            ) : null}
          </div>
        </div>
      </article>

      {addToCartSuccess ? (
        <SweetAlert
          icon="success"
          title="Berhasil!"
          text={`${productName}${hasVariants ? ` (${addedVariantName || variantName || 'Varian'})` : ''} (${addedQuantity} unit) ditambahkan ke keranjang`}
          confirmButtonText="OK"
          timer={2000}
          timerProgressBar={true}
          onClose={() => setAddToCartSuccess(false)}
        />
      ) : null}

      {showLoginAlert ? (
        <SweetAlert
          icon="warning"
          title="ANDA PERLU LOGIN"
          text="Silakan login terlebih dahulu untuk menambahkan produk ke keranjang."
          confirmButtonText="Masuk Sekarang"
          cancelButtonText="Batal"
          showCancelButton={true}
          onConfirm={() => {
            setShowLoginAlert(false);
            window.location.href = '/login';
          }}
          onClose={() => setShowLoginAlert(false)}
        />
      ) : null}

      {showStockEmptyAlert ? (
        <SweetAlert
          icon="warning"
          title="Stok Habis"
          text="Maaf, stok produk ini sedang kosong."
          confirmButtonText="OK"
          onClose={() => setShowStockEmptyAlert(false)}
        />
      ) : null}

      {showVariantPopup ? (
        <div
          className="fixed inset-0 bg-[#24333C]/50 backdrop-blur-[2px] flex items-center justify-center z-50 p-4"
          onClick={() => setShowVariantPopup(false)}
        >
          <div
            className="bg-white border border-[#DDE5EA] rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#DDE5EA] pb-3">
              <div>
                <span className="inline-block px-2 py-0.5 rounded-full bg-[#FFEEB3] text-[10px] font-bold text-[#24333C] uppercase mb-1">
                  Pilih Varian
                </span>
                <h2 className="text-base font-bold text-[#24333C]">{productName}</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowVariantPopup(false)}
                className="p-1.5 rounded-lg border border-[#DDE5EA] text-[#526470] hover:text-[#24333C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {product.variants.map((variant, index) => {
                const variantStock = Math.max(variant.stock || variant.variant_stock || 0, 0);
                const isVariantLoading = loadingVariantId === variant.id;
                const buttonDisabled = variantStock <= 0 || loadingVariantId !== null;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={buttonDisabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVariantId(variant.id);
                      setCurrentImageIndex(index);
                      handleAddToCart(e, variant.id);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      selectedVariantId === variant.id
                        ? 'border-[#24333C] bg-[#FFEEB3]'
                        : 'border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C]'
                    } disabled:opacity-45`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#24333C]">
                        {variant.name || variant.variant_name || 'Varian'}
                      </div>
                      <div className="text-xs font-semibold text-[#F47321] mt-0.5">
                        Rp {formatPrice(variant.final_price || variant.variant_price || variant.price || 0)}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#526470]">
                      {isVariantLoading ? 'Menambah...' : `Stok: ${variantStock}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {isImagePopupOpen ? (
        <div
          className="fixed inset-0 bg-[#24333C]/70 backdrop-blur-[2px] flex items-center justify-center z-50 p-4"
          onClick={() => setIsImagePopupOpen(false)}
        >
          <div
            className="relative max-w-lg w-full bg-white border border-[#DDE5EA] rounded-2xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={allImages[selectedImageIndex] || defaultImage}
              alt={productName}
              className="w-full max-h-[70vh] object-contain rounded-xl bg-[#F8FAFC]"
            />
            <button
              type="button"
              onClick={() => setIsImagePopupOpen(false)}
              className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-[#24333C] text-white flex items-center justify-center cursor-pointer"
              aria-label="Tutup pratinjau gambar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};

ProductDesign.propTypes = {
  product: PropTypes.object.isRequired,
  compact: PropTypes.bool,
  flashSale: PropTypes.bool,
  showDistance: PropTypes.bool,
  theme: PropTypes.string,
};

export default ProductDesign;
