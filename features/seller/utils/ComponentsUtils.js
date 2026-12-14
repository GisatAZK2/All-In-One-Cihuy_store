import { DateTime } from 'luxon';
import Swal from 'sweetalert2';
import { translations } from '../translations/ComponentsTranslate';

// Fungsi untuk mengatur tema
export const setTheme = (theme, setCurrentTheme) => {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(theme);
  localStorage.setItem('theme', theme);
  if (setCurrentTheme) setCurrentTheme(theme);
};

// Fungsi untuk mengatur bahasa
export const setLanguage = (language, setCurrentLanguage) => {
  localStorage.setItem('language', language);
  if (setCurrentLanguage) setCurrentLanguage(language);
};

// Fungsi untuk memformat tanggal
export const formatDate = (dateString, timezone = 'Asia/Jakarta', language = 'id') => {
  return DateTime.fromISO(dateString, { zone: timezone }).toLocaleString(
    DateTime.DATETIME_MED_WITH_SECONDS,
    { locale: language === 'id' ? 'id-ID' : 'en-US' }
  );
};

// Fungsi untuk mengecek apakah diskon telah kedaluwarsa
export const isExpired = (endTime, timezone = 'Asia/Jakarta') => {
  const now = DateTime.now().setZone(timezone);
  const end = DateTime.fromISO(endTime, { zone: timezone });
  return end < now;
};

// Fungsi untuk mendapatkan nama produk
export const getProductNames = (items, language = 'id') => {
  if (!items || !Array.isArray(items) || items.length === 0) return translations[language].varied;
  return items
    .map((item) => {
      const productName = item.product_data?.product_name || translations[language].varied;
      const variantNames = item.variants
        ?.map((variant) => variant.variant_data?.variant_name)
        .filter(Boolean)
        .join(', ');
      return variantNames ? `${productName} (${variantNames})` : productName;
    })
    .join(', ') || translations[language].varied;
};

// Fungsi untuk mendapatkan persentase diskon
export const getDiscountPercentage = (items, language = 'id') => {
  if (!items || !Array.isArray(items) || items.length === 0) return translations[language].varied;
  const percentages = items
    .map((item) =>
      item.variants?.length > 0
        ? item.variants.map((v) => v.discount_percentage).filter(Boolean)
        : [item.discount_percentage]
    )
    .flat()
    .filter(Boolean);
  if (percentages.length === 0) return translations[language].varied;
  if (percentages.length === 1) return `${percentages[0]}%`;
  const min = Math.min(...percentages);
  const max = Math.max(...percentages);
  return min === max ? `${min}%` : `${min}% - ${max}%`;
};

// Fungsi untuk memvalidasi form edit diskon
export const validateEditForm = (formData, currentLanguage) => {
  if (formData.items.length === 0) {
    return translations[currentLanguage].errorNoItems;
  }
  if (
    formData.items.some(
      (item) =>
        !item.product_id ||
        !item.discount_percentage ||
        isNaN(item.discount_percentage) ||
        item.discount_percentage < 0 ||
        item.discount_percentage > 100
    )
  ) {
    return translations[currentLanguage].errorInvalidItem;
  }
  return null;
};

// Fungsi untuk notifikasi konfirmasi
export const showConfirm = async (title, text, confirmButtonText, cancelButtonText) => {
  return Swal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    allowOutsideClick: true,
    allowEscapeKey: true,
    stopKeydownPropagation: true,
  });
};

// Fungsi untuk notifikasi sukses
export const showSuccessMessage = (title, message, callback) => {
  Swal.fire({
    icon: 'success',
    title,
    text: message,
    confirmButtonText: 'OK',
    allowOutsideClick: true,
    allowEscapeKey: true,
    stopKeydownPropagation: true,
  }).then(() => {
    if (callback) callback();
  });
};

// Fungsi untuk notifikasi error
export const showErrorMessage = (title, message) => {
  Swal.fire({
    icon: 'error',
    title,
    text: message,
    confirmButtonText: 'OK',
    allowOutsideClick: true,
    allowEscapeKey: true,
    stopKeydownPropagation: true,
  });
};