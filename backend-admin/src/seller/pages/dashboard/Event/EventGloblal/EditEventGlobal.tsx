import { Link } from 'react-router-dom';
import { Loader2, ArrowLeft, Save, X, Info } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/EventGlobalTranslate';
import { getThemeClasses, formatPrice } from '../../../../utils/EventGlobalUtils';
import useEditEventProduct from '../../../../hooks/EventGlobal/useEditEventProduct';

const EditEventProduct = () => {
  const {
    eventId,
    item,
    stock,
    eventDiscount,
    loading,
    submitting,
    currentTheme,
    currentLanguage,
    showInfoModal,
    setShowInfoModal,
    error,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleInputChange,
    handleSubmit,
    openImageModal,
    maxStock,
    originalPrice,
    finalPrice,
    isDiscounted,
    eventPeriod,
    displayName,
  } = useEditEventProduct();

  /* Loading State */
  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${getThemeClasses(currentTheme, 'background')}`}>
        <div className="text-center">
          <Loader2 className={`h-12 w-12 animate-spin ${getThemeClasses(currentTheme, 'text-muted')} mx-auto`} />
          <p className={`mt-4 font-medium ${getThemeClasses(currentTheme, 'text-secondary')}`}>
            {translations[currentLanguage].loading}
          </p>
        </div>
      </div>
    );
  }

  /* Item Not Found */
  if (!item) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${getThemeClasses(currentTheme, 'background')}`}>
        <div className={`rounded-lg shadow p-6 max-w-md w-full text-center ${getThemeClasses(currentTheme, 'card')}`}>
          <div className={`p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 ${getThemeClasses(currentTheme, 'border')}`}>
            <ArrowLeft className={`h-8 w-8 ${getThemeClasses(currentTheme, 'text-muted')}`} />
          </div>
          <h3 className={`text-xl font-bold mb-2 ${getThemeClasses(currentTheme, 'text-primary')}`}>
            {translations[currentLanguage].errorProductNotFound}
          </h3>
          <p className={`mb-6 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
            {translations[currentLanguage].errorProductNotFound}
          </p>
          <Link
            to={`/detail-event-global/${eventId}`}
            className={`inline-flex items-center gap-2 px-6 py-2 text-white rounded-lg font-medium transition-colors ${getThemeClasses(currentTheme, 'button-primary')}`}
          >
            <ArrowLeft className="h-5 w-5" />
            {translations[currentLanguage].back}
          </Link>
        </div>
      </div>
    );
  }

  /* Main Content */
  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${getThemeClasses(currentTheme, 'background')}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className="relative flex items-center gap-2">
            <h1 className={`text-2xl sm:text-3xl font-bold ${getThemeClasses(currentTheme, 'text-primary')}`}>
              {item.variant_id
                ? translations[currentLanguage].editVariant.replace('Variant', `Variant ${item.variant_name || translations[currentLanguage].unknownVariant}`)
                : translations[currentLanguage].editProduct.replace('Product', item.product_name || translations[currentLanguage].unknownProduct)}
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
                  {translations[currentLanguage].guideItemsEditProduct.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <div
                  className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${getThemeClasses(currentTheme, 'modal-arrow')}`}
                ></div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')}`}>
              {displayName}
            </span>
            <Link
              to={`/detail-event-global/${eventId}`}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium border transition-colors ${getThemeClasses(currentTheme, 'button-secondary')}`}
            >
              <ArrowLeft className="h-5 w-5" />
              {translations[currentLanguage].back}
            </Link>
          </div>
        </div>

        {/* Form Section */}
        <div className={`rounded-lg shadow overflow-hidden mb-6 ${getThemeClasses(currentTheme, 'card')}`}>
          <div className={`p-6 border-b ${getThemeClasses(currentTheme, 'divider')}`}>
            <h2 className={`text-xl font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
              {translations[currentLanguage].editProductDetails}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className={`divide-y ${getThemeClasses(currentTheme, 'divider')}`}>
            {/* Error Message */}
            {error && (
              <div className={`p-6 ${currentTheme === 'dark' ? 'bg-red-900 text-red-300' : 'bg-red-50 text-red-700'}`}>
                {error}
              </div>
            )}
            {/* Product Details */}
            <div className={`p-6 ${currentTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}>
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-shrink-0">
                  {item.product_image_url && (
                    <img
                      src={item.product_image_url}
                      alt={displayName}
                      className={`h-32 w-32 object-cover rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform duration-300 ${getThemeClasses(currentTheme, 'border')}`}
                      onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                      onClick={() => openImageModal(item.product_image_url, displayName)}
                      loading="lazy"
                    />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-4">
                    <h3 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                      {displayName}
                    </h3>
                    {isDiscounted && (
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${currentTheme === 'dark' ? 'bg-red-600 text-white' : 'bg-red-500 text-white'}`}>
                        {item.event_discount}% OFF
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                        {translations[currentLanguage].originalPrice}
                      </label>
                      <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')} ${isDiscounted ? 'line-through text-red-500' : ''}`}>
                        {formatPrice(originalPrice, currentLanguage)}
                      </p>
                    </div>
                    {isDiscounted && (
                      <div>
                        <label className={`block text-sm font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                          {translations[currentLanguage].finalPrice}
                        </label>
                        <p className={`text-sm font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                          {formatPrice(finalPrice, currentLanguage)}
                        </p>
                      </div>
                    )}
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                        {translations[currentLanguage].eventPeriod}
                      </label>
                      <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                        {eventPeriod}
                      </p>
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                        {translations[currentLanguage].productStock} (Max: {maxStock})
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={maxStock}
                        value={stock}
                        onChange={(e) => handleInputChange('stock', e.target.value, maxStock)}
                        disabled={submitting}
                        className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600 ${stock !== '' && parseInt(stock) > maxStock ? 'border-red-500 bg-red-50' : ''}`}
                        placeholder={translations[currentLanguage].enterStock || 'Enter stock'}
                        required
                        aria-label={`Stock for ${displayName}`}
                      />
                    </div>
                    <div>
                      <label className={`block text-sm font-medium mb-1 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                        {translations[currentLanguage].productDiscount}
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={eventDiscount}
                          onChange={(e) => handleInputChange('event_discount', e.target.value, 100)}
                          disabled={submitting}
                          className={`block w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition ${getThemeClasses(currentTheme, 'border')} ${getThemeClasses(currentTheme, 'text-secondary')} disabled:bg-gray-600 ${eventDiscount !== '' && (parseInt(eventDiscount) > 100 || parseInt(eventDiscount) < 0) ? 'border-red-500 bg-red-50' : ''}`}
                          placeholder={translations[currentLanguage].enterDiscount || 'Enter discount'}
                          required
                          aria-label={`Discount for ${displayName}`}
                        />
                        <span className={`absolute inset-y-0 right-3 flex items-center text-xs ${getThemeClasses(currentTheme, 'text-muted')}`}>
                          %
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className={`p-6 flex justify-end gap-4 ${getThemeClasses(currentTheme, 'background')}`}>
              <Link
                to={`/detail-event-global/${eventId}`}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium border transition-colors ${getThemeClasses(currentTheme, 'button-secondary')}`}
              >
                <ArrowLeft className="h-5 w-5" />
                {translations[currentLanguage].cancel}
              </Link>
              <button
                type="submit"
                disabled={submitting || stock === '' || eventDiscount === ''}
                className={`flex items-center gap-2 px-6 py-3 text-white rounded-lg font-medium transition-colors ${getThemeClasses(currentTheme, 'button-primary')} ${submitting || stock === '' || eventDiscount === '' ? 'cursor-not-allowed opacity-50' : ''}`}
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Save className="h-5 w-5" />
                )}
                {translations[currentLanguage].saveChanges}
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

export default EditEventProduct;
