import { Link } from 'react-router-dom';
import { Package, Check, Loader2, Info, X } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/EventGlobalTranslate';
import { getThemeClasses, formatDate } from '../../../../utils/EventGlobalUtils';
import useAddEventGlobal from '../../../../hooks/EventGlobal/useAddEventGlobal';

const AddEventGlobal = () => {
  const {
    navigate,
    products,
    selectedProducts,
    loading,
    submitting,
    currentTheme,
    currentLanguage,
    eventId,
    setEventId,
    eventList,
    showInfoModal,
    setShowInfoModal,
    error,
    categoryMessage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleProductSelect,
    handleInputChange,
    formatPrice,
    handleSubmit,
    openImageModal,
  } = useAddEventGlobal();

  /* Loading State */
  if (loading) {
    return (
      <div className={`min-h-screen ${getThemeClasses(currentTheme, 'background')}`}>
        <div className={`shadow-lg rounded-lg ${getThemeClasses(currentTheme, 'card')}`}>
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
          <div className={`rounded-lg shadow-lg ${getThemeClasses(currentTheme, 'card')}`}>
            <div className="space-y-6 p-6">
              <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-10 w-full bg-gray-200 rounded animate-pulse"></div>
              <div className="h-5 w-32 bg-gray-200 rounded animate-pulse mb-4"></div>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className={`border rounded-lg p-4 shadow-lg ${getThemeClasses(currentTheme, 'card')}`}>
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
    <div className={`min-h-screen ${getThemeClasses(currentTheme, 'background')}`}>
      <div className={`shadow-lg rounded-lg ${getThemeClasses(currentTheme, 'card')}`}>
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative flex items-center gap-2">
              <h1 className={`text-2xl font-bold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].addEvent}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={getThemeClasses(currentTheme, 'button-secondary')}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
              {/* Info Modal */}
              {showInfoModal && (
                <div
                  className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 ${getThemeClasses(currentTheme, 'modal')}`}
                  ref={infoModalRef}
                >
                  <div className="flex justify-between items-center mb-3">
                    <h3 className={`text-sm font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                      {translations[currentLanguage].usageGuide}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 rounded-lg ${getThemeClasses(currentTheme, 'button-secondary')}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <ol className={`list-decimal pl-4 text-sm space-y-2 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                    {translations[currentLanguage].guideItems.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                  <div
                    className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${getThemeClasses(currentTheme, 'modal-arrow')}`}
                  ></div>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-sm font-medium ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                {selectedProducts.length} {translations[currentLanguage].selectedProducts}
              </span>
              <Link
                to="/event-global"
                className={`inline-flex items-center px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${getThemeClasses(currentTheme, 'button-secondary')}`}
              >
                {translations[currentLanguage].back}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className={`rounded-lg shadow-lg overflow-hidden ${getThemeClasses(currentTheme, 'card')}`}>
          <form onSubmit={handleSubmit} className={`divide-y ${getThemeClasses(currentTheme, 'divider')}`}>
            {/* Event Selection */}
            <div className="p-6">
              <h2 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')} mb-4`}>
                {translations[currentLanguage].selectSession}
              </h2>

              {error && (
                <div className={`mb-4 p-3 rounded-lg text-sm ${currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-50 text-red-700'}`}>
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="event_id" className={`block text-sm font-medium mb-2 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                  {translations[currentLanguage].selectSession} *
                </label>
                <select
                  id="event_id"
                  value={eventId}
                  onChange={(e) => setEventId(e.target.value)}
                  disabled={submitting}
                  className={`block w-full px-4 py-3 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 text-base font-medium transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-primary')} ${currentTheme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'} disabled:bg-gray-200 disabled:text-gray-500`}
                  aria-label={translations[currentLanguage].selectSession}
                >
                  <option value="" className={`${currentTheme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}>
                    {translations[currentLanguage].chooseSession}
                  </option>
                  {eventList.map((event) => (
                    <option
                      key={event.id}
                      value={event.id}
                      className={`${currentTheme === 'dark' ? 'bg-gray-800 text-white' : 'bg-white text-gray-900'}`}
                    >
                      {formatDate(event.start_time, currentLanguage)} - {formatDate(event.end_time, currentLanguage)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product Selection */}
            <div className="p-6">
              <h2 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')} mb-4`}>
                {translations[currentLanguage].selectProducts}
              </h2>

              {eventId ? (
                <>
                  {categoryMessage && (
                    <div className={`text-center py-4 text-sm font-medium ${currentTheme === 'dark' ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-50 text-yellow-700'}`}>
                      {categoryMessage}
                    </div>
                  )}
                  {products.length === 0 ? (
                    <div className={`text-center py-8 rounded-lg shadow-sm ${getThemeClasses(currentTheme, 'card')}`}>
                      <Package className={`mx-auto h-12 w-12 ${getThemeClasses(currentTheme, 'text-muted')}`} />
                      <h3 className={`mt-2 text-sm font-medium ${getThemeClasses(currentTheme, 'text-primary')}`}>
                        {translations[currentLanguage].noProducts}
                      </h3>
                      <p className={`mt-1 text-sm ${getThemeClasses(currentTheme, 'text-muted')}`}>
                        {translations[currentLanguage].noProductsMessage}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {products.map((product) => {
                        const maxStock = product.stock || 0;
                        const selectedItem = selectedProducts.find((p) => p.product_id === product.id && !p.variant_id);
                        const currentStock = selectedItem ? selectedItem.event_stock : 0;
                        const hasVariants = product.variants?.length > 0;
                        const priceDisplay = hasVariants
                          ? product.min_price === product.max_price
                            ? formatPrice(product.min_price)
                            : `${formatPrice(product.min_price)} - ${formatPrice(product.max_price)}`
                          : formatPrice(product.product_price);
                        console.log(`Rendering product: ${product.product_name}`, {
                          maxStock,
                          hasVariants,
                          priceDisplay,
                          variants: product.variants,
                          category_id: product.category_id || product.category,
                        });
                        return (
                          <div
                            key={product.id}
                            className={`border rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'card')}`}
                          >
                            <div className="p-4">
                              <div className="flex items-start gap-4">
                                {product.product_image_url && (
                                  <img
                                    src={product.product_image_url}
                                    alt={product.product_name || `Product ${product.id}`}
                                    className={`h-24 w-24 object-cover rounded-lg cursor-pointer hover:scale-105 transition-transform duration-300 ${getThemeClasses(currentTheme, 'border')}`}
                                    onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                                    onClick={() => openImageModal(product.product_image_url, product.product_name || `Product ${product.id}`)}
                                    loading="lazy"
                                  />
                                )}
                                <div className="flex-1">
                                  <h3 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                                    {product.product_name || `Product ${product.id}`}
                                  </h3>
                                  {!hasVariants && (
                                    <div className="mt-4 flex items-center gap-3">
                                      <input
                                        type="checkbox"
                                        id={`product-${product.id}`}
                                        checked={!!selectedItem}
                                        onChange={() => handleProductSelect(product.id)}
                                        disabled={submitting}
                                        className={`h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500 ${getThemeClasses(currentTheme, 'border')}`}
                                        aria-checked={!!selectedItem}
                                        aria-label={`Select ${product.product_name || `Product ${product.id}`} for event`}
                                      />
                                      <label
                                        htmlFor={`product-${product.id}`}
                                        className={`text-sm font-medium ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                      >
                                        {translations[currentLanguage].productsSection}
                                      </label>
                                    </div>
                                  )}
                                </div>
                              </div>
                              {selectedItem && !hasVariants && (
                                <div className="mt-4 grid grid-cols-2 gap-3">
                                  <div>
                                    <label
                                      htmlFor={`stock-${product.id}`}
                                      className={`block text-xs font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                    >
                                      {translations[currentLanguage].productStock} (Max: {maxStock})
                                    </label>
                                    <input
                                      id={`stock-${product.id}`}
                                      type="number"
                                      min="0"
                                      max={maxStock}
                                      value={currentStock}
                                      onChange={(e) => handleInputChange(product.id, null, 'event_stock', e.target.value, maxStock)}
                                      disabled={submitting}
                                      className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600 ${
                                        currentStock > maxStock ? 'border-red-500 bg-red-50' : ''
                                      }`}
                                      aria-label={`Stock for ${product.product_name || `Product ${product.id}`}`}
                                    />
                                  </div>
                                  <div>
                                    <label
                                      htmlFor={`discount-${product.id}`}
                                      className={`block text-xs font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                    >
                                      {translations[currentLanguage].productDiscount}
                                    </label>
                                    <div className="relative">
                                      <input
                                        id={`discount-${product.id}`}
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={selectedItem.discount_percentage}
                                        onChange={(e) => handleInputChange(product.id, null, 'discount_percentage', e.target.value, 100)}
                                        disabled={submitting}
                                        className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600`}
                                        aria-label={`Discount for ${product.product_name || `Product ${product.id}`}`}
                                      />
                                      <span className={`absolute inset-y-0 right-3 flex items-center text-xs ${getThemeClasses(currentTheme, 'text-muted')}`}>
                                        %
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                              {product.variants?.map((variant) => {
                                const maxVariantStock = variant.variant_stock || 0;
                                const selectedVariantItem = selectedProducts.find((p) => p.product_id === product.id && p.variant_id === variant.id);
                                const currentVariantStock = selectedVariantItem ? selectedVariantItem.event_stock : 0;
                                console.log(`Rendering variant: ${variant.variant_name} for ${product.product_name}`, {
                                  maxVariantStock,
                                  variant_price: variant.variant_price,
                                  final_price: variant.final_price,
                                  applied_discount: variant.applied_discount,
                                  productCategory: product.category_id || product.category,
                                });
                                return (
                                  <div key={`variant-${variant.id}`} className={`mt-4 border-t pt-3 ${getThemeClasses(currentTheme, 'border')}`}>
                                    <div className="flex items-center gap-3">
                                      <input
                                        type="checkbox"
                                        id={`variant-${product.id}-${variant.id}`}
                                        checked={!!selectedVariantItem}
                                        onChange={() => handleProductSelect(product.id, variant.id)}
                                        disabled={submitting}
                                        className={`h-4 w-4 rounded border text-yellow-500 focus:ring-yellow-500 ${getThemeClasses(currentTheme, 'border')}`}
                                        aria-checked={!!selectedVariantItem}
                                        aria-label={`Select ${variant.variant_name || `Variant ${variant.id}`} of ${product.product_name || `Product ${product.id}`} for event`}
                                      />
                                      <label
                                        htmlFor={`variant-${product.id}-${variant.id}`}
                                        className={`flex-1 text-sm font-medium ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                      >
                                        {translations[currentLanguage].variant}: {variant.variant_name || `Variant ${variant.id}`}
                                        <div className={`text-xs ${getThemeClasses(currentTheme, 'text-muted')}`}>
                                          {translations[currentLanguage].price}: {formatPrice(variant.final_price || variant.variant_price)}
                                        </div>
                                        <div className={`text-xs ${getThemeClasses(currentTheme, 'text-muted')}`}>
                                          {translations[currentLanguage].availableStock}: {maxVariantStock}
                                        </div>
                                      </label>
                                    </div>
                                    {selectedVariantItem && (
                                      <div className="mt-3 grid grid-cols-2 gap-3">
                                        <div>
                                          <label
                                            htmlFor={`stock-variant-${variant.id}`}
                                            className={`block text-xs font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                          >
                                            {translations[currentLanguage].productStock} (Max: {maxVariantStock})
                                          </label>
                                          <input
                                            id={`stock-variant-${variant.id}`}
                                            type="number"
                                            min="0"
                                            max={maxVariantStock}
                                            value={currentVariantStock}
                                            onChange={(e) => handleInputChange(product.id, variant.id, 'event_stock', e.target.value, maxVariantStock)}
                                            disabled={submitting}
                                            className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600 ${
                                              currentVariantStock > maxVariantStock ? 'border-red-500 bg-red-50' : ''
                                            }`}
                                            aria-label={`Stock for ${variant.variant_name || `Variant ${variant.id}`} of ${product.product_name || `Product ${product.id}`}`}
                                          />
                                        </div>
                                        <div>
                                          <label
                                            htmlFor={`discount-variant-${variant.id}`}
                                            className={`block text-xs font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}
                                          >
                                            {translations[currentLanguage].productDiscount}
                                          </label>
                                          <div className="relative">
                                            <input
                                              id={`discount-variant-${variant.id}`}
                                              type="number"
                                              min="0"
                                              max="100"
                                              value={selectedVariantItem.discount_percentage}
                                              onChange={(e) => handleInputChange(product.id, variant.id, 'discount_percentage', e.target.value, 100)}
                                              disabled={submitting}
                                              className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600`}
                                              aria-label={`Discount for ${variant.variant_name || `Variant ${variant.id}`} of ${product.product_name || `Product ${product.id}`}`}
                                            />
                                            <span className={`absolute inset-y-0 right-3 flex items-center text-xs ${getThemeClasses(currentTheme, 'text-muted')}`}>
                                              %
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                <div className={`text-center py-8 rounded-lg shadow-sm ${getThemeClasses(currentTheme, 'card')}`}>
                  <Package className={`mx-auto h-12 w-12 ${getThemeClasses(currentTheme, 'text-muted')}`} />
                  <h3 className={`mt-2 text-sm font-medium ${getThemeClasses(currentTheme, 'text-primary')}`}>
                    {translations[currentLanguage].selectSession}
                  </h3>
                  <p className={`mt-1 text-sm ${getThemeClasses(currentTheme, 'text-muted')}`}>
                    {translations[currentLanguage].selectSession}
                  </p>
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className={`px-6 py-4 flex justify-end gap-3 ${getThemeClasses(currentTheme, 'background')}`}>
              <Link
                to="/event-global"
                className={`px-4 py-2 text-sm font-medium border rounded-lg shadow-sm transition ${getThemeClasses(currentTheme, 'button-secondary')}`}
              >
                {translations[currentLanguage].cancel}
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className={`px-4 py-2 text-sm font-medium text-white bg-yellow-500 rounded-lg shadow-sm hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:bg-yellow-300 disabled:cursor-not-allowed flex items-center transition`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" />
                    {translations[currentLanguage].processing}
                  </>
                ) : (
                  <>
                    <Check className="-ml-1 mr-2 h-4 w-4" />
                    {translations[currentLanguage].registerEvent}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Image Modal */ }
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

export default AddEventGlobal;