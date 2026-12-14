import { Star, MessageSquare, ExternalLink, Info, X } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { translations } from '../../../translations/ReviewProductTranslate';
import {
  handleReply,
  formatDate,
  generateProductLink,
} from '../../../utils/ReviewProductUtils';
import useReviews from '../../../hooks/ReviewProduct/useReview';

// Utility function for consistent button styles
const getButtonStyles = (theme, color, disabled) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200';
  const colorStyles = {
    yellow: theme === 'dark' ? 'bg-yellow-600 text-gray-900 hover:bg-yellow-700' : 'bg-yellow-500 text-white hover:bg-yellow-600',
    gray: theme === 'dark' ? 'bg-gray-600 border-gray-500 text-gray-200 hover:bg-gray-500' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100 border',
  };
  return `${baseStyles} ${colorStyles[color]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

// ReviewCard Component
const ReviewCard = ({ review, index, openImageModal, handleReply, replyText, setReplyText, submittingReply, currentLanguage, currentTheme, setReviews, setSubmittingReply }) => {
  const formatPrice = (price) => new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: currentLanguage === 'id' ? 'IDR' : 'USD',
    minimumFractionDigits: 0,
  }).format(price);

  return (
    <div
      className={`rounded-lg border p-6 shadow-md transition-all hover:shadow-xl duration-200 ${
        currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className={`text-xl font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
          {translations[currentLanguage].manageReviews} {index + 1}
        </h3>
        <div className="flex items-center gap-1">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`h-5 w-5 ${i < review.rating ? 'text-yellow-400 fill-current' : currentTheme === 'dark' ? 'text-gray-600' : 'text-gray-300'}`}
              aria-label={i < review.rating ? translations[currentLanguage].starRated : translations[currentLanguage].starUnrated}
            />
          ))}
        </div>
      </div>
      <div className="flex items-start mb-4">
        {review.product_snapshot?.product_image_url?.length > 0 && (
          <img
            src={review.product_snapshot.product_image_url[0]}
            alt={review.product_snapshot?.product_name || translations[currentLanguage].manageReviews}
            className="h-16 w-16 sm:h-20 sm:w-20 object-cover rounded-md mr-4 cursor-pointer transition-transform hover:scale-105"
            onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
            onClick={() => openImageModal(review.product_snapshot.product_image_url[0], review.product_snapshot?.product_name || translations[currentLanguage].manageReviews)}
            loading="lazy"
          />
        )}
        <div className="flex-1">
          <p className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
            {review.product_snapshot?.product_name || translations[currentLanguage].noReviews}
            {review.product_snapshot?.variant_name && ` (${review.product_snapshot.variant_name})`}
          </p>
          <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'} mt-1 line-clamp-2`}>
            {review.review_text || ''}
          </p>
          <a
            href={generateProductLink(review.product_snapshot?.product_name, review.product_snapshot?.product_id)}
            target="_blank"
            rel="noopener noreferrer"
            className={`mt-2 inline-flex items-center text-sm text-yellow-500 hover:text-yellow-600 transition-all duration-200`}
            aria-label={translations[currentLanguage].visitProduct}
          >
            <ExternalLink className="h-4 w-4 mr-1" /> {translations[currentLanguage].visitProduct}
          </a>
        </div>
      </div>
      <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-4`}>
        {formatDate(review.created_at, currentLanguage)}
      </p>
      {review.review_images?.length > 0 && (
        <div className="mb-4">
          <div className="flex space-x-2 overflow-x-auto">
            {review.review_images.map((image, index) => (
              <div key={index} className="relative">
                <img
                  src={image}
                  alt={`${translations[currentLanguage].reviewImage} ${index + 1}`}
                  className="h-20 w-20 object-cover rounded-md cursor-pointer transition-transform hover:scale-105"
                  onClick={() => openImageModal(image, `${translations[currentLanguage].reviewImage} ${index + 1}`)}
                  onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={`border-t pt-4 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
        <div className="flex items-center gap-2 w-full">
          <input
            type="text"
            value={replyText[review.id] || ''}
            onChange={(e) => setReplyText((prev) => ({ ...prev, [review.id]: e.target.value }))}
            placeholder={translations[currentLanguage].replyPlaceholder}
            className={`flex-1 px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-200 min-w-0 ${
              currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'bg-white border-gray-300 placeholder-gray-400'
            }`}
            disabled={submittingReply[review.id]}
            aria-label={translations[currentLanguage].replyPlaceholder}
          />
          <button
            onClick={() => handleReply(review.id, replyText[review.id], setReviews, setReplyText, setSubmittingReply, currentLanguage)}
            className={`${getButtonStyles(currentTheme, 'yellow', submittingReply[review.id] || !replyText[review.id]?.trim())} flex-shrink-0 w-auto min-w-[100px]`}
            disabled={submittingReply[review.id] || !replyText[review.id]?.trim()}
            aria-label={translations[currentLanguage].replyButton}
          >
            <MessageSquare className="h-4 w-4" /> {translations[currentLanguage].replyButton}
            {submittingReply[review.id] && (
              <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full ml-2"></div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const Reviews = () => {
  const {
    reviews,
    loading,
    replyText,
    setReplyText,
    submittingReply,
    setSubmittingReply,
    showInfoModal,
    setShowInfoModal,
    selectedImage,
    setSelectedImage,
    selectedProduct,
    setSelectedProduct,
    currentTheme,
    currentLanguage,
    infoModalRef,
    uniqueProducts,
    filteredReviews,
    openImageModal,
    setReviews,
  } = useReviews();

  const Header = () => (
    <div className={`shadow-md rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="relative flex items-center gap-3">
            <h1 className={`text-2xl sm:text-3xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
              {translations[currentLanguage].manageReviews}
            </h1>
            <button
              onClick={() => setShowInfoModal(!showInfoModal)}
              className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'} transition-all duration-200`}
              aria-label={translations[currentLanguage].infoAriaLabel}
            >
              <Info className="h-5 w-5" />
            </button>
            {showInfoModal && (
              <div
                ref={infoModalRef}
                className={`fixed top-4 right-4 max-w-sm rounded-lg shadow-lg border p-6 z-50 transition-all duration-200 ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                    {translations[currentLanguage].usageGuide}
                  </h3>
                  <button
                    onClick={() => setShowInfoModal(false)}
                    className={`p-1 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                    aria-label={translations[currentLanguage].close}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <ol className={`list-decimal pl-5 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} space-y-3`}>
                  {translations[currentLanguage].guideItems.map((item, index) => (
                    <li key={index} className="flex items-center">
                      {item.includes('klik') ? (
                        <>
                          {item.split('klik')[0]}klik
                          {item.includes('bintang') && <Star className="inline h-4 w-4 mx-1" />}
                          {item.includes('balas') && <MessageSquare className="inline h-4 w-4 mx-1" />}
                          {item.includes('tautan') && <ExternalLink className="inline h-4 w-4 mx-1" />}
                          {item.split('klik')[1]}
                        </>
                      ) : (
                        item
                      )}
                    </li>
                  ))}
                </ol>
                <div
                  className={`absolute -top-3 right-10 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                    currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
                  }`}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="product-select"
              className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}
            >
              {translations[currentLanguage].selectProduct}
            </label>
            <select
              id="product-select"
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className={`px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-200 ${
                currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300'
              }`}
              aria-label={translations[currentLanguage].selectProduct}
            >
              {uniqueProducts.map((product) => (
                <option key={product} value={product}>
                  {product === 'all' ? translations[currentLanguage].allProducts : product}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className={`text-sm mt-2 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {translations[currentLanguage].noReviewsDescription}
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8 transition-colors duration-300`}>
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className={`rounded-lg border p-6 shadow-md animate-pulse ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="h-6 w-3/4 bg-gray-200 rounded"></div>
                  <div className="flex items-center gap-2">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="h-5 w-5 bg-gray-200 rounded-full"></div>
                    ))}
                  </div>
                </div>
                <div className="flex items-start mb-4">
                  <div className="h-20 w-20 bg-gray-200 rounded-md mr-4"></div>
                  <div className="space-y-3 flex-1">
                    <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
                    <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                    <div className="h-4 w-1/3 bg-gray-200 rounded"></div>
                  </div>
                </div>
                <div className="h-4 w-1/4 bg-gray-200 rounded mb-4"></div>
                <div className={`flex justify-between border-t pt-4 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
                  <div className="h-10 flex-1 bg-gray-200 rounded-lg"></div>
                  <div className="h-10 w-24 bg-gray-200 rounded-lg ml-2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8 transition-colors duration-300`}>
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {filteredReviews.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((review, index) => (
              <ReviewCard
                key={review.id}
                review={review}
                index={index}
                openImageModal={openImageModal}
                handleReply={handleReply}
                replyText={replyText}
                setReplyText={setReplyText}
                submittingReply={submittingReply}
                currentLanguage={currentLanguage}
                currentTheme={currentTheme}
                setReviews={setReviews}
                setSubmittingReply={setSubmittingReply}
              />
            ))}
          </div>
        ) : (
          <div
            className={`rounded-lg border border-dashed p-8 text-center shadow-md transition-all duration-200 ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
          >
            <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
              <Star className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
            </div>
            <h3 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-3`}>
              {translations[currentLanguage].noReviews}
            </h3>
            <p className={`text-base ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'} mb-6 max-w-md mx-auto`}>
              {translations[currentLanguage].noReviewsDescription}
            </p>
          </div>
        )}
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

export default Reviews;