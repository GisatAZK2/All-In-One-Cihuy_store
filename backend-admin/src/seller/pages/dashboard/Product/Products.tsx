import { Link } from 'react-router-dom';
import { useState, useMemo, useEffect } from 'react';
import { Search, Edit, Trash2, Eye, Info, ZoomIn, Plus, Package, AlertTriangle, ShoppingBag } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { translations } from '../../../translations/ProductTranslate';
import { FALLBACK_IMAGE, getProductImages } from '../../../utils/ProductUtils';
import useProducts from '../../../hooks/Product/useProduct';
import {
  CrudModal,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const ProductCard = ({
  product,
  categories,
  openImageModal,
  navigate,
  handleDelete,
  currentLanguage,
}: any) => {
  const images = getProductImages(product);
  const [currentProductImageIndex, setCurrentProductImageIndex] = useState(0);

  useEffect(() => {
    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentProductImageIndex((prev) => (prev + 1) % images.length);
      }, 2500);
      return () => clearInterval(interval);
    }
  }, [images.length]);

  const formatPrice = (price: number) => {
    if (!isFinite(price) || price == null) {
      return translations[currentLanguage].notAvailable;
    }
    return new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: currentLanguage === 'id' ? 'IDR' : 'USD',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const computedProduct = useMemo(() => {
    if (product.variants?.length > 0) {
      const validVariants = product.variants.filter(
        (v: any) =>
          v.variant_price != null &&
          !isNaN(v.variant_price) &&
          v.variant_stock != null &&
          !isNaN(v.variant_stock)
      );
      if (validVariants.length === 0) {
        return { ...product, finalPrice: 0, finalStock: 0 };
      }
      const prices = validVariants.map((v: any) => parseFloat(v.variant_price) || 0);
      const minPrice = Math.min(...prices);
      const totalStock = validVariants.reduce(
        (sum: number, v: any) => sum + (parseInt(v.variant_stock, 10) || 0),
        0
      );
      return { ...product, finalPrice: minPrice, finalStock: totalStock };
    }
    const finalPrice = parseFloat(product.product_price) || 0;
    const finalStock = parseInt(product.finalStock, 10) || parseInt(product.stock, 10) || 0;
    return { ...product, finalPrice, finalStock };
  }, [product]);

  const stockVariant =
    computedProduct.finalStock <= 0
      ? ('danger' as const)
      : computedProduct.status === 'draft'
        ? ('neutral' as const)
        : ('success' as const);

  const stockLabel =
    computedProduct.finalStock <= 0
      ? translations[currentLanguage].outOfStockStatus
      : computedProduct.status === 'draft'
        ? translations[currentLanguage].draft
        : translations[currentLanguage].active;

  return (
    <div className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col hover:border-[#24333C] transition-colors">
      <div className="relative aspect-square bg-[#F8FAFC] border-b border-[#DDE5EA] group">
        <img
          src={images[currentProductImageIndex]}
          alt={product.product_name}
          className="w-full h-full object-cover cursor-pointer"
          onClick={() => openImageModal(product, currentProductImageIndex)}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          loading="lazy"
        />
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1 items-end">
          <StatusBadge variant={stockVariant} className="text-[10px] py-0.5">
            {stockLabel}
          </StatusBadge>
          {product.variants?.length > 0 ? (
            <StatusBadge variant="butter" className="text-[10px] py-0.5">
              {translations[currentLanguage].variant}
            </StatusBadge>
          ) : null}
        </div>

        {computedProduct.discountPercentage > 0 ? (
          <div className="absolute top-2.5 left-2.5 bg-[#C82828] text-white px-2 py-0.5 text-[10px] font-bold rounded-full">
            -{computedProduct.discountPercentage}%
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => openImageModal(product, currentProductImageIndex)}
          className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-lg bg-[#24333C]/75 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          aria-label={translations[currentLanguage].enlargeImage}
        >
          <ZoomIn className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold text-[#526470]">
            {categories.find((cat: any) => cat.id === product.category_id)?.name || 'Umum'}
          </span>
          <h3 className="font-bold text-sm text-[#24333C] line-clamp-2 min-h-[40px] mt-0.5">
            {product.product_name}
          </h3>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-base font-extrabold text-[#F47321] tabular-nums">
              {formatPrice(computedProduct.finalPrice)}
            </span>
            {computedProduct.discountPercentage > 0 ? (
              <span className="text-xs text-[#8EA8C3] line-through tabular-nums">
                {formatPrice(product.product_price)}
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-between text-xs text-[#526470] mt-2">
            <span>
              {translations[currentLanguage].sold}: <strong className="text-[#24333C]">{computedProduct.sold || 0}</strong>
            </span>
            <span>
              {translations[currentLanguage].stock}:{' '}
              <strong className={computedProduct.finalStock <= 0 ? 'text-[#C82828]' : 'text-[#0D7A52]'}>
                {computedProduct.finalStock >= 0 ? computedProduct.finalStock : 0}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 pt-3 border-t border-[#DDE5EA]">
          <button
            type="button"
            onClick={() => navigate(`/product/${product.id}`)}
            className="h-8 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
            title={translations[currentLanguage].viewDetail}
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/edit-product/${product.id}`)}
            className="h-8 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
            title={translations[currentLanguage].editProduct}
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(product.id)}
            className="h-8 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
            title={translations[currentLanguage].deleteProduct}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const Products = () => {
  const {
    searchTerm,
    products,
    categories,
    loading,
    showInfoModal,
    currentLanguage,
    selectedImage,
    navigate,
    setSearchTerm,
    setShowInfoModal,
    setSelectedImage,
    handleSearch,
    openImageModal,
    handleDelete,
  } = useProducts();
  const [isSearching, setIsSearching] = useState(false);

  const handleSearchWithLoading = async () => {
    setIsSearching(true);
    try {
      await handleSearch();
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="MANAJEMEN TOKO"
        title={translations[currentLanguage].manageProducts}
        subtitle="Kelola katalog produk toko UMKM, stok varian, harga diskon, dan status ketersediaan."
        actions={
          <>
            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              className={enterpriseSecondaryButtonClass}
            >
              <Info className="w-4 h-4" />
              <span>Panduan</span>
            </button>
            <Link to="/add-product" className={enterprisePrimaryButtonClass}>
              <Plus className="w-4 h-4" />
              <span>{translations[currentLanguage].addProduct}</span>
            </Link>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: translations[currentLanguage].totalProducts,
            value: products.length,
            hint: 'Total SKU aktif di katalog',
            icon: <Package className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: translations[currentLanguage].outOfStock,
            value: products.filter((p: any) => p.finalStock <= 0).length,
            hint: 'Segera isi ulang stok',
            icon: <AlertTriangle className="w-4 h-4" />,
            tone: 'danger',
          },
          {
            label: translations[currentLanguage].totalSold,
            value: products.reduce((total: number, p: any) => total + (p.sold || 0), 0),
            hint: 'Akumulasi produk terjual',
            icon: <ShoppingBag className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Dengan Varian',
            value: products.filter((p: any) => (p.variants?.length || 0) > 0).length,
            hint: 'Produk memiliki opsi varian',
            icon: <Package className="w-4 h-4" />,
            tone: 'butter',
          },
        ]}
      />

      <div className="bg-white border border-[#DDE5EA] rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#8EA8C3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={translations[currentLanguage].searchPlaceholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchWithLoading()}
            disabled={isSearching}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-sm text-[#24333C] focus:outline-none focus:bg-white focus:border-[#24333C]"
          />
        </div>
        <button
          type="button"
          onClick={handleSearchWithLoading}
          disabled={isSearching}
          className={enterprisePrimaryButtonClass}
        >
          <Search className="w-4 h-4" />
          <span>{isSearching ? 'Mencari...' : translations[currentLanguage].search}</span>
        </button>
      </div>

      {loading && !isSearching ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-80 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse" />
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {products.map((product: any) => (
            <ProductCard
              key={product.id}
              product={product}
              categories={categories}
              openImageModal={openImageModal}
              navigate={navigate}
              handleDelete={handleDelete}
              currentLanguage={currentLanguage}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#DDE5EA] rounded-2xl p-12 text-center space-y-3">
          <Package className="w-10 h-10 text-[#8EA8C3] mx-auto" />
          <h3 className="text-sm font-bold text-[#24333C]">
            {translations[currentLanguage].noProducts}
          </h3>
          <p className="text-xs text-[#526470] max-w-md mx-auto">
            {translations[currentLanguage].noProductsDescription}
          </p>
          <Link to="/add-product" className={enterprisePrimaryButtonClass}>
            <Plus className="w-4 h-4" />
            <span>{translations[currentLanguage].addProduct}</span>
          </Link>
        </div>
      )}

      <CrudModal
        open={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        badge="PANDUAN KATALOG"
        title={translations[currentLanguage].usageGuide}
        footer={
          <button
            type="button"
            onClick={() => setShowInfoModal(false)}
            className={`${enterpriseSecondaryButtonClass} w-full`}
          >
            Mengerti
          </button>
        }
      >
        <ul className="list-disc pl-5 text-xs text-[#526470] space-y-2">
          {translations[currentLanguage].guideItems.map((item: string, idx: number) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </CrudModal>

      {selectedImage ? (
        <ImagePopupZoom
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          theme="light"
          onClose={() => setSelectedImage(null)}
        />
      ) : null}
    </div>
  );
};

export default Products;
