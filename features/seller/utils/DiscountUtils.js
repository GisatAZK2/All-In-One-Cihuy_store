import { DateTime } from 'luxon';
import { showSuccess, showError, showConfirm } from '../ui/SwetAlert';
import { translations } from '../translations/DiscountTranslate';

export const FALLBACK_IMAGE = 'https://placehold.co/400x400?text=No+Image';

export const setTheme = (theme, setCurrentTheme) => {
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(theme);
  localStorage.setItem('theme', theme);
  if (setCurrentTheme) setCurrentTheme(theme);
};

export const setLanguage = (language, setCurrentLanguage) => {
  localStorage.setItem('language', language);
  if (setCurrentLanguage) setCurrentLanguage(language);
};

export const fetchSettings = () => {
  return {
    theme: localStorage.getItem('theme') || 'light',
    language: localStorage.getItem('language') || 'id',
  };
};

export const updateSettings = (settings) => {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(settings.theme);
};

export const getProductImages = (product) => {
  const images = [];
  if (typeof product.product_image_url === 'string') {
    if (product.product_image_url.startsWith('http')) {
      images.push(product.product_image_url);
    } else {
      try {
        const parsedImages = JSON.parse(product.product_image_url);
        if (Array.isArray(parsedImages)) {
          images.push(...parsedImages.filter(url => url?.startsWith?.('http')));
        } else if (parsedImages?.startsWith?.('http')) {
          images.push(parsedImages);
        }
      } catch (e) {
      }
    }
  }
  if (product?.product_variants?.length > 0) {
    product.product_variants.forEach(variant => {
      if (variant?.variant_image_url?.startsWith?.('http')) {
        images.push(variant.variant_image_url);
      }
    });
  }
  return images.length > 0 ? images : [FALLBACK_IMAGE];
};

export const validateForm = (formData, selectedProducts, products, currentLanguage) => {
  if (!formData.name.trim()) {
    return translations[currentLanguage].errorNameRequired;
  }
  if (!formData.start_time || !formData.end_time) {
    return translations[currentLanguage].errorTimeRequired;
  }
  const start = DateTime.fromISO(formData.start_time, { zone: formData.timezone });
  const end = DateTime.fromISO(formData.end_time, { zone: formData.timezone });
  if (end <= start) {
    return translations[currentLanguage].errorEndTime;
  }
  if (selectedProducts.length === 0) {
    return translations[currentLanguage].errorNoProducts;
  }

  for (const item of selectedProducts) {
    const product = products.find((p) => p.product_id === item.product_id);
    if (!product) {
      return translations[currentLanguage].errorProductNotFound;
    }
    const variant = item.variant_id
      ? product.variants?.find((v) => v.variant_id === item.variant_id)
      : null;
    const itemName = variant
      ? variant.variant_data?.variant_name || translations[currentLanguage].unknownVariant
      : product.product_data?.product_name || translations[currentLanguage].unknownProduct;

    const stock = parseInt(item.stock);
    const discount = parseFloat(item.discount_percentage);

    if (isNaN(stock)) {
      return translations[currentLanguage].errorInvalidStock.replace('{itemName}', itemName);
    }
    const availableStock = variant ? variant.variant_data?.variant_stock : product.product_data?.stock;
    if (availableStock !== null && availableStock !== undefined && !isNaN(availableStock)) {
      if (stock > availableStock) {
        return translations[currentLanguage].errorStockExceeds
          .replace('{itemName}', itemName)
          .replace('{availableStock}', availableStock);
      }
      if (stock <= 0) {
        return translations[currentLanguage].errorStockNegative.replace('{itemName}', itemName);
      }
    }
    if (isNaN(discount)) {
      return translations[currentLanguage].errorInvalidDiscount.replace('{itemName}', itemName);
    }
    if (discount <= 0 || discount > 100) {
      return translations[currentLanguage].errorDiscountRange.replace('{itemName}', itemName);
    }
  }
  return null;
};

export const validateDuplicateForm = (formData, currentLanguage) => {
  if (!formData.newName.trim()) {
    return `${translations[currentLanguage].errorTitle}: Nama diskon wajib diisi`;
  }
  if (!formData.newStartTime || !formData.newEndTime) {
    return translations[currentLanguage].errorDateRequired;
  }
  const start = DateTime.fromISO(formData.newStartTime, { zone: formData.timezone });
  const end = DateTime.fromISO(formData.newEndTime, { zone: formData.timezone });
  if (end <= start) {
    return translations[currentLanguage].errorEndTime;
  }
  return null;
};

export const validateEditForm = (formData, currentLanguage, availableProducts) => {
  if (formData.items.length === 0) {
    return translations[currentLanguage].errorNoItems;
  }
  for (const item of formData.items) {
    if (!item.product_id) {
      return translations[currentLanguage].errorProductRequired.replace('{itemName}', translations[currentLanguage].unknownProduct);
    }
    const product = availableProducts.find((p) => p.id === item.product_id);
    if (!product) {
      return translations[currentLanguage].errorProductNotFound;
    }
    const variant = item.variant_id
      ? product.variants?.find((v) => v.id === item.variant_id)
      : null;
    const itemName = variant
      ? variant.variant_name || translations[currentLanguage].unknownVariant
      : product.product_name || translations[currentLanguage].unknownProduct;
    const availableStock = variant ? variant.variant_stock : product.stock;

    const stock = parseInt(item.stock);
    const discount = parseFloat(item.discount_percentage);

    if (isNaN(stock)) {
      return translations[currentLanguage].errorStockInvalid.replace('{itemName}', itemName);
    }
    if (availableStock !== null && availableStock !== undefined && !isNaN(availableStock)) {
      if (stock > availableStock) {
        return translations[currentLanguage].errorStockExceeds
          .replace('{itemName}', itemName)
          .replace('{availableStock}', availableStock);
      }
      if (stock <= 0) {
        return translations[currentLanguage].errorStockNegative.replace('{itemName}', itemName);
      }
    }
    if (isNaN(discount) || discount < 0 || discount > 100) {
      return translations[currentLanguage].errorInvalidItem;
    }
  }
  return null;
};

export const formatDate = (dateString, timezone = 'Asia/Jakarta', language = 'id') => {
  return DateTime.fromISO(dateString, { zone: timezone }).toLocaleString(
    DateTime.DATETIME_MED_WITH_SECONDS,
    { locale: language === 'id' ? 'id-ID' : 'en-US' }
  );
};

export const isExpired = (endTime, timezone = 'Asia/Jakarta') => {
  const now = DateTime.now().setZone(timezone);
  const end = DateTime.fromISO(endTime, { zone: timezone });
  return end < now;
};

export const getProductNames = (items, language = 'id') => {
  if (!items || !Array.isArray(items) || items.length === 0) return translations[language].varied;
  return items
    .map((item) => {
      const productName = item.products?.product_name || translations[language].varied;
      if (!Array.isArray(item.product_variants) || item.product_variants.length === 0) {
        return productName;
      }
      const variantNames = item.product_variants
        .map((variant) => variant.variant_name)
        .filter(Boolean)
        .join(', ');
      return variantNames ? `${productName} (${variantNames})` : productName;
    })
    .join(', ') || translations[language].varied;
};

export const getDiscountPercentage = (items, language = 'id') => {
  if (!items || !Array.isArray(items) || items.length === 0) return translations[language].varied;
  const percentages = items
    .map((item) => item.discount_percentage)
    .filter(Boolean);
  if (percentages.length === 0) return translations[language].varied;
  if (percentages.length === 1) return `${percentages[0]}%`;
  const min = Math.min(...percentages);
  const max = Math.max(...percentages);
  return min === max ? `${min}%` : `${min}% - ${max}%`;
};

export const showConfirmNotification = async (title, text, confirmButtonText, cancelButtonText) => {
  return showConfirm(title, text, confirmButtonText, cancelButtonText);
};

export const showSuccessMessage = (title, message, callback) => {
  showSuccess(title, message, callback);
};

export const showErrorMessage = (title, message) => {
  showError(title, message);
};