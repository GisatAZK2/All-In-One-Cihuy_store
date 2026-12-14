import { ArrowLeft, Save, Loader2, Plus, X, Info } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/FlashSaleTranslate';
import useEditFlashSale from '../../../../hooks/FlashSale/useEditFlashSale';

const EditFlashSale = () => {
  const {
    id,
    navigate,
    loading,
    submitting,
    flashSale,
    availableProducts,
    products,
    error,
    showAddSection,
    setShowAddSection,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleProductChange,
    handleVariantChange,
    handleTempSelect,
    handleTempDiscountChange,
    handleAddProducts,
    handleSubmit,
    openImageModal,
  } = useEditFlashSale();

  /* Loading State */
  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
        }`}
      >
        <div className="text-center">
          <Loader2
            className={`h-12 w-12 animate-spin ${
              currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
            } mx-auto`}
          />
          <p
            className={`mt-4 font-medium ${
              currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
            }`}
          >
            {translations[currentLanguage].loading}
          </p>
        </div>
      </div>
    );
  }

  /* Error or No Data State */
  if (error || !flashSale || availableProducts.length === 0) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
        } p-4`}
      >
        <div
          className={`rounded-lg shadow p-6 max-w-md w-full text-center ${
            currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <div
            className={`p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 ${
              currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
            }`}
          >
            <X className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
          </div>
          <h3
            className={`text-xl font-bold ${
              currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
            } mb-2`}
          >
            {translations[currentLanguage].noData}
          </h3>
          <p
            className={`text-sm ${
              currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
            } mb-6`}
          >
            {error || translations[currentLanguage].flashSaleNotFound}
          </p>
          <button
            onClick={() => navigate('/flash-sales')}
            className={`inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
              currentTheme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                : 'bg-gray-500 text-white hover:bg-gray-600'
            }`}
          >
            <ArrowLeft className="h-5 w-5" />
            {translations[currentLanguage].back}
          </button>
        </div>
      </div>
    );
  }

  /* Main Content */
  return (
    <div
      className={`min-h-screen ${
        currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
      } p-4 sm:p-6 lg:p-8`}
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className="relative flex items-center gap-2">
            <h1
              className={`text-2xl sm:text-3xl font-bold ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
              }`}
            >
              {translations[currentLanguage].editFlashSale}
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
                  {translations[currentLanguage].guideItems?.map((item, index) => (
                    <li key={index}>{item}</li>
                  )) || <li>{translations[currentLanguage].errorLoadData}</li>}
                </ol>
                <div
                  className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                    currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
                  }`}
                ></div>
              </div>
            )}
          </div>
          <button
            onClick={() => navigate('/flash-sales')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium border transition-colors ${
              currentTheme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            <ArrowLeft className="h-5 w-5" />
            {translations[currentLanguage].back}
          </button>
        </div>

        {/* Products in Flash Sale */}
        <div
          className={`rounded-lg shadow overflow-hidden ${
            currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
          } mb-6`}
        >
          <div
            className={`p-6 border-b ${
              currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
            }`}
          >
            <h2
              className={`text-xl font-semibold ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
              }`}
            >
              {translations[currentLanguage].productsInFlashSale}
            </h2>
            <p
              className={`text-sm mt-1 ${
                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
              }`}
            >
              {translations[currentLanguage].manageProducts}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className={`divide-y ${currentTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}
          >
            {products
              .filter((p) => p.in_flash_sale || p.variants.some((v) => v.in_flash_sale))
              .map((product) => (
                <div
                  key={product.product_id}
                  className={`p-6 transition-colors ${
                    currentTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="w-full md:w-40 flex-shrink-0">
                      <img
                        src={product.product_image_url}
                        alt={product.product_name}
                        className={`w-full h-40 object-cover rounded-lg border cursor-pointer hover:scale-105 transition-transform duration-300 ${
                          currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                        }`}
                        onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                        onClick={() => openImageModal(product.product_image_url, product.product_name)}
                        loading="lazy"
                      />
                    </div>

                    <div className="flex-1">
                      <h3
                        className={`text-lg font-semibold ${
                          currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                        } mb-4`}
                      >
                        {product.product_name}
                      </h3>

                      {(!product.variants.length || !product.variants.some((v) => v.in_flash_sale)) &&
                        product.in_flash_sale && (
                          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label
                                htmlFor={`discount-${product.product_id}`}
                                className={`block text-sm font-medium mb-1 ${
                                  currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                }`}
                              >
                                {translations[currentLanguage].discountPercentage}
                              </label>
                              <div className="relative">
                                <input
                                  id={`discount-${product.product_id}`}
                                  type="number"
                                  value={product.discount_percentage}
                                  onChange={(e) =>
                                    handleProductChange(product.product_id, 'discount_percentage', e.target.value)
                                  }
                                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                    currentTheme === 'dark'
                                      ? 'bg-gray-700 border-gray-600 text-gray-300'
                                      : 'border-gray-300'
                                  }`}
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  placeholder="60"
                                  required
                                />
                                <span
                                  className={`absolute right-3 top-2 ${
                                    currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                                  }`}
                                >
                                  %
                                </span>
                              </div>
                            </div>
                            <div>
                              <label
                                htmlFor={`stock-${product.product_id}`}
                                className={`block text-sm font-medium mb-1 ${
                                  currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                }`}
                              >
                                {translations[currentLanguage].availableStock}
                              </label>
                              <input
                                id={`stock-${product.product_id}`}
                                type="number"
                                value={product.stock}
                                onChange={(e) => handleProductChange(product.product_id, 'stock', e.target.value)}
                                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                  currentTheme === 'dark'
                                    ? 'bg-gray-700 border-gray-600 text-gray-300'
                                    : 'border-gray-300'
                                  }`}
                                min="0"
                                max="10000"
                                step="1"
                                required
                              />
                            </div>
                          </div>
                        )}

                      {product.variants.length > 0 && (
                        <div className="mt-4 space-y-4">
                          {product.variants
                            .filter((variant) => variant.in_flash_sale)
                            .map((variant) => (
                              <div
                                key={variant.variant_id}
                                className={`p-4 rounded-lg ${
                                  currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                                }`}
                              >
                                <div className="flex flex-col md:flex-row gap-4">
                                  <img
                                    src={variant.variant_image_url}
                                    alt={variant.variant_name}
                                    className={`w-full md:w-24 h-24 object-cover rounded-lg border cursor-pointer hover:scale-105 transition-transform duration-300 ${
                                      currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                                    }`}
                                    onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                                    onClick={() => openImageModal(variant.variant_image_url, variant.variant_name)}
                                    loading="lazy"
                                  />
                                  <div className="flex-1">
                                    <h4
                                      className={`text-sm font-medium mb-3 ${
                                        currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                      }`}
                                    >
                                      {translations[currentLanguage].variant}: {variant.variant_name}
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label
                                          htmlFor={`discount-variant-${variant.variant_id}`}
                                          className={`block text-sm font-medium mb-1 ${
                                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                          }`}
                                        >
                                          {translations[currentLanguage].discountPercentage}
                                        </label>
                                        <div className="relative">
                                          <input
                                            id={`discount-variant-${variant.variant_id}`}
                                            type="number"
                                            value={variant.discount_percentage}
                                            onChange={(e) =>
                                              handleVariantChange(
                                                product.product_id,
                                                variant.variant_id,
                                                'discount_percentage',
                                                e.target.value
                                              )
                                            }
                                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                              currentTheme === 'dark'
                                                ? 'bg-gray-700 border-gray-600 text-gray-300'
                                                : 'border-gray-300'
                                              }`}
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            placeholder="60"
                                            required
                                          />
                                          <span
                                            className={`absolute right-3 top-2 ${
                                              currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                                            }`}
                                          >
                                            %
                                          </span>
                                        </div>
                                      </div>
                                      <div>
                                        <label
                                          htmlFor={`stock-variant-${variant.variant_id}`}
                                          className={`block text-sm font-medium mb-1 ${
                                            currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                          }`}
                                        >
                                          {translations[currentLanguage].availableStock}
                                        </label>
                                        <input
                                          id={`stock-variant-${variant.variant_id}`}
                                          type="number"
                                          value={variant.variant_stock}
                                          onChange={(e) =>
                                            handleVariantChange(
                                              product.product_id,
                                              variant.variant_id,
                                              'variant_stock',
                                              e.target.value
                                            )
                                          }
                                          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                            currentTheme === 'dark'
                                              ? 'bg-gray-700 border-gray-600 text-gray-300'
                                              : 'border-gray-300'
                                            }`}
                                          min="0"
                                          max="10000"
                                          step="1"
                                          required
                                        />
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

            {/* Form Actions */}
            <div
              className={`p-6 flex flex-col sm:flex-row justify-between items-center gap-4 ${
                currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setShowAddSection(!showAddSection)}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium border transition-colors w-full sm:w-auto justify-center ${
                  currentTheme === 'dark'
                    ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Plus className="h-5 w-5" />
                {showAddSection
                  ? translations[currentLanguage].hideProducts
                  : translations[currentLanguage].addOtherProducts}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors w-full sm:w-auto justify-center ${
                  currentTheme === 'dark'
                    ? 'bg-yellow-600 text-white hover:bg-yellow-700 disabled:bg-yellow-800 disabled:cursor-not-allowed'
                    : 'bg-yellow-500 text-white hover:bg-yellow-600 disabled:bg-yellow-300 disabled:cursor-not-allowed'
                }`}
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Save className="h-5 w-5" />
                )}
                {submitting ? translations[currentLanguage].processing : translations[currentLanguage].saveChanges}
              </button>
            </div>
          </form>
        </div>

        {/* Add Products Section */}
        {showAddSection && (
          <div
            className={`rounded-lg shadow overflow-hidden ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white'
            } mb-6`}
          >
            <div
              className={`p-6 border-b ${
                currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
              }`}
            >
              <h2
                className={`text-xl font-semibold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                }`}
              >
                {translations[currentLanguage].addOtherProducts}
              </h2>
              <p
                className={`text-sm mt-1 ${
                  currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}
              >
                {translations[currentLanguage].manageProducts}
              </p>
            </div>

            <div className={`divide-y ${currentTheme === 'dark' ? 'divide-gray-600' : 'divide-gray-200'}`}>
              {products
                .filter((p) => !p.in_flash_sale && !p.variants.some((v) => v.in_flash_sale))
                .map((product) => (
                  <div
                    key={product.product_id}
                    className={`p-6 transition-colors ${
                      currentTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row gap-6">
                      <div className="w-full md:w-40 flex-shrink-0">
                        <img
                          src={product.product_image_url}
                          alt={product.product_name}
                          className={`w-full h-40 object-cover rounded-lg border cursor-pointer hover:scale-105 transition-transform duration-300 ${
                            currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                          }`}
                          onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                          onClick={() => openImageModal(product.product_image_url, product.product_name)}
                          loading="lazy"
                        />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            {product.variants.length === 0 && (
                              <label className="inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={product.temp_selected || false}
                                  onChange={() => handleTempSelect(product.product_id)}
                                  className="h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500"
                                  aria-checked={product.temp_selected || false}
                                  aria-label={`Select ${product.product_name} for flash sale`}
                                />
                                <span
                                  className={`text-sm font-medium ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {product.product_name}
                                </span>
                              </label>
                            )}
                            {product.variants.length > 0 && (
                              <h3
                                className={`text-lg font-semibold ${
                                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                                }`}
                              >
                                {product.product_name}
                              </h3>
                            )}
                          </div>
                        </div>

                        {product.variants.length > 0 ? (
                          <div className="mt-4 space-y-3">
                            {product.variants.map((variant) => (
                              <div
                                key={variant.variant_id}
                                className={`border-t pt-3 ${
                                  currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-100'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <input
                                    type="checkbox"
                                    id={`variant-${variant.variant_id}`}
                                    checked={variant.temp_selected || false}
                                    onChange={() => handleTempSelect(product.product_id, variant.variant_id)}
                                    className={`h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500 ${
                                      currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'
                                    }`}
                                  />
                                  <label
                                    htmlFor={`variant-${variant.variant_id}`}
                                    className={`flex-1 text-sm font-medium ${
                                      currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                    }`}
                                  >
                                    {variant.variant_name}
                                    <div
                                      className={`text-xs ${
                                        currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                                      }`}
                                    >
                                      {translations[currentLanguage].availableStock}: {variant.variant_stock}
                                    </div>
                                  </label>
                                </div>

                                {variant.temp_selected && (
                                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label
                                        htmlFor={`discount-variant-${variant.variant_id}`}
                                        className={`block text-sm font-medium mb-1 ${
                                          currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                        }`}
                                      >
                                        {translations[currentLanguage].discountPercentage}
                                      </label>
                                      <div className="relative">
                                        <input
                                          id={`discount-variant-${variant.variant_id}`}
                                          type="number"
                                          value={variant.discount_percentage}
                                          onChange={(e) =>
                                            handleTempDiscountChange(
                                              product.product_id,
                                              variant.variant_id,
                                              'discount_percentage',
                                              e.target.value
                                            )
                                          }
                                          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                            currentTheme === 'dark'
                                              ? 'bg-gray-700 border-gray-600 text-gray-300'
                                              : 'border-gray-300'
                                            }`}
                                          min="0"
                                          max="100"
                                          step="0.01"
                                          placeholder="10"
                                          required
                                        />
                                        <span
                                          className={`absolute right-3 top-2 ${
                                            currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                                          }`}
                                        >
                                          %
                                        </span>
                                      </div>
                                    </div>
                                    <div>
                                      <label
                                        htmlFor={`stock-variant-${variant.variant_id}`}
                                        className={`block text-sm font-medium mb-1 ${
                                          currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                        }`}
                                      >
                                        {translations[currentLanguage].availableStock}
                                      </label>
                                      <input
                                        id={`stock-variant-${variant.variant_id}`}
                                        type="number"
                                        value={variant.variant_stock}
                                        onChange={(e) =>
                                          handleTempDiscountChange(
                                            product.product_id,
                                            variant.variant_id,
                                            'variant_stock',
                                            e.target.value
                                          )
                                        }
                                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                          currentTheme === 'dark'
                                            ? 'bg-gray-700 border-gray-600 text-gray-300'
                                            : 'border-gray-300'
                                        }`}
                                        min="0"
                                        max="10000"
                                        step="1"
                                        required
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          product.temp_selected && (
                            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label
                                  htmlFor={`discount-${product.product_id}`}
                                  className={`block text-sm font-medium mb-1 ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {translations[currentLanguage].discountPercentage}
                                </label>
                                <div className="relative">
                                  <input
                                    id={`discount-${product.product_id}`}
                                    type="number"
                                    value={product.discount_percentage}
                                    onChange={(e) =>
                                      handleTempDiscountChange(product.product_id, null, 'discount_percentage', e.target.value)
                                    }
                                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                      currentTheme === 'dark'
                                        ? 'bg-gray-700 border-gray-600 text-gray-300'
                                        : 'border-gray-300'
                                    }`}
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    placeholder="10"
                                    required
                                  />
                                  <span
                                    className={`absolute right-3 top-2 ${
                                      currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-400'
                                    }`}
                                  >
                                    %
                                  </span>
                                </div>
                              </div>
                              <div>
                                <label
                                  htmlFor={`stock-${product.product_id}`}
                                  className={`block text-sm font-medium mb-1 ${
                                    currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                                  }`}
                                >
                                  {translations[currentLanguage].availableStock}
                                </label>
                                <input
                                  id={`stock-${product.product_id}`}
                                  type="number"
                                  value={product.stock}
                                  onChange={(e) =>
                                    handleTempDiscountChange(product.product_id, null, 'stock', e.target.value)
                                  }
                                  className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors ${
                                    currentTheme === 'dark'
                                      ? 'bg-gray-700 border-gray-600 text-gray-300'
                                      : 'border-gray-300'
                                  }`}
                                  min="0"
                                  max="10000"
                                  step="1"
                                  required
                                />
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ))}

              {/* Add Products Button */}
              <div
                className={`p-6 flex justify-end ${
                  currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={handleAddProducts}
                  disabled={submitting || !products.some((p) => p.temp_selected || p.variants.some((v) => v.temp_selected))}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
                    currentTheme === 'dark'
                      ? 'bg-yellow-600 text-white hover:bg-yellow-700 disabled:bg-yellow-800 disabled:cursor-not-allowed'
                      : 'bg-yellow-500 text-white hover:bg-yellow-600 disabled:bg-yellow-300 disabled:cursor-not-allowed'
                  }`}
                >
                  <Plus className="h-5 w-5" />
                  {translations[currentLanguage].addSelectedProducts}
                </button>
              </div>
            </div>
          </div>
        )}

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
    </div>
  );
};

export default EditFlashSale;
