import { ArrowLeft, Save, Loader2, Info, X } from 'lucide-react';
import { translations } from '../../../../translations/DiscountTranslate';
import { formatDate } from '../../../../utils/DiscountUtils';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import useEditDiscount from '../../../../hooks/Discount/useEditDiscount';

const EditDiscount = () => {
  const {
    discount,
    availableProducts,
    loading,
    errors,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    selectedImage,
    setSelectedImage,
    formData,
    id,
    navigate,
    infoModalRef,
    handleItemChange,
    openImageModal,
    handleSubmit,
  } = useEditDiscount();

  /* Loading State */
  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className="text-center">
          <Loader2 className={`h-12 w-12 animate-spin ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mx-auto`} />
          <p className={`mt-4 font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
            {translations[currentLanguage].loadingDiscount}
          </p>
        </div>
      </div>
    );
  }

  /* Discount Not Found */
  if (!discount || discount === undefined) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className={`rounded-lg shadow p-6 max-w-md w-full text-center ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-300 bg-gray-200'}`}>
          <div className={`p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600' : 'border-gray-300 bg-gray-200'}`}>
            <ArrowLeft className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
          </div>
          <h3 className={`text-xl font-bold mb-2 ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
            {translations[currentLanguage].discountNotFound}
          </h3>
          <p className={`mb-6 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].discountNotFoundDescription}
          </p>
          <button
            onClick={() => navigate('/discounts')}
            className={`inline-flex items-center gap-2 px-6 py-2 text-white rounded-lg font-medium transition-colors ${currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-yellow-500 hover:bg-yellow-600'}`}
          >
            <ArrowLeft className="h-5 w-5" />
            {translations[currentLanguage].backToDiscounts}
          </button>
        </div>
      </div>
    );
  }

  /* Main Content */
  return (
    <div className={`min-h-screen p-4 sm:p-6 lg:p-8 ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
          <div className="relative flex items-center gap-2">
            <h1 className={`text-2xl sm:text-3xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
              {translations[currentLanguage].editDiscountTitle}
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
                  {translations[currentLanguage].guideItemsEditDiscount?.map((item, index) => (
                    <li key={index}>{item}</li>
                  )) || <li>{translations[currentLanguage].errorLoadData}</li>}
                </ol>
                <div
                  className={`absolute -top-2 right-[1.5rem] w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`}
                ></div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-800'}`}>
                {discount.name}
              </span>
              <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                {formatDate(discount.start_time, discount.timezone, currentLanguage)} -{' '}
                {formatDate(discount.end_time, discount.timezone, currentLanguage)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/discounts')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium border transition-colors ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600 hover:bg-gray-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
            >
              <ArrowLeft className="h-5 w-5" />
              {translations[currentLanguage].back}
            </button>
          </div>
        </div>

        {/* Cooldown Message */}
        {globalCooldown && (
          <div
            className={`max-w-6xl mx-auto px-4 py-4 text-center text-sm flex items-center justify-center ${currentTheme === 'dark' ? 'bg-yellow-900 text-yellow-300' : 'bg-yellow-50 text-yellow-700'}`}
          >
            <Loader2 className="animate-spin mr-2 h-4 w-4" />
            {translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)}
          </div>
        )}

        {/* Form Section */}
        <div className={`rounded-lg shadow overflow-hidden mb-6 ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className={`p-6 border-b ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
            <h2 className={`text-xl font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
              {translations[currentLanguage].productsInDiscount}
            </h2>
            <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
              {translations[currentLanguage].manageProductsDescription}
            </p>
          </div>

          <form onSubmit={handleSubmit} className={`divide-y ${currentTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'}`}>
            {formData.items.map((item, index) => {
              const selectedProduct = availableProducts.find((p) => p.id === item.product_id);
              const displayImage = selectedProduct?.image_url || '/images/fallback-placeholder.png';
              const itemError = errors[index] || '';
              const maxStock = selectedProduct?.stock ?? 0;
              const displayName = selectedProduct?.product_name || translations[currentLanguage].unknownProduct;

              return (
                <div key={index} className={`p-6 ${currentTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition-colors`}>
                  <div className="flex flex-col md:flex-row gap-6">
                    <div className="w-full md:w-40 flex-shrink-0">
                      <img
                        src={displayImage}
                        alt={displayName}
                        className={`w-full h-40 object-cover rounded-lg border ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'} cursor-pointer hover:scale-105 transition-transform duration-300`}
                        onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                        onClick={() => openImageModal(displayImage, displayName)}
                        loading="lazy"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
                          {translations[currentLanguage].item} {index + 1}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
                            {translations[currentLanguage].product}
                          </label>
                          <p className={`px-4 py-2 border rounded-lg ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'}`}>
                            {selectedProduct?.product_name || translations[currentLanguage].unknownProduct}
                          </p>
                        </div>
                        <div>
                          <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
                            {translations[currentLanguage].stock} ({translations[currentLanguage].maxStock}: {maxStock})
                          </label>
                          <input
                            type="number"
                            min="1"
                            max={maxStock}
                            value={item.stock}
                            onChange={(e) => handleItemChange(index, 'stock', e.target.value)}
                            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-colors ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'} ${itemError.includes(translations[currentLanguage].stock) ? 'border-red-500' : ''}`}
                            placeholder={translations[currentLanguage].enterStock}
                            required
                            disabled={loading || globalCooldown}
                            aria-label={`${translations[currentLanguage].stock} (${translations[currentLanguage].maxStock}: ${maxStock})`}
                            aria-invalid={itemError.includes(translations[currentLanguage].stock)}
                          />
                          {itemError.includes(translations[currentLanguage].stock) && (
                            <p className="mt-1 text-xs text-red-600">{itemError}</p>
                          )}
                        </div>
                        <div>
                          <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
                            {translations[currentLanguage].discountPercentage}
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              value={item.discount_percentage}
                              onChange={(e) => handleItemChange(index, 'discount_percentage', e.target.value)}
                              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-colors ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'} ${itemError.includes(translations[currentLanguage].discountPercentage) ? 'border-red-500' : ''}`}
                              min="0"
                              max="100"
                              step="0.01"
                              required
                              disabled={loading || globalCooldown}
                              aria-label={translations[currentLanguage].discountPercentage}
                              aria-invalid={itemError.includes(translations[currentLanguage].discountPercentage)}
                            />
                            <span className={`absolute right-3 top-2 text-sm ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>%</span>
                          </div>
                          {itemError.includes(translations[currentLanguage].discountPercentage) && (
                            <p className="mt-1 text-xs text-red-600">{itemError}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Form Actions */}
            <div className={`p-6 flex justify-end gap-4 ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
              <button
                type="button"
                onClick={() => navigate('/discounts')}
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-lg border transition-colors ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300 border-gray-600 hover:bg-gray-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}
              >
                {translations[currentLanguage].cancel}
              </button>
              <button
                type="submit"
                className={`flex items-center gap-2 px-6 py-3 text-sm font-medium text-white rounded-lg transition-colors ${currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-800' : 'bg-yellow-500 hover:bg-yellow-600 disabled:bg-yellow-300'} disabled:cursor-not-allowed`}
                disabled={loading || globalCooldown}
              >
                {loading ? (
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

export default EditDiscount;