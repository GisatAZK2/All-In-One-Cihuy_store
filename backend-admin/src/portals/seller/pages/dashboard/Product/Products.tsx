import { Link } from 'react-router-dom';
import { useState, useMemo,useEffect  } from 'react';
import { Search, Edit, Trash2, Eye, Info, X, ZoomIn, Plus } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import Button from '../../../ui/Button';
import { translations } from '../../../translations/ProductTranslate';
import { FALLBACK_IMAGE, getProductImages } from '../../../utils/ProductUtils';
import useProducts from '../../../hooks/Product/useProduct';

// ProductCard Component
const ProductCard = ({ product, categories, openImageModal, navigate, handleDelete, currentLanguage, currentTheme }) => {
  const images = getProductImages(product);
  const [currentProductImageIndex, setCurrentProductImageIndex] = useState(0);

  useEffect(() => {
    if (images.length > 1) {
      const interval = setInterval(() => {
        setCurrentProductImageIndex((prev) => (prev + 1) % images.length);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [images.length]);

  const formatPrice = (price) => {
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
        (v) => v.variant_price != null && !isNaN(v.variant_price) && v.variant_stock != null && !isNaN(v.variant_stock)
      );
      if (validVariants.length === 0) {
        return { ...product, finalPrice: 0, finalStock: 0 };
      }
      const prices = validVariants.map((v) => parseFloat(v.variant_price) || 0);
      const minPrice = Math.min(...prices);
      const totalStock = validVariants.reduce((sum, v) => sum + (parseInt(v.variant_stock) || 0), 0);
      return { ...product, finalPrice: minPrice, finalStock: totalStock };
    }
    const finalPrice = parseFloat(product.product_price) || 0;
    const finalStock = parseInt(product.finalStock) || parseInt(product.stock) || 0;
    return { ...product, finalPrice, finalStock };
  }, [product]);

  const getStatusBadge = () => {
    let status = computedProduct.status || 'active';
    let text = translations[currentLanguage].active;
    let bgColor = 'bg-green-100';
    let textColor = 'text-green-800';

    if (computedProduct.finalStock <= 0) {
      status = 'out_of_stock';
      text = translations[currentLanguage].outOfStockStatus;
      bgColor = 'bg-red-100';
      textColor = 'text-red-800';
    } else if (status === 'draft') {
      text = translations[currentLanguage].draft;
      bgColor = 'bg-gray-100';
      textColor = 'text-gray-800';
    }

    return (
      <div className="flex flex-col gap-1">
        <span className={`px-2 py-1 text-xs font-medium rounded-full ${bgColor} ${textColor}`}>
          {text}
        </span>
        {product.variants?.length > 0 && (
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-yellow-100 text-yellow-800">
            {translations[currentLanguage].variant}
          </span>
        )}
      </div>
    );
  };

  const handleImageError = (e) => {
    e.currentTarget.src = FALLBACK_IMAGE;
  };

  return (
    <div
      className={`rounded-lg shadow-sm border overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
    >
      <div className="relative aspect-square group">
        <img
          src={images[currentProductImageIndex]}
          alt={product.product_name}
          className="w-full h-full object-cover cursor-pointer transition-opacity duration-500"
          onClick={() => openImageModal(product, currentProductImageIndex)}
          onError={handleImageError}
          loading="lazy"
        />
        <div className="absolute top-2 right-2">{getStatusBadge()}</div>
        {computedProduct.discountPercentage > 0 && (
          <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 text-xs font-bold rounded">
            {computedProduct.discountPercentage}% OFF
          </div>
        )}
        <button
          onClick={() => openImageModal(product, currentProductImageIndex)}
          className={`absolute bottom-2 right-2 p-1.5 rounded-full hover:bg-opacity-75 transition-opacity ${currentTheme === 'dark' ? 'bg-gray-600 bg-opacity-50 text-gray-200' : 'bg-gray-800 bg-opacity-50 text-white'}`}
          aria-label={translations[currentLanguage].enlargeImage}
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        {images.length > 1 && (
          <div className="absolute bottom-2 left-2 flex gap-1">
            {images.map((_, index) => (
              <span
                key={index}
                className={`h-2 w-2 rounded-full ${currentProductImageIndex === index ? 'bg-yellow-500' : 'bg-gray-300'}`}
              />
            ))}
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className={`font-medium text-base mb-1 line-clamp-2 ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
          {product.product_name}
        </h3>
        <p className={`text-xs mb-2 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {categories.find((cat) => cat.id === product.category_id)?.name || '-'}
        </p>
        <div className="mb-2">
          <span className="text-base font-bold text-red-600">{formatPrice(computedProduct.finalPrice)}</span>
          {computedProduct.discountPercentage > 0 && (
            <span className={`ml-1 text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} line-through`}>
              {formatPrice(product.product_price)}
            </span>
          )}
        </div>
        <div className={`text-xs mb-3 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {translations[currentLanguage].sold}: {computedProduct.sold || 0}
        </div>
        <div className="text-xs mb-3">
          <span className={`${computedProduct.finalStock <= 0 ? 'text-red-500' : currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
            {translations[currentLanguage].stock}: {computedProduct.finalStock >= 0 ? computedProduct.finalStock : translations[currentLanguage].notAvailable}
          </span>
        </div>
        <div className="flex justify-between border-t pt-2" style={{ borderColor: currentTheme === 'dark' ? '#4B5563' : '#E5E7EB' }}>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/product/${product.id}`)}
              className={`p-1.5 rounded-full transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400 hover:bg-gray-700' : 'text-gray-500 hover:text-yellow-600 hover:bg-yellow-50'}`}
              aria-label={translations[currentLanguage].viewDetail}
            >
              <Eye className="h-5 w-5" />
            </button>
            <button
              onClick={() => navigate(`/edit-product/${product.id}`)}
              className={`p-1.5 rounded-full transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-blue-400 hover:bg-gray-700' : 'text-gray-500 hover:text-blue-600 hover:bg-blue-50'}`}
              aria-label={translations[currentLanguage].editProduct}
            >
              <Edit className="h-5 w-5" />
            </button>
          </div>
          <button
            onClick={() => handleDelete(product.id)}
            className={`p-1.5 rounded-full transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-red-400 hover:bg-gray-700' : 'text-gray-500 hover:text-red-600 hover:bg-red-50'}`}
            aria-label={translations[currentLanguage].deleteProduct}
          >
            <Trash2 className="h-5 w-5" />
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
    currentTheme,
    currentLanguage,
    selectedImage,
    infoModalRef,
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
      // Ensure the loading indicator shows for exactly 2 seconds
      await new Promise((resolve) => setTimeout(resolve, 2000));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className={`shadow-sm ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="relative flex items-center gap-2">
              <h1 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                {translations[currentLanguage].manageProducts}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`transition-all ${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'}`}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
              {showInfoModal && (
                <div
                  ref={infoModalRef}
                  className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 transition-opacity duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <h3 className={`text-sm font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                      {translations[currentLanguage].usageGuide}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ul className={`list-disc pl-4 text-sm space-y-1 ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    {translations[currentLanguage].guideItems.map((item, index) => (
                      <li key={index} className="flex items-center">
                        {item.includes('klik') ? (
                          <>
                            {item.split('klik')[0]}klik
                            {item.includes('mata') && <Eye className="inline h-4 w-4 mx-1" />}
                            {item.includes('pensil') && <Edit className="inline h-4 w-4 mx-1" />}
                            {item.includes('tempat sampah') && <Trash2 className="inline h-4 w-4 mx-1" />}
                            {item.includes('zoom') && <ZoomIn className="inline h-4 w-4 mx-1" />}
                            {item.includes('Tambah Produk') ? (
                              <>
                                <Plus className="inline h-4 w-4 mx-1" />
                                <span className="italic">"Tambah Produk"</span>
                              </>
                            ) : item.split('klik')[1]}
                          </>
                        ) : (
                          item
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className={`absolute -top-2 right-4 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`} />
                </div>
              )}
            </div>
            <Link to="/add-product">
              <Button
                label={translations[currentLanguage].addProduct}
                icon={Plus}
                theme={currentTheme}
                color="yellow"
                ariaLabel={translations[currentLanguage].addProduct}
              />
            </Link>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4">
        {loading && !isSearching ? (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[...Array(3)].map((_, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg shadow-sm border animate-pulse ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                >
                  <div className={`h-8 w-16 rounded ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                  <div className={`h-4 w-24 rounded mt-2 ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                </div>
              ))}
            </div>
            <div className="py-4">
              <div className={`rounded-lg shadow-sm border p-4 animate-pulse ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <div className={`w-full pl-10 pr-3 py-4 text-sm border rounded-lg ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'border-gray-300 bg-gray-200'}`}></div>
                  </div>
                  <div className="flex gap-2">
                    <div className={`h-10 w-20 rounded-lg ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="pb-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {[...Array(6)].map((_, index) => (
                  <div
                    key={index}
                    className={`rounded-lg shadow-sm border overflow-hidden animate-pulse ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                  >
                    <div className="relative aspect-square">
                      <div className={`w-full h-full rounded ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                      <div className="absolute top-2 right-2">
                        <div className={`h-4 w-16 rounded-full ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                      </div>
                      <div className="absolute top-2 left-2">
                        <div className={`h-4 w-12 rounded ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                      </div>
                      <div className="absolute bottom-2 right-2">
                        <div className={`h-6 w-6 rounded-full ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                      </div>
                      <div className="absolute bottom-2 left-2 flex gap-1">
                        <div className={`h-2 w-2 rounded-full ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                        <div className={`h-2 w-2 rounded-full ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                        <div className={`h-2 w-2 rounded-full ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-300'}`}></div>
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="flex justify-between border-t pt-2" style={{ borderColor: currentTheme === 'dark' ? '#4B5563' : '#E5E7EB' }}>
                        <div className="flex gap-2">
                          <div className={`h-6 w-6 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                          <div className={`h-6 w-6 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                        </div>
                        <div className={`h-6 w-6 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className={`p-4 rounded-lg shadow-sm border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  {products.length}
                </div>
                <div className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].totalProducts}
                </div>
              </div>
              <div className={`p-4 rounded-lg shadow-sm border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="text-2xl font-bold text-red-600">{products.filter((p) => p.finalStock <= 0).length}</div>
                <div className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].outOfStock}
                </div>
              </div>
              <div className={`p-4 rounded-lg shadow-sm border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  {products.reduce((total, p) => total + (p.sold || 0), 0)}
                </div>
                <div className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].totalSold}
                </div>
              </div>
            </div>
            <div className="py-4">
              <div className={`rounded-lg shadow-sm border p-4 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                    <input
                      type="text"
                      placeholder={translations[currentLanguage].searchPlaceholder}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearchWithLoading()}
                      disabled={isSearching}
                      className={`w-full pl-10 pr-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'border-gray-300 placeholder-gray-400'} ${isSearching ? 'opacity-50 cursor-not-allowed' : ''}`}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      label={translations[currentLanguage].search}
                      onClick={handleSearchWithLoading}
                      theme={currentTheme}
                      color="yellow"
                      disabled={isSearching}
                      className={isSearching ? 'flex items-center gap-2' : ''}
                    >
                      {isSearching && (
                        <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
            {selectedImage && (
              <ImagePopupZoom
                imageUrl={selectedImage.url}
                title={selectedImage.title}
                theme={currentTheme}
                onClose={() => setSelectedImage(null)}
              />
            )}
            <div className="pb-6">
              {isSearching ? (
                <div className={`rounded-lg shadow-sm border p-6 text-center ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                  <div className="flex flex-col items-center justify-center">
                    <div className={`animate-spin h-8 w-8 border-4 ${currentTheme === 'dark' ? 'border-gray-300 border-t-transparent' : 'border-gray-500 border-t-transparent'} rounded-full mb-4`} />
                    <p className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      {translations[currentLanguage].searchingProducts}
                    </p>
                  </div>
                </div>
              ) : products.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      categories={categories}
                      openImageModal={openImageModal}
                      navigate={navigate}
                      handleDelete={handleDelete}
                      currentLanguage={currentLanguage}
                      currentTheme={currentTheme}
                    />
                  ))}
                </div>
              ) : (
                <div className={`rounded-lg shadow-sm border p-6 text-center ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                  <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'} mb-4`}>
                    <Search className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                  </div>
                  <h3 className={`text-lg font-medium ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-1`}>
                    {translations[currentLanguage].noProducts}
                  </h3>
                  <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
                    {translations[currentLanguage].noProductsDescription}
                  </p>
                  <div className="flex flex-col sm:flex-row justify-center gap-3">
                    <Link to="/add-product">
                      <Button
                        label={translations[currentLanguage].addProduct}
                        icon={Plus}
                        theme={currentTheme}
                        color="yellow"
                        disabled={isSearching}
                      />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Products;