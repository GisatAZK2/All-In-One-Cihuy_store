import { Link } from 'react-router-dom';
import { Info, X, Loader2, Package, Plus, Edit, MoreHorizontal, Copy, Trash2, Clock, Tag } from 'lucide-react';
import { translations } from '../../../../translations/DiscountTranslate';
import { formatDate, isExpired, getProductNames, getDiscountPercentage } from '../../../../utils/DiscountUtils';
import useEvents from '../../../../hooks/Discount/useDiscountList';

const Events = () => {
  const {
    discounts,
    loading,
    detailLoading,
    dropdownOpen,
    duplicateModalOpen,
    showInfoModal,
    setShowInfoModal,
    duplicateFormData,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    infoModalRef,
    handleDelete,
    toggleDropdown,
    openDuplicateModal,
    closeDuplicateModal,
    handleDuplicateInputChange,
    handleDuplicateSubmit,
  } = useEvents();

  /* Loading State */
  if (loading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8`}>
        <div className={`shadow-md rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="h-8 w-48 bg-gray-700 border-gray-600 rounded-lg animate-pulse"></div>
                <div className="h-4 w-64 bg-gray-700 border-gray-600 rounded animate-pulse mt-2"></div>
              </div>
              <div className="flex gap-4">
                <div className="h-10 w-40 bg-gray-700 border-gray-600 rounded-lg animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className={`rounded-xl border p-6 shadow-sm ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="h-6 w-3/4 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-16 bg-gray-700 border-gray-600 rounded-full animate-pulse"></div>
                    <div className="h-5 w-16 bg-gray-700 border-gray-600 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="h-4 w-full bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                  <div className="h-4 w-3/4 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                  <div className="h-4 w-1/2 bg-gray-700 border-gray-600 rounded animate-pulse"></div>
                </div>
                <div className="flex justify-between border-t border-gray-700 pt-4 mt-4">
                  <div className="h-8 w-8 bg-gray-700 border-gray-600 rounded-full animate-pulse"></div>
                  <div className="h-8 w-8 bg-gray-700 border-gray-600 rounded-full animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8`}>
      {/* Header */}
      <div className={`shadow-md rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className={`text-3xl font-bold tracking-tight ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                {translations[currentLanguage].manageDiscounts}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:bg-gray-700 hover:text-yellow-400' : 'text-gray-500 hover:bg-gray-100 hover:text-yellow-500'} transition-all duration-200`}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
            </div>
            <Link
              to="/add-discount"
              className={`flex items-center gap-2 px-4 py-2.5 text-white font-medium rounded-lg shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800' : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'}`}
            >
              <Plus className="h-5 w-5" />
              {translations[currentLanguage].addDiscount}
            </Link>
          </div>
          {/* Info Modal */}
          {showInfoModal && (
            <div
              className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 transition-opacity duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              ref={infoModalRef}
            >
              <div className="flex justify-between items-center mb-3">
                <h3 className={`text-sm font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  {translations[currentLanguage].usageGuide}
                </h3>
                <button
                  onClick={() => setShowInfoModal(false)}
                  className={`p-1 rounded-lg transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className={`list-decimal pl-4 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} space-y-2`}>
                {translations[currentLanguage].guideItemsManageDiscounts.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ol>
              <div
                className={`absolute -top-2 right-4 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`}
              />
            </div>
          )}
        </div>
      </div>

      {/* Cooldown Message */}
      {globalCooldown && (
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-sm flex items-center justify-center rounded-lg shadow-md ${currentTheme === 'dark' ? 'bg-yellow-900/80 text-yellow-200' : 'bg-yellow-100 text-yellow-800'}`}
        >
          <Loader2 className="animate-spin h-5 w-5 mr-3" />
          {translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)}
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {discounts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {discounts.map((discount) => (
              <div
                key={discount.id}
                className={`rounded-xl border p-6 shadow-md hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              >
                {detailLoading[discount.id] ? (
                  <div className="flex justify-center items-center h-32">
                    <Loader2 className={`h-8 w-8 animate-spin ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <h3 className={`text-xl font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} overflow-wrap break-word`}>
                        {discount.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        {isExpired(discount.end_time, discount.timezone) && (
                          <span className="px-3 py-1 text-xs font-medium rounded-full bg-red-100 text-red-800">
                            {translations[currentLanguage].expired}
                          </span>
                        )}
                        <span className="px-3 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                          {translations[currentLanguage].storeDiscount}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-3 mb-5">
                      <div className={`flex items-center text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Clock className="h-5 w-5 mr-2 text-gray-500" />
                        <span>
                          {formatDate(discount.start_time, discount.timezone, currentLanguage)} -{' '}
                          {formatDate(discount.end_time, discount.timezone, currentLanguage)}
                        </span>
                      </div>
                      <div className={`flex items-center text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <Tag className="h-5 w-5 mr-2 text-gray-500" />
                        <span>
                          {translations[currentLanguage].discount}: {getDiscountPercentage(discount.items, currentLanguage)}
                        </span>
                      </div>
                      <div className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <span className="font-medium">{translations[currentLanguage].products}:</span>{' '}
                        {getProductNames(discount.items, currentLanguage)}
                      </div>
                      <div className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                        <span className="font-medium flex items-center">
                          <Package className="h-5 w-5 mr-2 text-gray-500" />
                          {translations[currentLanguage].stock}:
                        </span>
                        <ul className="mt-1 ml-7 list-disc">
                          {discount.items.map((item, index) => (
                            <li key={index}>
                              {item.products?.product_name || translations[currentLanguage].varied}
                              {Array.isArray(item.product_variants) && item.product_variants.length > 0 ? (
                                <ul className="ml-5 list-circle">
                                  {item.product_variants.map((variant) => (
                                    <li key={variant.id}>
                                      {variant.variant_name || translations[currentLanguage].varied}: {variant.variant_stock ?? 0}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                `: ${item.store_discount_stock ?? item.products?.stock ?? 0}`
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className={`flex justify-between items-center border-t pt-4 ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                      {isExpired(discount.end_time, discount.timezone) ? (
                        <span
                          className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-500 bg-gray-700' : 'text-gray-400 bg-gray-100'} cursor-not-allowed`}
                          title={translations[currentLanguage].expired}
                        >
                          <Edit className="h-5 w-5" />
                        </span>
                      ) : (
                        <Link
                          to={`/edit-discount/${discount.id}`}
                          className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:bg-gray-700 hover:text-blue-400' : 'text-gray-500 hover:bg-blue-50 hover:text-blue-600'} transition-all duration-200`}
                          title={translations[currentLanguage].editDiscount}
                        >
                          <Edit className="h-5 w-5" />
                        </Link>
                      )}
                      <div className="relative">
                        <button
                          onClick={() => toggleDropdown(discount.id)}
                          className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'} transition-all duration-200`}
                          title={translations[currentLanguage].optionsDiscount}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                        {dropdownOpen === discount.id && (
                          <div
                            className={`absolute right-0 mt-2 w-64 rounded-xl shadow-lg border divide-y divide-gray-700 z-10 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                          >
                            <div className="py-1">
                              <button
                                onClick={() => openDuplicateModal(discount.id, discount.name)}
                                className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-gray-700 hover:text-blue-400' : 'text-gray-700 hover:bg-gray-50 hover:text-blue-600'} transition-all duration-200`}
                              >
                                <Copy className="h-4 w-4 mr-2" />
                                {translations[currentLanguage].duplicateDiscount}
                              </button>
                              <button
                                onClick={() => handleDelete(discount.id)}
                                className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-gray-700 hover:text-red-400' : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'} transition-all duration-200`}
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                {translations[currentLanguage].deleteEntireDiscount}
                              </button>
                            </div>
                            <div className="py-1">
                              {discount.items.map((item) =>
                                Array.isArray(item.product_variants) && item.product_variants.length > 0 ? (
                                  item.product_variants.map((variant) => (
                                    <button
                                      key={`${item.product_id}-${variant.id}`}
                                      onClick={() => handleDelete(discount.id, item.product_id, variant.id)}
                                      className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-gray-700 hover:text-red-400' : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'} transition-all duration-200`}
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      {translations[currentLanguage].delete} {item.products?.product_name} (
                                      {variant.variant_name})
                                    </button>
                                  ))
                                ) : (
                                  <button
                                    key={item.product_id}
                                    onClick={() => handleDelete(discount.id, item.product_id)}
                                    className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-gray-700 hover:text-red-400' : 'text-gray-700 hover:bg-gray-50 hover:text-red-600'} transition-all duration-200`}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    {translations[currentLanguage].delete} {item.products?.product_name}
                                  </button>
                                )
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* No Discounts */
          <div
            className={`rounded-xl border border-dashed p-8 text-center shadow-md hover:shadow-lg transform hover:-translate-y-1 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'}`}
          >
            <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 animate-bounce ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
              <Clock className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
            </div>
            <h3 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-3`}>
              {translations[currentLanguage].noDiscounts}
            </h3>
            <p className={`text-base ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-6 max-w-md mx-auto`}>
              {translations[currentLanguage].noDiscountsDescription}
            </p>
            <Link
              to="/add-discount"
              className={`inline-flex items-center gap-2 px-6 py-3 text-white font-medium rounded-lg shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800' : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'}`}
            >
              <Plus className="h-5 w-5" />
              {translations[currentLanguage].addDiscount}
            </Link>
            <div className="mt-8 flex justify-center">
              <div className="grid grid-cols-3 gap-6 opacity-50">
                <div className="flex flex-col items-center">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center mb-2 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}
                  >
                    <Tag className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'}`} />
                  </div>
                  <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {translations[currentLanguage].flashSale}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center mb-2 ${currentTheme === 'dark' ? 'bg-blue-900' : 'bg-blue-100'}`}
                  >
                    <Tag className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`} />
                  </div>
                  <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {translations[currentLanguage].productDiscount}
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <div
                    className={`h-12 w-12 rounded-full flex items-center justify-center mb-2 ${currentTheme === 'dark' ? 'bg-green-900' : 'bg-green-100'}`}
                  >
                    <Package className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-green-400' : 'text-green-600'}`} />
                  </div>
                  <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {translations[currentLanguage].bundling}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Duplicate Modal */ }
      {duplicateModalOpen && (
        <div className="fixed inset-0 backdrop-blur backdrop-blur-sm flex items-center justify-center z-50 p-4 sm:p-6">
          <div
            className={`rounded-xl p-6 sm:p-8 w-full max-w-lg shadow-2xl transform transition-all duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}
          >
            <h2 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-6`}>
              {translations[currentLanguage].duplicateDiscount}
            </h2>
            <div className="space-y-5">
              <div>
                <label
                  htmlFor="newName"
                  className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}
                >
                  {translations[currentLanguage].discountName}
                </label>
                <input
                  type="text"
                  id="newName"
                  name="newName"
                  value={duplicateFormData.newName}
                  onChange={handleDuplicateInputChange}
                  placeholder={translations[currentLanguage].discountName}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'}`}
                />
              </div>
              <div>
                <label
                  htmlFor="newStartTime"
                  className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}
                >
                  {translations[currentLanguage].startDate}
                </label>
                <input
                  type="datetime-local"
                  id="newStartTime"
                  name="newStartTime"
                  value={duplicateFormData.newStartTime}
                  onChange={handleDuplicateInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'}`}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="newEndTime"
                  className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}
                >
                  {translations[currentLanguage].endDate}
                </label>
                <input
                  type="datetime-local"
                  id="newEndTime"
                  name="newEndTime"
                  value={duplicateFormData.newEndTime}
                  onChange={handleDuplicateInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'}`}
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="timezone"
                  className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}
                >
                  {translations[currentLanguage].timezone}
                </label>
                <select
                  id="timezone"
                  name="timezone"
                  value={duplicateFormData.timezone}
                  onChange={handleDuplicateInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300 text-gray-900'}`}
                >
                  <option value="Asia/Jakarta">Asia/Jakarta</option>
                  <option value="Asia/Makassar">Asia/Makassar</option>
                  <option value="Asia/Jayapura">Asia/Jayapura</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-4 mt-8">
              <button
                onClick={closeDuplicateModal}
                className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300 hover:bg-gray-600 hover:text-gray-200' : 'bg-gray-200 text-gray-900 hover:bg-gray-300 hover:text-gray-800'}`}
              >
                {translations[currentLanguage].cancel}
              </button>
              <button
                onClick={() => handleDuplicateSubmit(duplicateModalOpen)}
                className={`px-5 py-2.5 text-white font-medium rounded-lg shadow-sm hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800' : 'bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700'}`}
              >
                {translations[currentLanguage].duplicate}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Events;