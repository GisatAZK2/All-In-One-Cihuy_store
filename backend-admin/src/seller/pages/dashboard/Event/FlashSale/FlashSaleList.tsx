import { Link } from 'react-router-dom';
import { Plus, Info, X, Loader2, Trash2, Edit, MoreHorizontal } from 'lucide-react';
import { showConfirmDelete, showSuccess, showError } from '../../../../ui/SwetAlert';
import {
  handleDeleteFlashSale,
  handleDeleteVariant,
  formatDate,
  getStatusTag,
  getStatusColor,
  isExpired,
  getDiscountPercentage,
} from '../../../../utils/FlashSaleUtils';
import { translations } from '../../../../translations/FlashSaleTranslate';
import useFlashSale from '../../../../hooks/FlashSale/useFlashSaleList';

const FlashSaleDropdown = ({ flashSale, currentTheme, currentLanguage, toggleDropdown, setFlashSales }) => (
  <div
    className={`absolute right-0 mt-2 w-64 rounded-lg shadow-lg border divide-y z-10 ${
      currentTheme === 'dark' ? 'bg-gray-800 border-gray-700 divide-gray-600' : 'bg-white border-gray-200 divide-gray-200'
    }`}
  >
    <div className="py-1">
      <button
        onClick={() =>
          handleDeleteFlashSale(
            flashSale.id,
            setFlashSales,
            showConfirmDelete,
            showSuccess,
            showError,
            currentLanguage
          )
        }
        className={`flex items-center w-full px-4 py-2 text-sm ${
          currentTheme === 'dark' ? 'text-gray-300 hover:bg-red-100 hover:text-red-600' : 'text-gray-700 hover:bg-red-100 hover:text-red-600'
        } transition-all duration-200`}
        aria-label={translations[currentLanguage].deleteFlashSale}
      >
        <Trash2 className="h-4 w-4 mr-2" />
        {translations[currentLanguage].deleteFlashSale}
      </button>
    </div>
    {flashSale.products?.some((product) => product.variants?.some((v) => v.in_flash_sale)) && (
      <div className="py-1">
        {flashSale.products?.map((product) =>
          product.variants
            ?.filter((variant) => variant.in_flash_sale)
            .map((variant) => (
              <button
                key={`${product.product.id}-${variant.id}`}
                onClick={() =>
                  handleDeleteVariant(
                    flashSale.id,
                    product.product.id,
                    variant.id,
                    setFlashSales,
                    showConfirmDelete,
                    showSuccess,
                    showError,
                    currentLanguage
                  )
                }
                className={`flex items-center w-full px-4 py-2 text-sm ${
                  currentTheme === 'dark' ? 'text-gray-300 hover:bg-red-100 hover:text-red-600' : 'text-gray-700 hover:bg-red-100 hover:text-red-600'
                } transition-all duration-200`}
                aria-label={translations[currentLanguage].deleteVariant
                  .replace('{productName}', product.product?.name || translations[currentLanguage].unknownProduct)
                  .replace('{variantName}', variant.name || translations[currentLanguage].unknownVariant)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                {translations[currentLanguage].deleteVariant
                  .replace('{productName}', product.product?.name || translations[currentLanguage].unknownProduct)
                  .replace('{variantName}', variant.name || translations[currentLanguage].unknownVariant)}
              </button>
            ))
        )}
      </div>
    )}
  </div>
);

const FlashSale = () => {
  const {
    flashSales,
    setFlashSales,
    loading,
    detailLoading,
    dropdownOpen,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    error,
    infoModalRef,
    toggleDropdown,
  } = useFlashSale();

  /* Error State */
  if (error) {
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
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className={`inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
              currentTheme === 'dark'
                ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                : 'bg-gray-500 text-white hover:bg-gray-600'
            }`}
          >
            {translations[currentLanguage].retry}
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
      } p-4 sm:p-6 lg:p-8 transition-colors duration-300`}
    >
      <div
        className={`shadow-md rounded-lg ${
          currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="relative flex items-center gap-3">
              <h1
                className={`text-2xl sm:text-3xl font-bold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                }`}
              >
                {translations[currentLanguage].title}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`p-2 rounded-full ${
                  currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'
                } transition-all duration-200`}
                aria-label={translations[currentLanguage].infoModalTitle}
              >
                <Info className="h-5 w-5" />
              </button>
              {/* Info Modal */}
              {showInfoModal && (
                <div
                  className={`fixed top-4 right-4 max-w-sm rounded-lg shadow-lg border p-6 z-50 ${
                    currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                  } transition-all duration-200`}
                  ref={infoModalRef}
                >
                  <div className="flex justify-between items-center mb-4">
                    <h3
                      className={`text-lg font-semibold ${
                        currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                      }`}
                    >
                      {translations[currentLanguage].infoModalTitle}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 rounded-full ${
                        currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <ol
                    className={`list-decimal pl-5 text-sm ${
                      currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                    } space-y-3`}
                  >
                    {translations[currentLanguage].infoModalContent.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                  <div
                    className={`absolute -top-3 right-10 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                      currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
                    }`}
                  ></div>
                </div>
              )}
            </div>
            <Link
              to="/add-event-flash-sale"
              className={`flex items-center gap-2 px-4 py-2.5 text-white font-medium rounded-lg transition-colors ${
                currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-yellow-500 hover:bg-yellow-600'
              }`}
            >
              <Plus className="h-5 w-5" />
              {translations[currentLanguage].addFlashSale}
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className={`rounded-lg border p-6 shadow-sm ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="h-6 w-3/4 bg-gray-300 rounded animate-pulse"></div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-16 bg-gray-300 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="h-4 w-full bg-gray-300 rounded animate-pulse"></div>
                  <div className="h-4 w-3/4 bg-gray-300 rounded animate-pulse"></div>
                </div>
                <div className="flex justify-between border-t pt-4 mt-4">
                  <div className="h-8 w-8 bg-gray-300 rounded-full animate-pulse"></div>
                  <div className="h-8 w-8 bg-gray-300 rounded-full animate-pulse"></div>
                </div>
              </div>
            ))}
          </div>
        ) : flashSales.length > 0 ? (
          /* Flash Sale List */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {flashSales.map((flashSale) => (
              <div
                key={flashSale.id}
                className={`rounded-lg border p-6 shadow-md hover:shadow-xl transition-all duration-200 ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                {detailLoading[flashSale.id] ? (
                  <div className="flex justify-center items-center h-32">
                    <Loader2
                      className={`h-8 w-8 animate-spin ${
                        currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'
                      }`}
                    />
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <h3
                        className={`text-xl font-semibold ${
                          currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                        } break-words`}
                      >
                        {flashSale.name || translations[currentLanguage].noData}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                            flashSale.start_time,
                            flashSale.end_time,
                            currentTheme
                          )}`}
                        >
                          {getStatusTag(flashSale.start_time, flashSale.end_time, currentLanguage)}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-3 mb-5">
                      <div
                        className={`flex items-center text-sm ${
                          currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                        }`}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`h-5 w-5 mr-2 ${
                            currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span>
                          {formatDate(flashSale.start_time, currentLanguage)} -{' '}
                          {formatDate(flashSale.end_time, currentLanguage)}
                        </span>
                      </div>
                      <div
                        className={`flex items-center text-sm ${
                          currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'
                        }`}
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className={`h-5 w-5 mr-2 ${
                            currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z"
                          />
                        </svg>
                        <span>
                          {translations[currentLanguage].discount}:{' '}
                          {getDiscountPercentage(flashSale.products, currentLanguage)}
                        </span>
                      </div>
                    </div>
                    <div
                      className={`flex justify-between items-center border-t pt-4 ${
                        currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                      }`}
                    >
                      {isExpired(flashSale.end_time) ? (
                        <span
                          className={`p-2 rounded-full ${
                            currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                          } cursor-not-allowed`}
                          title={translations[currentLanguage].statusEnded}
                          aria-disabled="true"
                        >
                          <Edit className="h-5 w-5" />
                        </span>
                      ) : (
                        <Link
                          to={`/edit-flash-sale/${flashSale.id}`}
                          className={`p-2 rounded-full ${
                            currentTheme === 'dark'
                              ? 'text-gray-400 hover:text-yellow-400'
                              : 'text-gray-500 hover:text-yellow-500'
                          } transition-all duration-200`}
                          title={translations[currentLanguage].editFlashSale}
                          aria-label={translations[currentLanguage].editFlashSale}
                        >
                          <Edit className="h-5 w-5" />
                        </Link>
                      )}
                      <div className="relative">
                        <button
                          onClick={() => toggleDropdown(flashSale.id)}
                          className={`p-2 rounded-full ${
                            currentTheme === 'dark'
                              ? 'text-gray-400 hover:text-yellow-400'
                              : 'text-gray-500 hover:text-yellow-500'
                          } transition-all duration-200`}
                          title={translations[currentLanguage].options}
                          aria-label={translations[currentLanguage].options}
                          aria-expanded={dropdownOpen === flashSale.id}
                        >
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                        {dropdownOpen === flashSale.id && (
                          <FlashSaleDropdown
                            flashSale={flashSale}
                            currentTheme={currentTheme}
                            currentLanguage={currentLanguage}
                            toggleDropdown={toggleDropdown}
                            setFlashSales={setFlashSales}
                          />
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div
            className={`rounded-lg border border-dashed p-8 text-center shadow-md transition-all duration-200 ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            <div
              className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 ${
                currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-8 w-8 ${
                  currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3
              className={`text-2xl font-bold ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
              } mb-3`}
            >
              {translations[currentLanguage].noFlashSales}
            </h3>
            <p
              className={`text-base ${
                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              } mb-6 max-w-md mx-auto`}
            >
              {translations[currentLanguage].noFlashSalesDescription}
            </p>
            <Link
              to="/add-event-flash-sale"
              className={`inline-flex items-center gap-2 px-6 py-3 text-white font-medium rounded-lg transition-colors ${
                currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-yellow-500 hover:bg-yellow-600'
              }`}
            >
              <Plus className="h-5 w-5" />
              {translations[currentLanguage].addFlashSale}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlashSale;