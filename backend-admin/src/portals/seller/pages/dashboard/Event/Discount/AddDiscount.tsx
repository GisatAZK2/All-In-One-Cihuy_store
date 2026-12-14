import { Link } from 'react-router-dom';
import { Package, Check, Loader2, Info, X } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/DiscountTranslate';
import useAddDiscount from '../../../../hooks/Discount/useAddDiscount';

const AddDiscount = () => {
  const {
    formData,
    products,
    selectedProducts,
    loading,
    productsLoading,
    error,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleInputChange,
    handleProductToggle,
    handleItemChange,
    openImageModal,
    handleSubmit,
  } = useAddDiscount();

  /* Loading State */
  if (productsLoading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className={`shadow-lg rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-2">
                <div className="h-8 w-48 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                <div className="h-4 w-64 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
              </div>
              <div className="h-10 w-40 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className={`rounded-lg shadow-lg p-6 ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i}>
                    <div className="h-4 w-24 bg-gray-700 border-gray-600 rounded animate-pulse mb-2"></div>
                    <div className="h-10 w-full bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                  </div>
                ))}
              </div>
              <div className="h-5 w-32 bg-gray-700 border-gray-600 rounded animate-pulse mb-4"></div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className={`border border-gray-200 rounded-lg p-4 shadow-lg ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-white'}`}>
                    <div className="flex items-start gap-4">
                      <div className="h-24 w-24 bg-gray-700 border-gray-600 rounded-lg animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-5 w-3/4 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                        <div className="h-4 w-full bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                        <div className="h-4 w-1/2 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Header */}
      <div className={`shadow-lg rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative flex items-center gap-2">
              <h1 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                {translations[currentLanguage].createDiscount}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'} transition-all`}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
              {/* Info Modal */}
              {showInfoModal && (
                <div
                  className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                  ref={infoModalRef}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h3 className={`text-sm font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                      {translations[currentLanguage].usageGuide}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} rounded-lg`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ol className={`list-decimal pl-4 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} space-y-2`}>
                    {translations[currentLanguage].guideItemsCreateDiscount.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                  <div
                    className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`}
                  ></div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/discounts"
                className={`inline-flex items-center px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600 hover:bg-gray-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
              >
                {translations[currentLanguage].back}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Cooldown Message */}
      {globalCooldown && (
        <div
          className={`max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8 text-center text-sm flex items-center justify-center ${currentTheme === 'dark' ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-50 text-yellow-700'}`}
        >
          <Loader2 className="animate-spin mr-2 h-4 w-4" />
          {translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)}
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className={`rounded-lg shadow-lg overflow-hidden ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <form onSubmit={handleSubmit}>
            {/* Basic Info Section */}
            <div className="p-6">
              <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'} mb-4`}>
                {translations[currentLanguage].discountName}
              </h2>

              {error && (
                <div className={`mb-4 p-3 rounded-lg text-sm ${currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-50 text-red-700'}`}>
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    {translations[currentLanguage].discountName} *
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    disabled={loading || globalCooldown}
                    className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'}`}
                    placeholder={translations[currentLanguage].discountName}
                    aria-label={translations[currentLanguage].discountName}
                  />
                </div>

                <div>
                  <label htmlFor="timezone" className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    {translations[currentLanguage].timezone} *
                  </label>
                  <select
                    id="timezone"
                    name="timezone"
                    value={formData.timezone}
                    onChange={handleInputChange}
                    disabled={loading || globalCooldown}
                    className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'}`}
                    aria-label={translations[currentLanguage].timezone}
                  >
                    <option value="Asia/Jakarta">Asia/Jakarta</option>
                    <option value="Asia/Makassar">Asia/Makassar</option>
                    <option value="Asia/Jayapura">Asia/Jayapura</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="start_time" className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    {translations[currentLanguage].startTime} *
                  </label>
                  <input
                    id="start_time"
                    name="start_time"
                    type="datetime-local"
                    required
                    value={formData.start_time}
                    onChange={handleInputChange}
                    disabled={loading || globalCooldown}
                    className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'}`}
                    aria-label={translations[currentLanguage].startTime}
                  />
                </div>

                <div>
                  <label htmlFor="end_time" className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                    {translations[currentLanguage].endTime} *
                  </label>
                  <input
                    id="end_time"
                    name="end_time"
                    type="datetime-local"
                    required
                    value={formData.end_time}
                    onChange={handleInputChange}
                    disabled={loading || globalCooldown}
                    className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'}`}
                    aria-label={translations[currentLanguage].endTime}
                  />
                </div>
              </div>
            </div>

            {/* Products Section */}
            <div className="p-6">
              <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'} mb-4`}>
                {translations[currentLanguage].selectProducts}
              </h2>

              {!Array.isArray(products) || products.length === 0 ? (
                <div className={`text-center py-8 rounded-lg shadow-sm ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-white'}`}>
                  <Package className={`mx-auto h-12 w-12 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                  <h3 className={`mt-2 text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-900'}`}>
                    {translations[currentLanguage].noProducts}
                  </h3>
                  <p className={`mt-1 text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {translations[currentLanguage].noProductsDescription}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => {
                    const productError = error.includes(product.product_data?.product_name || '') ? error : '';
                    const isProductSelected = selectedProducts.some(
                      (item) => item.product_id === product.product_id && !item.variant_id
                    );
                    const productStock = product.product_data.is_on_discount && product.product_data.store_discount_stock !== null
                      ? product.product_data.store_discount_stock
                      : product.product_data.stock;
                    return (
                      <div
                        key={product.product_id}
                        className={`border rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 ${product.product_data.is_on_discount ? 'border-red-200' : currentTheme === 'dark' ? 'border-gray-600 bg-gray-700' : 'border-gray-200 bg-white'}`}
                      >
                        <div className="p-4">
                          <div className="relative">
                            <img
                              src={product.product_data.product_image_url}
                              alt={product.product_data.product_name || `Product ${product.product_id}`}
                              className={`w-full h-48 object-cover rounded-lg border ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'} cursor-pointer hover:scale-105 transition-transform duration-300`}
                              onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                              onClick={() => openImageModal(product.product_data.product_image_url, product.product_data.product_name || `Product ${product.product_id}`)}
                              loading="lazy"
                            />
                            {product.product_data.is_on_discount && (
                              <span className={`absolute top-2 right-2 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${currentTheme === 'dark' ? 'bg-red-600 text-white' : 'bg-red-500 text-white'}`}>
                                {translations[currentLanguage].errorAlreadyOnDiscount.replace('{itemName}', '')}
                              </span>
                            )}
                          </div>
                          <div className="mt-4">
                            <h3 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                              {product.product_data.product_name || `Product ${product.product_id}`}
                            </h3>
                            <p className={`mt-1 text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} line-clamp-2`}>
                              {product.product_data.product_description || translations[currentLanguage].noDescription}
                            </p>
                            {(!Array.isArray(product.variants) || product.variants.length === 0) && (
                              <div className={`mt-1 text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                                {translations[currentLanguage].stock}: {productStock ?? 'Unlimited'}
                              </div>
                            )}
                          </div>

                          {Array.isArray(product.variants) && product.variants.length > 0 ? (
                            <div className="mt-4 space-y-3">
                              {product.variants.map((variant) => {
                                const variantError = error.includes(variant.variant_data?.variant_name || '') ? error : '';
                                const isVariantSelected = selectedProducts.some(
                                  (item) =>
                                    item.product_id === product.product_id &&
                                    item.variant_id === variant.variant_id
                                );
                                const variantStock = variant.is_on_discount && variant.store_discount_stock !== null
                                  ? variant.store_discount_stock
                                  : variant.variant_data.variant_stock;
                                return (
                                  <div
                                    key={variant.variant_id}
                                    className={`border-t pt-3 ${variant.is_on_discount ? 'border-red-100' : currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-100'}`}
                                  >
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="checkbox"
                                        id={`variant-${variant.variant_id}`}
                                        checked={isVariantSelected}
                                        onChange={() => handleProductToggle(product.product_id, variant.variant_id)}
                                        disabled={loading || globalCooldown || variant.is_on_discount}
                                        className={`h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500 ${variant.is_on_discount ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        aria-checked={isVariantSelected}
                                        aria-label={`Select ${variant.variant_data.variant_name || `Variant ${variant.variant_id}`} of ${product.product_data.product_name || `Product ${product.product_id}`} for discount`}
                                      />
                                      <label
                                        htmlFor={`variant-${variant.variant_id}`}
                                        className={`flex-1 text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}
                                      >
                                        {variant.variant_data.variant_name || `Variant ${variant.variant_id}`}
                                        {variant.is_on_discount && (
                                          <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${currentTheme === 'dark' ? 'bg-red-600 text-white' : 'bg-red-500 text-white'}`}>
                                            {translations[currentLanguage].errorAlreadyOnDiscount.replace('{itemName}', '')}
                                          </span>
                                        )}
                                        <div className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                                          {translations[currentLanguage].stock}: {variantStock ?? 'Unlimited'}
                                        </div>
                                      </label>
                                    </div>

                                    {isVariantSelected && (
                                      <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div>
                                          <label
                                            htmlFor={`stock-variant-${variant.variant_id}`}
                                            className={`block text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}
                                          >
                                            {translations[currentLanguage].stock} ({translations[currentLanguage].maxStock}: {variantStock ?? 'Unlimited'})
                                          </label>
                                          <input
                                            id={`stock-variant-${variant.variant_id}`}
                                            type="number"
                                            min="1"
                                            max={variantStock}
                                            value={
                                              selectedProducts.find(
                                                (item) =>
                                                  item.product_id === product.product_id &&
                                                  item.variant_id === variant.variant_id
                                              )?.stock || ''
                                            }
                                            onChange={(e) =>
                                              handleItemChange(
                                                product.product_id,
                                                variant.variant_id,
                                                'stock',
                                                e.target.value
                                              )
                                            }
                                            disabled={loading || globalCooldown}
                                            className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'} ${variantError ? 'border-red-500' : ''}`}
                                            placeholder={translations[currentLanguage].enterStock}
                                            aria-label={`Stock for ${variant.variant_data.variant_name || `Variant ${variant.variant_id}`} of ${product.product_data.product_name || `Product ${product.product_id}`}`}
                                          />
                                          {variantError && error.includes(translations[currentLanguage].stock) && (
                                            <p className="mt-1 text-xs text-red-600">{variantError}</p>
                                          )}
                                        </div>
                                        <div>
                                          <label
                                            htmlFor={`discount-variant-${variant.variant_id}`}
                                            className={`block text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}
                                          >
                                            {translations[currentLanguage].discount}
                                          </label>
                                          <div className="relative">
                                            <input
                                              id={`discount-variant-${variant.variant_id}`}
                                              type="number"
                                              min="0"
                                              max="100"
                                              step="0.01"
                                              value={
                                                selectedProducts.find(
                                                  (item) =>
                                                    item.product_id === product.product_id &&
                                                    item.variant_id === variant.variant_id
                                                )?.discount_percentage || ''
                                              }
                                              onChange={(e) =>
                                                handleItemChange(
                                                  product.product_id,
                                                  variant.variant_id,
                                                  'discount_percentage',
                                                  e.target.value
                                                )
                                              }
                                              disabled={loading || globalCooldown}
                                              className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'} ${variantError && error.includes(translations[currentLanguage].discount) ? 'border-red-500' : ''}`}
                                              placeholder={translations[currentLanguage].enterDiscount}
                                              aria-label={`Discount for ${variant.variant_data.variant_name || `Variant ${variant.variant_id}`} of ${product.product_data.product_name || `Product ${product.product_id}`}`}
                                            />
                                            <span className={`absolute inset-y-0 right-3 flex items-center text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>%</span>
                                          </div>
                                          {variantError && error.includes(translations[currentLanguage].discount) && (
                                            <p className="mt-1 text-xs text-red-600">{variantError}</p>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="mt-4">
                              <div className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  id={`product-${product.product_id}`}
                                  checked={isProductSelected}
                                  onChange={() => handleProductToggle(product.product_id)}
                                  disabled={loading || globalCooldown || product.product_data.is_on_discount}
                                  className={`h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-500 ${product.product_data.is_on_discount ? 'opacity-50 cursor-not-allowed' : ''}`}
                                  aria-checked={isProductSelected}
                                  aria-label={`Select ${product.product_data.product_name || `Product ${product.product_id}`} for discount`}
                                />
                                <label
                                  htmlFor={`product-${product.product_id}`}
                                  className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}
                                >
                                  {translations[currentLanguage].selectProducts}
                                </label>
                              </div>
                              {isProductSelected && (
                                <div className="mt-3 grid grid-cols-2 gap-3">
                                  <div>
                                    <label
                                      htmlFor={`stock-${product.product_id}`}
                                      className={`block text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}
                                    >
                                      {translations[currentLanguage].stock} ({translations[currentLanguage].maxStock}: {productStock ?? 'Unlimited'})
                                    </label>
                                    <input
                                      id={`stock-${product.product_id}`}
                                      type="number"
                                      min="1"
                                      max={productStock}
                                      value={
                                        selectedProducts.find(
                                          (item) => item.product_id === product.product_id && !item.variant_id
                                        )?.stock || ''
                                      }
                                      onChange={(e) =>
                                        handleItemChange(product.product_id, null, 'stock', e.target.value)
                                      }
                                      disabled={loading || globalCooldown}
                                      className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'} ${productError ? 'border-red-500' : ''}`}
                                      placeholder={translations[currentLanguage].enterStock}
                                      aria-label={`Stock for ${product.product_data.product_name || `Product ${product.product_id}`}`}
                                    />
                                    {productError && error.includes(translations[currentLanguage].stock) && (
                                      <p className="mt-1 text-xs text-red-600">{productError}</p>
                                    )}
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`discount-${product.product_id}`}
                                      className={`block text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}
                                    >
                                      {translations[currentLanguage].discount}
                                    </label>
                                    <div className="relative">
                                      <input
                                        id={`discount-${product.product_id}`}
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        value={
                                          selectedProducts.find(
                                            (item) => item.product_id === product.product_id && !item.variant_id
                                          )?.discount_percentage || ''
                                        }
                                        onChange={(e) =>
                                          handleItemChange(product.product_id, null, 'discount_percentage', e.target.value)
                                        }
                                        disabled={loading || globalCooldown}
                                        className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600' : 'bg-white border-gray-300 text-gray-900 disabled:bg-gray-50'} ${productError && error.includes(translations[currentLanguage].discount) ? 'border-red-500' : ''}`}
                                        placeholder={translations[currentLanguage].enterDiscount}
                                        aria-label={`Discount for ${product.product_data.product_name || `Product ${product.product_id}`}`}
                                      />
                                      <span className={`absolute inset-y-0 right-3 flex items-center text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>%</span>
                                    </div>
                                    {productError && error.includes(translations[currentLanguage].discount) && (
                                      <p className="mt-1 text-xs text-red-600">{productError}</p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className={`p-6 flex justify-end gap-3 ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
              <Link
                to="/discounts"
                className={`px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600 hover:bg-gray-600' : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'}`}
              >
                {translations[currentLanguage].cancel}
              </Link>
              <button
                type="submit"
                disabled={loading || globalCooldown}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 flex items-center transition ${currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-800' : 'bg-yellow-500 hover:bg-yellow-600 disabled:bg-yellow-300'} disabled:cursor-not-allowed`}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" />
                    {translations[currentLanguage].processing}
                  </>
                ) : (
                  <>
                    <Check className="-ml-1 mr-2 h-4 w-4" />
                    {translations[currentLanguage].create}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Image Popup */}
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

export default AddDiscount;