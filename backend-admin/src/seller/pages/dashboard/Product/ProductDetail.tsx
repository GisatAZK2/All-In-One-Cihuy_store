import { useParams } from 'react-router-dom';
import { Eye, Box, DollarSign, Tag, Archive, XCircle } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { translations } from '../../../translations/ProductTranslate';
import { getProductImages, formatPrice, formatDate, FALLBACK_IMAGE } from '../../../utils/ProductUtils';
import useProductDetail from '../../../hooks/Product/useDetailProduct';

const ProductDetail = () => {
  const {
    product,
    loading,
    error,
    selectedVariant,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedVariant,
    setSelectedImage,
  } = useProductDetail();

  const { id } = useParams();

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active':
        return (
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              currentTheme === 'dark' ? 'bg-green-900 text-green-300' : 'bg-green-100 text-green-800'
            }`}
          >
            {translations[currentLanguage].statusActive}
          </span>
        );
      case 'inactive':
        return (
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'
            }`}
          >
            {translations[currentLanguage].statusInactive}
          </span>
        );
      case 'draft':
        return (
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              currentTheme === 'dark' ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {translations[currentLanguage].statusDraft}
          </span>
        );
      case 'archived':
        return (
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-800'
            }`}
          >
            {translations[currentLanguage].statusArchived}
          </span>
        );
      default:
        return (
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'
            }`}
          >
            {status}
          </span>
        );
    }
  };

  const getProductImage = () => {
    if (selectedVariant?.variant_image_url) {
      return selectedVariant.variant_image_url;
    }
    const images = getProductImages(product || {});
    return images[0] || FALLBACK_IMAGE;
  };

  const getProductUrl = () => {
    if (!product) return '#';
    const productName = product.product_name.toLowerCase().replace(/\s+/g, '-');
    return `https://cihuy.sytes.net/detail/produk/${productName}/${product.id}`;
  };

  const handleImageClick = (image, name) => {
    setSelectedImage({ url: image || FALLBACK_IMAGE, title: name });
  };

  const handleImageError = (e) => {
    e.currentTarget.src = FALLBACK_IMAGE;
  };

  if (loading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} py-8`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <div className="h-8 w-48 bg-gray-200 rounded-lg animate-pulse"></div>
          </div>
          <div
            className={`shadow-sm rounded-xl p-6 ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
                <div className="w-full h-64 bg-gray-200 rounded-lg animate-pulse mb-4"></div>
                <div className="grid grid-cols-4 gap-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-20 bg-gray-200 rounded-lg animate-pulse"></div>
                  ))}
                </div>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-4 w-full bg-gray-200 rounded animate-pulse"></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <div key={i}>
                      <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-2"></div>
                      <div className="h-6 w-24 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="h-10 w-full bg-gray-200 rounded-lg animate-pulse"></div>
                </div>
                <div>
                  <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-2"></div>
                  <div className="flex flex-wrap gap-2">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="h-6 w-16 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {['', '', '', ''].map((_, i) => (
                        <th
                          key={i}
                          scope="col"
                          className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                        >
                          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {[...Array(3)].map((_, i) => (
                      <tr key={i}>
                        {[...Array(4)].map((_, j) => (
                          <td key={j} className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="h-4 w-20 bg-gray-200 rounded animate-pulse"></div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div
        className={`min-h-screen ${
          currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
        } flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8`}
      >
        <div className="max-w-md w-full space-y-6 text-center">
          <div>
            <XCircle className="mx-auto h-12 w-12 text-red-500" />
            <h2
              className={`mt-4 text-2xl font-bold ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
              }`}
            >
              {translations[currentLanguage].productNotFound}
            </h2>
            <p className={`mt-2 text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              {error || translations[currentLanguage].productNotFoundMessage}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} py-8`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex justify-end mb-6">
          <a
            href={getProductUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium transition-all duration-200 ${
              currentTheme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
            } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500`}
          >
            <Eye className="mr-2 h-4 w-4" />
            {translations[currentLanguage].viewInStore}
          </a>
        </div>

        {/* Product Card */}
        <div
          className={`shadow-sm rounded-xl p-6 ${
            currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-100'
          }`}
        >
          <h2
            className={`text-3xl font-semibold mb-10 ${
              currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
            }`}
          >
            {product.product_name}
          </h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Product Images */}
            <div>
              <h3 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-3`}>
                {translations[currentLanguage].productImages}
              </h3>
              <div className="mb-4">
                <img
                  src={getProductImage()}
                  alt={product.product_name}
                  className={`w-full h-64 object-contain rounded-lg border cursor-pointer ${
                    currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                  }`}
                  onClick={() => handleImageClick(getProductImage(), product.product_name)}
                  onError={handleImageError}
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {getProductImages(product).slice(0, 4).map((image, index) => (
                  <div
                    key={index}
                    className={`h-20 rounded-lg border cursor-pointer ${
                      currentTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-100 border-gray-200'
                    } flex items-center justify-center`}
                    onClick={() => handleImageClick(image, `${product.product_name} ${index + 1}`)}
                  >
                    <img
                      src={image}
                      alt={`${translations[currentLanguage].productImages} ${index + 1}`}
                      className="h-full w-full object-cover rounded-lg"
                      onError={handleImageError}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Product Info */}
            <div className="space-y-6">
              <div>
                <h3 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].productDescription}
                </h3>
                <p
                  className={`mt-1 whitespace-pre-line ${
                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                  }`}
                >
                  {product.product_description || translations[currentLanguage].noDescription}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3
                    className={`text-sm font-medium flex items-center ${
                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}
                  >
                    <Box className="mr-1 h-4 w-4" /> {translations[currentLanguage].stock}
                  </h3>
                  <p
                    className={`mt-1 text-lg font-semibold ${
                      currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                    }`}
                  >
                    {selectedVariant ? selectedVariant.variant_stock : product.stock}
                  </p>
                </div>

                <div>
                  <h3
                    className={`text-sm font-medium flex items-center ${
                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}
                  >
                    <DollarSign className="mr-1 h-4 w-4" /> {translations[currentLanguage].price}
                  </h3>
                  <p
                    className={`mt-1 text-lg font-semibold ${
                      currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                    }`}
                  >
                    {formatPrice(
                      selectedVariant
                        ? selectedVariant.variant_price
                        : product.discountPercentage > 0
                        ? product.product_price - product.realDiscount
                        : product.product_price,
                      currentLanguage
                    )}
                  </p>
                  {product.discountPercentage > 0 && !selectedVariant && (
                    <p className={`text-sm line-through ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {formatPrice(product.product_price, currentLanguage)}
                    </p>
                  )}
                </div>

                <div>
                  <h3
                    className={`text-sm font-medium flex items-center ${
                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}
                  >
                    <Tag className="mr-1 h-4 w-4" /> {translations[currentLanguage].category}
                  </h3>
                  <p className={currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'}>
                    {product.category_name || product.category_id || translations[currentLanguage].noCategory}
                  </p>
                </div>

                <div>
                  <h3
                    className={`text-sm font-medium flex items-center ${
                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`}
                  >
                    <Archive className="mr-1 h-4 w-4" /> {translations[currentLanguage].status}
                  </h3>
                  <div className="mt-1">{getStatusBadge(product.status || 'active')}</div>
                </div>
              </div>

              {/* Variant Selection */}
              {Array.isArray(product.variants) && product.variants.length > 0 && (
                <div>
                  <h3 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-2`}>
                    {translations[currentLanguage].selectVariant}
                  </h3>
                  <select
                    value={selectedVariant?.variant_name || ''}
                    onChange={(e) => {
                      const variant = product.variants.find((v) => v.variant_name === e.target.value);
                      setSelectedVariant(variant);
                    }}
                    className={`block w-full pl-3 pr-10 py-2 text-base border rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 sm:text-sm ${
                      currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'border-gray-300'
                    }`}
                  >
                    {product.variants.map((variant, index) => (
                      <option key={index} value={variant.variant_name}>
                        {variant.variant_name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Tags */}
              <div>
                <h3 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-2`}>
                  {translations[currentLanguage].tags}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray(product.keywords) && product.keywords.length > 0 ? (
                    product.keywords.map((tag, index) => (
                      <span
                        key={index}
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {translations[currentLanguage].noTags}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Variants Table */}
          {Array.isArray(product.variants) && product.variants.length > 0 && (
            <div
              className={`mt-8 pt-6 border-t ${
                currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
              }`}
            >
              <h3
                className={`text-lg font-semibold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                } mb-4`}
              >
                {translations[currentLanguage].variantList}
              </h3>
              <div className="overflow-x-auto">
                <table
                  className={`min-w-full divide-y ${
                    currentTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'
                  }`}
                >
                  <thead className={currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}>
                    <tr>
                      <th
                        scope="col"
                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                          currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {translations[currentLanguage].variantName}
                      </th>
                      <th
                        scope="col"
                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                          currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {translations[currentLanguage].variantPrice}
                      </th>
                      <th
                        scope="col"
                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                          currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {translations[currentLanguage].variantStock}
                      </th>
                      <th
                        scope="col"
                        className={`px-6 py-3 text-left text-xs font-medium uppercase tracking-wider ${
                          currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                        }`}
                      >
                        {translations[currentLanguage].variantStatus}
                      </th>
                    </tr>
                  </thead>
                  <tbody className={currentTheme === 'dark' ? 'bg-gray-800 divide-gray-600' : 'bg-white divide-gray-200'}>
                    {product.variants.map((variant, index) => (
                      <tr key={index}>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                            currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                          }`}
                        >
                          {variant.variant_name}
                        </td>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-sm ${
                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                          }`}
                        >
                          {formatPrice(variant.variant_price, currentLanguage)}
                        </td>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-sm ${
                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-500'
                          }`}
                        >
                          {variant.variant_stock}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">{getStatusBadge(variant.status || 'active')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Product Metadata */}
          <div
            className={`mt-8 pt-6 border-t ${
              currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
            }`}
          >
            <h3
              className={`text-lg font-semibold ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
              } mb-4`}
            >
              {translations[currentLanguage].additionalInfo}
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].createdAt}
                </h4>
                <p className={`mt-1 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                  {product.created_at ? formatDate(product.created_at, currentLanguage) : translations[currentLanguage].noDate}
                </p>
              </div>
              <div>
                <h4 className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {translations[currentLanguage].productId}
                </h4>
                <p className={`mt-1 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-900'}`}>
                  {product.id || translations[currentLanguage].noDate}
                </p>
              </div>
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
    </div>
  );
};

export default ProductDetail;