import { useState } from 'react';
import PropTypes from 'prop-types';
import { Star, ImageOff, MapPin } from 'lucide-react';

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
  <div className="flex h-full w-full flex-col items-center justify-center bg-[#F1F4F6] p-4 text-[#8EA8C3] md:bg-[#F8FAFC]">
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
      <a
        href={`/detail/produk/${sanitizeName(productName)}/${productId}`}
        onClick={handleProductClick}
        aria-label={`Buka produk ${productName}`}
        className="group block h-full min-w-0 cursor-pointer rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321] md:rounded-2xl"
      >
        <article
          className={`flex h-full flex-col justify-between overflow-hidden border-0 rounded-none bg-white transition-colors md:rounded-2xl md:border md:hover:border-[#24333C] ${
            isFlashSale ? 'md:border-[#F47321]' : 'md:border-[#DDE5EA]'
          }`}
          aria-label={`Produk ${productName}`}
        >
          {/* Top Image Box */}
          <div className="relative aspect-[4/3] w-full overflow-hidden border-b-0 bg-[#F1F4F6] md:border-b md:border-[#DDE5EA] md:bg-[#F8FAFC]">
            {coverImage && !hasImageError ? (
              <img
                loading="lazy"
                src={coverImage}
                alt={productName}
                className="h-full w-full object-contain p-2 md:p-0"
                onError={() => setHasImageError(true)}
              />
            ) : (
              <NoImage />
            )}

            {isFlashSale || discountPercentage > 0 ? (
              <span className="absolute top-0 left-0 z-10 rounded-br-md bg-[#C82828] px-3 py-1.5 text-xs font-bold text-white">
                {isFlashSale ? 'Flash Sale' : `Diskon ${discountPercentage}%`}
              </span>
            ) : null}
          </div>

          {/* Card Body */}
          <div className={`flex flex-1 flex-col justify-between gap-2.5 ${compact ? 'p-3' : 'p-4'}`}>
            <div className="space-y-1.5">
              {/* Badges Row */}
              <div className="flex min-h-[22px] flex-wrap items-center gap-1.5">
                {product.distanceInKm != null && product.distanceInKm !== '' && Number.isFinite(Number(product.distanceInKm)) ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#DDE5EA] bg-[#F8FAFC] px-2 py-0.5 text-[10px] font-semibold text-[#526470]">
                    <MapPin className="h-2.5 w-2.5 text-[#F47321]" />
                    <span>{Number(product.distanceInKm).toFixed(1)} km</span>
                  </span>
                ) : null}
              </div>

              {/* Aligned Title */}
              <h3 className="min-h-[40px] text-sm font-bold leading-snug text-[#24333C] line-clamp-2 transition-colors group-hover:text-[#F47321]">
                {productName}
              </h3>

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
              <div className="flex items-center gap-1.5 truncate text-[11px] text-[#526470]">
                <span className="truncate font-medium text-[#24333C]">{sellerName}</span>
                <span>•</span>
                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#24333C]">
                  <Star className="h-3 w-3 fill-[#F47321] text-[#F47321]" />
                  {rating.toFixed(1)}
                </span>
                <span>({sold.toLocaleString('id-ID')})</span>
              </div>
            </div>
          </div>
        </article>
      </a>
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
