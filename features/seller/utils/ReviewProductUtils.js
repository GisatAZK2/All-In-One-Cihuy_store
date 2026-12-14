import { getAllRatings, replyToRating } from '../api/RateGet';
import { showSuccess, showError } from '../ui/SwetAlert';
import { translations } from '../translations/ReviewProductTranslate';

export const fetchReviews = async (setReviews, currentLanguage) => {
  try {
    const data = await getAllRatings();
    setReviews(
      (data.ratings || []).map((review) => ({
        ...review,
        created_at: review.created_at ? new Date(review.created_at).toISOString() : new Date().toISOString(),
        product_snapshot: {
          ...review.product_snapshot,
          product_image_url: review.product_snapshot?.product_image_url
            ? Array.isArray(review.product_snapshot.product_image_url)
              ? review.product_snapshot.product_image_url
              : [review.product_snapshot.product_image_url].filter(Boolean)
            : [],
        },
        rating_replies: review.rating_replies || [],
        review_images: review.review_images || [],
      }))
    );
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorLoadReviews
    );
  }
};

export const fetchSettings = async () => {
  try {
    return {
      theme: localStorage.getItem('theme') || 'light',
      language: localStorage.getItem('language') || 'id',
    };
  } catch (err) {
    return { theme: 'light', language: 'id' };
  }
};

export const updateSettings = (settings) => {
  try {
    localStorage.setItem('theme', settings.theme);
    localStorage.setItem('language', settings.language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(settings.theme);
  } catch (err) {
  }
};

export const handleReply = async (
  reviewId,
  replyText,
  setReviews,
  setReplyText,
  setSubmittingReply,
  currentLanguage
) => {
  if (!replyText || replyText.trim() === '') {
    showError(translations[currentLanguage].error, translations[currentLanguage].errorEmptyReply);
    return;
  }

  setSubmittingReply((prev) => ({ ...prev, [reviewId]: true }));
  try {
    const response = await replyToRating(reviewId, replyText);
    setReviews((prev) =>
      prev.map((review) =>
        review.id === reviewId
          ? {
              ...review,
              rating_replies: [
                {
                  reply_data: response.reply.reply_data,
                  created_at: response.reply.created_at || new Date().toISOString(),
                },
              ],
            }
          : review
      )
    );
    setReplyText((prev) => ({ ...prev, [reviewId]: '' }));
    showSuccess(translations[currentLanguage].successReply, response.message || translations[currentLanguage].successReplyMessage);
  } catch (err) {
    const status = err.status || 500;
    showError(
      translations[currentLanguage].error,
      status === 400
        ? translations[currentLanguage].errorReplyInvalid
        : status === 401
        ? translations[currentLanguage].errorReplyUnauthorized
        : status === 403
        ? translations[currentLanguage].errorReplyForbidden
        : translations[currentLanguage].errorReply
    );
  } finally {
    setSubmittingReply((prev) => ({ ...prev, [reviewId]: false }));
  }
};

export const formatDate = (dateString, currentLanguage) => {
  if (!dateString) {
    return translations[currentLanguage].invalidDate;
  }
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return translations[currentLanguage].invalidDate;
    }
    return new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
  } catch (err) {
    return translations[currentLanguage].invalidDate;
  }
};

export const generateProductLink = (productName, productId) => {
  if (!productName || !productId) return '#';
  const slug = productName
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return `https://cihuy.sytes.net/detail/produk/${slug}/${productId}`;
};