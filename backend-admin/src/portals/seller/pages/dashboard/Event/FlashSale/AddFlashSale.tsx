import { Link } from 'react-router-dom';
import { Package, Check, Loader2, Info, X } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/FlashSaleTranslate';
import useAddFlashSale from '../../../../hooks/FlashSale/useAddFlashSale';

const AddFlashSale = () => {
  const {
    formData,
    products,
    flashSaleSessions,
    selectedProducts,
    loading,
    productsLoading,
    sessionsLoading,
    error,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    isProductInFlashSale,
    handleInputChange,
    handleProductToggle,
    handleItemChange,
    handleSubmit,
    openImageModal,
  } = useAddFlashSale();

  /* Loading State */
  if (productsLoading || sessionsLoading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div
          className={`shadow-lg rounded-lg ${
            currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-2">
                <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-4 w-64 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="h-10 w-40 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <div
            className={`rounded-lg shadow-lg ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
            }`}
          >
            <div className="space-y-6">
              <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div>
              <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className={`border rounded-lg p-4 shadow-lg ${
                      currentTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="h-24 w-24 bg-gray-200 rounded-lg animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-5 w-3/4 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-full bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-1/2 bg-gray-200 rounded animate-pulse"></div>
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

  /* Main Content */
  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div
        className={`shadow-lg rounded-lg ${
          currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative flex items-center gap-2">
              <h1
                className={`text-2xl font-bold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                }`}
              >
                {translations[currentLanguage].addFlashSale}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`transition-all ${
                  currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'
                }`}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
              {/* Info Modal */}
              {showInfoModal && (
                <div
                  className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 ${
                    currentTheme === 'dark' ? 'bg-gray-800 border-gray-600' : 'bg-white border-gray-200'
                  }`}
                  ref={infoModalRef}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h3
                      className={`text-sm font-semibold ${
                        currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                      }`}
                    >
                      {translations[currentLanguage].usageGuide}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 rounded-lg ${
                        currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ol
                    className={`list-decimal pl-4 text-sm space-y-2 ${
                      currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    }`}
                  >
                    {translations[currentLanguage].guideItems.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                  <div
                    className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                      currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
                    }`}
                  ></div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`text-sm font-medium ${
                  currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                }`}
              >
                {selectedProducts.length} {translations[currentLanguage].selectedProducts}
              </span>
              <Link
                to="/flash-sales"
                className={`inline-flex items-center px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${
                  currentTheme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                } focus:outline-none focus:ring-2 focus:ring-yellow-500`}
              >
                {translations[currentLanguage].back}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div
          className={`rounded-lg shadow-lg overflow-hidden ${
            currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
          }`}
        >
          <form onSubmit={handleSubmit} className={`divide-y ${currentTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
            {/* Flash Sale Session */}
            <div className="p-6">
              <h2
                className={`text-lg font-semibold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                } mb-4`}
              >
                {translations[currentLanguage].flashSaleSession}
              </h2>

              {/* Error Message */}
              {error && (
                <div
                  className={`mb-4 p-3 rounded-lg text-sm ${
                    currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-50 text-red-700'
                  }`}
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="flash_sale_id"
                  className={`block text-sm font-medium mb-2 ${
                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                  }`}
                >
                  {translations[currentLanguage].selectSession} *
                </label>
                <select
                  id="flash_sale_id"
                  name="flash_sale_id"
                  value={formData.flash_sale_id}
                  onChange={handleInputChange}
                  disabled={loading}
                  className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${
                    currentTheme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600'
                      : 'border-gray-300 disabled:bg-gray-50'
                  }`}
                >
                  <option value="">{translations[currentLanguage].chooseSession}</option>
                  {flashSaleSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.date} - {session.sessionType} ({session.tag})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Products Section */}
            <div className="p-6">
              <h2
                className={`text-lg font-semibold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                } mb-4`}
              >
                {translations[currentLanguage].productsSection}
              </h2>

              {products.length === 0 ? (
                <div
                  className={`text-center py-8 rounded-lg shadow-sm ${
                    currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
                  }`}
                >
                  <Package
                    className={`mx-auto h-12 w-12 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}
                  />
                  <h3
                    className={`mt-2 text-sm font-medium ${
                      currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                    }`}
                  >
                    {translations[currentLanguage].noProducts}
                  </h3>
                  <p
                    className={`mt-1 text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
                  >
                    {translations[currentLanguage].noProductsMessage}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => {
                    const primaryImage = Array.isArray(product.product_data.product_image_url)
                      ? product.product_data.product_image_url[0] || '/images/fallback-placeholder.png'
                      : product.product_data.product_image_url || '/images/fallback-placeholder.png';
                    return (
                      <div
                        key={product.product_id}
                        className={`border rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 ${
                          isProductInFlashSale(product.product_id)
                            ? currentTheme === 'dark'
                              ? 'border-red-700'
                              : 'border-red-200'
                            : currentTheme === 'dark'
                            ? 'border-gray-600'
                            : 'border-gray-200'
                        } ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}
                      >
                        <div className="p-4">
                          <div className="relative">
                            <img
                              src={primaryImage}
                              alt={product.product_data.product_name}
                              className={`w-full h-48 object-cover rounded-lg border transition-transform duration-300 hover:scale-105 cursor-pointer ${
                                currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                              }`}
                              onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                              onClick={() => openImageModal(primaryImage, product.product_data.product_name)}
                              loading="lazy"
                            />
                            {isProductInFlashSale(product.product_id) && (
                              <span
                                className={`absolute top-2 right-2 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                                  currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {translations[currentLanguage].inFlashSale}
                              </span>
                            )}
                          </div>
                          <div className="mt-4">
                            <h3
                              className={`text-lg font-semibold ${
                                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                              }`}
                            >
                              {product.product_data.product_name}
                            </h3>
                            <p
                              className={`mt-1 text-sm line-clamp-2 ${
                                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                              }`}
                            >
                              {product.product_data.product_description}
                            </p>
                            <div
                              className={`mt-1 text-xs ${
                                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                              }`}
                            >
                              {translations[currentLanguage].productStock}: {product.product_data.stock ?? 'Unlimited'}
                            </div>
                          </div>

                          {product.variants?.length > 0 ? (
                            <div className="mt-4 space-y-3">
                              {product.variants.map((variant) => (
                                <div
                                  key={variant.variant_id}
                                  className={`border-t pt-3 ${
                                    isProductInFlashSale(product.product_id, variant.variant_id)
                                      ? currentTheme === 'dark'
                                        ? 'border-red-700'
                                        : 'border-red-100'
                                      : currentTheme === 'dark'
                                      ? 'border-gray-600'
                                      : 'border-gray-100'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <input
                                      type="checkbox"
                                      id={`variant-${variant.variant_id}`}
                                      checked={selectedProducts.some(
                                        (item) =>
                                          item.product_id === product.product_id &&
                                          item.variant_id === variant.variant_id
                                      )}
                                      onChange={() => handleProductToggle(product.product_id, variant.variant_id)}
                                      disabled={loading || isProductInFlashSale(product.product_id, variant.variant_id)}
                                      className={`h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500 ${
                                        currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'
                                      } ${
                                        isProductInFlashSale(product.product_id, variant.variant_id)
                                          ? 'opacity-50 cursor-not-allowed'
                                          : ''
                                      }`}
                                    />
                                    <label
                                      htmlFor={`variant-${variant.variant_id}`}
                                      className={`flex-1 text-sm font-medium ${
                                        currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                      }`}
                                    >
                                      {variant.variant_data.variant_name}
                                      {isProductInFlashSale(product.product_id, variant.variant_id) && (
                                        <span
                                          className={`ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                            currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-100 text-red-800'
                                          }`}
                                        >
                                          {translations[currentLanguage].inFlashSale}
                                        </span>
                                      )}
                                      <div
                                        className={`text-xs ${
                                          currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                        }`}
                                      >
                                        {translations[currentLanguage].productStock}: {variant.variant_data.variant_stock ?? 'Unlimited'}
                                      </div>
                                    </label>
                                  </div>

                                  {selectedProducts.some(
                                    (item) =>
                                      item.product_id === product.product_id &&
                                      item.variant_id === variant.variant_id
                                  ) && (
                                    <div className="mt-3 grid grid-cols-2 gap-3">
                                      <div>
                                        <label
                                          htmlFor={`stock-variant-${variant.variant_id}`}
                                          className={`block text-xs font-medium mb-1 ${
                                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                          }`}
                                        >
                                          {translations[currentLanguage].productStock} (Max: {variant.variant_data.variant_stock ?? 'Unlimited'})
                                        </label>
                                        <input
                                          id={`stock-variant-${variant.variant_id}`}
                                          type="number"
                                          min="1"
                                          {...(variant.variant_data.variant_stock != null ? { max: variant.variant_data.variant_stock } : {})}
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
                                          disabled={loading}
                                          className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${
                                            currentTheme === 'dark'
                                              ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600'
                                              : 'border-gray-300 disabled:bg-gray-50'
                                          }`}
                                        />
                                      </div>
                                      <div>
                                        <label
                                          htmlFor={`discount-variant-${variant.variant_id}`}
                                          className={`block text-xs font-medium mb-1 ${
                                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                          }`}
                                        >
                                          {translations[currentLanguage].productDiscount}
                                        </label>
                                        <div className="relative">
                                          <input
                                            id={`discount-variant-${variant.variant_id}`}
                                            type="number"
                                            min="1"
                                            max="100"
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
                                            disabled={loading}
                                            className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${
                                              currentTheme === 'dark'
                                                ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600'
                                                : 'border-gray-300 disabled:bg-gray-50'
                                            }`}
                                          />
                                          <span
                                            className={`absolute inset-y-0 right-3 flex items-center text-xs ${
                                              currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                            }`}
                                          >
                                            %
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            !isProductInFlashSale(product.product_id) && (
                              <div className="mt-4 flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  id={`product-${product.product_id}`}
                                  checked={selectedProducts.some(
                                    (item) => item.product_id === product.product_id && !item.variant_id
                                  )}
                                  onChange={() => handleProductToggle(product.product_id)}
                                  disabled={loading}
                                  className={`h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500 ${
                                    currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'
                                  }`}
                                />
                                <label
                                  htmlFor={`product-${product.product_id}`}
                                  className={`text-sm font-medium ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {translations[currentLanguage].productsSection}
                                </label>
                              </div>
                            )
                          )}

                          {selectedProducts.some(
                            (item) => item.product_id === product.product_id && !item.variant_id
                          ) && !product.variants?.length && (
                            <div className="mt-4 grid grid-cols-2 gap-3">
                              <div>
                                <label
                                  htmlFor={`stock-${product.product_id}`}
                                  className={`block text-xs font-medium mb-1 ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {translations[currentLanguage].productStock} (Max: {product.product_data.stock ?? 'Unlimited'})
                                </label>
                                <input
                                  id={`stock-${product.product_id}`}
                                  type="number"
                                  min="1"
                                  {...(product.product_data.stock != null ? { max: product.product_data.stock } : {})}
                                  value={
                                    selectedProducts.find(
                                      (item) => item.product_id === product.product_id && !item.variant_id
                                    )?.stock || ''
                                  }
                                  onChange={(e) =>
                                    handleItemChange(product.product_id, null, 'stock', e.target.value)
                                  }
                                  disabled={loading}
                                  className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${
                                    currentTheme === 'dark'
                                      ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600'
                                      : 'border-gray-300 disabled:bg-gray-50'
                                  }`}
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor={`discount-${product.product_id}`}
                                  className={`block text-xs font-medium mb-1 ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {translations[currentLanguage].productDiscount}
                                </label>
                                <div className="relative">
                                  <input
                                    id={`discount-${product.product_id}`}
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={
                                      selectedProducts.find(
                                        (item) => item.product_id === product.product_id && !item.variant_id
                                      )?.discount_percentage || ''
                                    }
                                    onChange={(e) =>
                                      handleItemChange(product.product_id, null, 'discount_percentage', e.target.value)
                                    }
                                    disabled={loading}
                                    className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${
                                      currentTheme === 'dark'
                                        ? 'bg-gray-700 border-gray-600 text-gray-300 disabled:bg-gray-600'
                                        : 'border-gray-300 disabled:bg-gray-50'
                                    }`}
                                  />
                                  <span
                                    className={`absolute inset-y-0 right-3 flex items-center text-xs ${
                                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                    }`}
                                  >
                                    %
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div
              className={`px-6 py-4 flex justify-end gap-3 ${
                currentTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
              }`}
            >
              <Link
                to="/flash-sales"
                className={`px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${
                  currentTheme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                } focus:outline-none focus:ring-2 focus:ring-yellow-500`}
              >
                {translations[currentLanguage].cancel}
              </Link>
              <button
                type="submit"
                disabled={loading}
                className={`px-4 py-2 text-sm font-medium text-white bg-yellow-500 rounded-lg shadow-sm hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:bg-yellow-300 disabled:cursor-not-allowed flex items-center transition`}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" />
                    {translations[currentLanguage].processing}
                  </>
                ) : (
                  <>
                    <Check className="-ml-1 mr-2 h-4 w-4" />
                    {translations[currentLanguage].registerFlashSale}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Image Modal */}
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

export default AddFlashSale;