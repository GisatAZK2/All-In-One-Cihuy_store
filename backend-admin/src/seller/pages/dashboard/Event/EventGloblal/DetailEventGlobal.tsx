import { Link } from 'react-router-dom';
import { Loader2, Trash2, Pencil, ArrowLeft } from 'lucide-react';
import { translations } from '../../../../translations/EventGlobalTranslate';
import { getThemeClasses, formatDate, isExpired, formatPrice } from '../../../../utils/EventGlobalUtils';
import useDetailEventGlobal from '../../../../hooks/EventGlobal/useDetailEventGlobal';

const DetailEventGlobal = () => {
  const {
    eventId,
    event,
    loading,
    currentTheme,
    currentLanguage,
    currentSellerId,
    handleDeleteProduct,
    handleDeleteAllProducts,
  } = useDetailEventGlobal();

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

  /* Event Not Found */
  if (!event) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${getThemeClasses(currentTheme, 'background')}`}>
        <div className={`rounded-lg shadow p-6 max-w-md w-full text-center ${getThemeClasses(currentTheme, 'card')}`}>
          <div className={`p-3 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 ${getThemeClasses(currentTheme, 'border')}`}>
            <ArrowLeft className={`h-8 w-8 ${getThemeClasses(currentTheme, 'text-muted')}`} />
          </div>
          <h3 className={`text-xl font-bold mb-2 ${getThemeClasses(currentTheme, 'text-primary')}`}>
            {translations[currentLanguage].eventNotFound}
          </h3>
          <p className={`mb-6 ${getThemeClasses(currentTheme, 'text-secondary')}`}>
            {translations[currentLanguage].eventNotFound}
          </p>
          <Link
            to="/event-global"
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
          <h1 className={`text-3xl sm:text-4xl font-bold ${getThemeClasses(currentTheme, 'text-primary')}`}>
            {event.title || translations[currentLanguage].noData}
          </h1>
          {!isExpired(event.end_time) && event.seller_id === currentSellerId && (
            <Link
              to={`/edit-event-global/${eventId}`}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-colors ${getThemeClasses(currentTheme, 'button-primary')} hover:shadow-md`}
              title={translations[currentLanguage].editEvent}
              aria-label={translations[currentLanguage].editEvent}
            >
              <Pencil className="h-5 w-5" />
              {translations[currentLanguage].editEvent}
            </Link>
          )}
        </div>

        <div className={`rounded-lg shadow overflow-hidden ${getThemeClasses(currentTheme, 'card')}`}>
          <img
            src={event.banner_url || 'https://via.placeholder.com/1200x300?text=No+Banner+Available'}
            alt={event.title || 'Event Banner'}
            className={`w-full h-48 sm:h-64 object-cover ${getThemeClasses(currentTheme, 'border')}`}
          />
          <div className="p-6 space-y-6">
            {/* Event Period */}
            <div>
              <h3 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                {translations[currentLanguage].period}
              </h3>
              <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                {formatDate(event.start_time, currentLanguage)} - {formatDate(event.end_time, currentLanguage)}
              </p>
            </div>
            {/* Event Rules */}
            {event.rules && (
              <div>
                <h3 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                  {translations[currentLanguage].rules}
                </h3>
                <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')} whitespace-pre-wrap`}>
                  {event.rules}
                </p>
              </div>
            )}
            {/* Products Section */}
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-lg font-semibold ${getThemeClasses(currentTheme, 'text-primary')}`}>
                  {translations[currentLanguage].productsInEvent}
                </h3>
                {event.products?.length > 0 && (
                  <button
                    onClick={handleDeleteAllProducts}
                    className={`p-2 rounded-full ${getThemeClasses(currentTheme, 'button-secondary')} hover:bg-red-100 hover:text-red-500 transition-all duration-200`}
                    title={translations[currentLanguage].deleteAllProducts}
                    aria-label={translations[currentLanguage].deleteAllProducts}
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                )}
              </div>
              {event.products && event.products.length > 0 ? (
                <div className="grid gap-4">
                  {event.products.map((product) => {
                    const hasVariants = product.variants?.length > 0;
                    console.log(`Rendering product: ${product.product_name}`, { hasVariants, variants: product.variants });
                    return (
                      <div
                        key={product.id}
                        className={`p-4 rounded-lg ${getThemeClasses(currentTheme, 'border')} ${currentTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50'}`}
                      >
                        {!hasVariants ? (
                          <div className="flex justify-between items-center">
                            <div className="flex-1">
                              <span className={`font-medium ${getThemeClasses(currentTheme, 'text-primary')}`}>
                                {product.product_name}
                              </span>
                              <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                                {translations[currentLanguage].productStock}: {product.event_stock} |{' '}
                                {translations[currentLanguage].price}: {formatPrice(product.product_price)} |{' '}
                                {translations[currentLanguage].finalPrice}: {formatPrice(product.finalPrice)} |{' '}
                                {translations[currentLanguage].productDiscount}: {product.discountPercentage}%
                              </p>
                            </div>
                            {!isExpired(event.end_time) && product.seller_id === currentSellerId && (
                              <div className="flex gap-2">
                                <Link
                                  to={`/edit-event-global/${eventId}/product/${product.id}`}
                                  className={`p-2 rounded-full ${getThemeClasses(currentTheme, 'button-secondary')} hover:bg-blue-100 hover:text-blue-500 transition-all duration-200`}
                                  title={translations[currentLanguage].editEvent.replace('Event', 'Product')}
                                  aria-label={translations[currentLanguage].editEvent.replace('Event', 'Product')}
                                >
                                  <Pencil className="h-5 w-5" />
                                </Link>
                                <button
                                  onClick={() => handleDeleteProduct(product.id, null, product.product_name)}
                                  className={`p-2 rounded-full ${getThemeClasses(currentTheme, 'button-secondary')} hover:bg-red-100 hover:text-red-500 transition-all duration-200`}
                                  title={translations[currentLanguage].deleteProduct.replace('{productName}', product.product_name)}
                                  aria-label={translations[currentLanguage].deleteProduct.replace('{productName}', product.product_name)}
                                >
                                  <Trash2 className="h-5 w-5" />
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className={`font-medium ${getThemeClasses(currentTheme, 'text-primary')}`}>
                              {product.product_name}
                            </span>
                            {product.variants.map((variant) => (
                              <div
                                key={variant.id}
                                className={`flex justify-between items-center mt-2 border-t pt-2 ${getThemeClasses(currentTheme, 'border')}`}
                              >
                                <div className="flex-1">
                                  <span className={`text-sm font-medium ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                                    {translations[currentLanguage].variant}: {variant.variant_name}
                                  </span>
                                  <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                                    {translations[currentLanguage].productStock}: {variant.variant_stock} |{' '}
                                    {translations[currentLanguage].price}: {formatPrice(variant.variant_price)} |{' '}
                                    {translations[currentLanguage].finalPrice}: {formatPrice(variant.final_price)} |{' '}
                                    {translations[currentLanguage].productDiscount}: {variant.discount_percentage}%
                                  </p>
                                </div>
                                {!isExpired(event.end_time) && product.seller_id === currentSellerId && (
                                  <div className="flex gap-2">
                                    <Link
                                      to={`/edit-event-global/${eventId}/product/${product.id}/variant/${variant.id}`}
                                      className={`p-2 rounded-full ${getThemeClasses(currentTheme, 'button-secondary')} hover:bg-blue-100 hover:text-blue-500 transition-all duration-200`}
                                      title={translations[currentLanguage].editEvent.replace('Event', `Variant ${variant.variant_name}`)}
                                      aria-label={translations[currentLanguage].editEvent.replace('Event', `Variant ${variant.variant_name}`)}
                                    >
                                      <Pencil className="h-5 w-5" />
                                    </Link>
                                    <button
                                      onClick={() => handleDeleteProduct(product.id, variant.id, product.product_name, variant.variant_name)}
                                      className={`p-2 rounded-full ${getThemeClasses(currentTheme, 'button-secondary')} hover:bg-red-100 hover:text-red-500 transition-all duration-200`}
                                      title={translations[currentLanguage].deleteVariant.replace('{productName}', product.product_name).replace('{variantName}', variant.variant_name)}
                                      aria-label={translations[currentLanguage].deleteVariant.replace('{productName}', product.product_name).replace('{variantName}', variant.variant_name)}
                                    >
                                      <Trash2 className="h-5 w-5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className={`text-sm ${getThemeClasses(currentTheme, 'text-secondary')}`}>
                  {translations[currentLanguage].noProducts}
                </p>
              )}
            </div>
            {/* Back Button */}
            <div className="flex justify-end">
              <Link
                to="/event-global"
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-colors ${getThemeClasses(currentTheme, 'button-primary')}`}
                aria-label={translations[currentLanguage].back}
              >
                <ArrowLeft className="h-5 w-5" />
                {translations[currentLanguage].back}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailEventGlobal;