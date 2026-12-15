import { useState, useRef } from 'react';
import PropTypes from 'prop-types';
import { Star, ImageOff, MapPin, X } from 'lucide-react';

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
  const [hasImageError, setHasImageError] = useState(false);
  const [isImagePopupOpen, setIsImagePopupOpen] = useState(false);
  const dragRef = useRef(null);

  const productName = product.name || product.product_name || 'Produk UMKM';
  const productId = product.id;
  const hasVariants = product.variants && product.variants.length > 0;
  const activeVariant = hasVariants ? product.variants[0] : null;
  const productDiscountSources = Array.isArray(product.discountSource)
    ? product.discountSource
    : product.discountSource
      ? [product.discountSource]
      : [];
  const variantDiscountSources = Array.isArray(activeVariant?.discount_source)
    ? activeVariant.discount_source
    : activeVariant?.discount_source
      ? [activeVariant.discount_source]
      : [];
  const isFlashSale =
    flashSale ||
    product.flashSale ||
    productDiscountSources.includes('flash_sale') ||
    activeVariant?.flashSale ||
    variantDiscountSources.includes('flash_sale');

  const productImages = parseImageUrls(product.images || product.product_image_url || product.image);
  const variantCover = hasVariants
    ? parseImageUrls(product.variants[0]?.image || product.variants[0]?.variant_image_url)[0]
    : '';
  const coverImage = productImages[0] || variantCover || '';

  const finalPrice = hasVariants
    ? product.variants[0]?.final_price ||
      product.variants[0]?.variant_price ||
      product.variants[0]?.price ||
      product.finalPrice ||
      product.product_price ||
      product.price ||
      0
    : product.finalPrice || product.product_price || product.price || 0;

  const originalPrice = Number(product.original_price || product.originalPrice || product.product_price || finalPrice);

  const discountPercentage = hasVariants
    ? Math.abs(
        product.variants[0]?.discountPercentage ||
          product.variants[0]?.applied_discount ||
          0
      )
    : Math.abs(product.discountPercentage || 0);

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

  const handleProductClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/detail/produk/${sanitizeName(productName)}/${productId}`;
  };

  return (
    <>
      <article
        className={`bg-white border rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[#24333C] ${
          isFlashSale ? 'border-[#F47321]' : 'border-[#DDE5EA]'
        }`}
        aria-label={`Produk ${productName}`}
      >
        {/* Top Image Box */}
        <div
          ref={dragRef}
          onClick={() => {
            if (coverImage && !hasImageError) {
              setIsImagePopupOpen(true);
            }
          }}
          className="relative w-full aspect-[4/3] bg-[#F8FAFC] border-b border-[#DDE5EA] overflow-hidden cursor-pointer"
        >
          {coverImage && !hasImageError ? (
            <img
              loading="lazy"
              src={coverImage}
              alt={productName}
              className="w-full h-full object-contain"
              onError={() => setHasImageError(true)}
            />
          ) : (
            <NoImage />
          )}

          {isFlashSale || discountPercentage > 0 ? (
            <span className="absolute top-0 left-0 z-10 px-3 py-1.5 rounded-br-md bg-[#C82828] text-white text-xs font-bold">
              {isFlashSale ? 'Flash Sale' : `Diskon ${discountPercentage}%`}
            </span>
          ) : null}
        </div>

        {/* Card Body */}
        <div className={`flex-1 flex flex-col justify-between gap-2.5 ${compact ? 'p-3' : 'p-4'}`}>
          <div className="space-y-1.5">
            {/* Badges Row */}
            <div className="flex flex-wrap items-center gap-1.5 min-h-[22px]">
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
        </div>
      </article>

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
              src={coverImage}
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
