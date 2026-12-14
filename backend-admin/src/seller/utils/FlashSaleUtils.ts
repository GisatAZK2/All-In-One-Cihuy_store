import { DateTime } from 'luxon';
import {
  getFlashSaleList as apiGetFlashSaleList,
  getFlashSaleDetails as apiGetFlashSaleDetails,
  deleteFlashSale as apiDeleteFlashSale,
  getAvailableFlashSaleProducts as apiGetAvailableFlashSaleProducts,
  updateFlashSaleProducts as apiUpdateFlashSaleProducts,
  getAvailableProducts as apiGetAvailableProducts,
  getFlashSaleDateList as apiGetFlashSaleDateList,
  registerFlashSale as apiRegisterFlashSale,
} from '../api/EventsGet';
import { translations } from '../translations/FlashSaleTranslate';

export const getThemeClasses = (theme, type) => {
  switch (type) {
    case 'background':
      return theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50';
    case 'card':
      return theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
    case 'text-primary':
      return theme === 'dark' ? 'text-gray-100' : 'text-gray-900';
    case 'text-secondary':
      return theme === 'dark' ? 'text-gray-300' : 'text-gray-600';
    case 'text-muted':
      return theme === 'dark' ? 'text-gray-400' : 'text-gray-500';
    case 'border':
      return theme === 'dark' ? 'border-gray-700' : 'border-gray-200';
    case 'button-primary':
      return theme === 'dark'
        ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500'
        : 'bg-gradient-to-r from-yellow-500 to-yellow-600 text-white hover:from-yellow-600 hover:to-yellow-700';
    case 'button-secondary':
      return theme === 'dark'
        ? 'text-gray-200 hover:text-yellow-400 hover:bg-gray-700'
        : 'text-gray-500 hover:text-yellow-500 hover:bg-gray-100';
    case 'modal':
      return theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
    case 'modal-arrow':
      return theme === 'dark' ? 'border-b-gray-800' : 'border-b-white';
    case 'divider':
      return theme === 'dark' ? 'divide-gray-700' : 'divide-gray-200';
    default:
      return '';
  }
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

export const formatDate = (dateString, language) => {
  if (!dateString) return translations[language].noData;
  return DateTime.fromISO(dateString, { zone: 'Asia/Jakarta' }).toLocaleString(
    DateTime.DATETIME_MED_WITH_SECONDS,
    { locale: language === 'id' ? 'id-ID' : 'en-US' }
  );
};

export const getStatusTag = (startTime, endTime, language) => {
  if (!startTime || !endTime) return translations[language].unknownStatus;
  const now = DateTime.now().setZone('Asia/Jakarta');
  const start = DateTime.fromISO(startTime, { zone: 'Asia/Jakarta' });
  const end = DateTime.fromISO(endTime, { zone: 'Asia/Jakarta' });
  if (!start.isValid || !end.isValid) return translations[language].unknownStatus;
  if (now < start) return translations[language].statusUpcoming;
  if (now >= start && now <= end) return translations[language].statusOngoing;
  return translations[language].statusEnded;
};

export const getStatusColor = (startTime, endTime, theme) => {
  if (!startTime || !endTime) return theme === 'dark' ? 'bg-gray-700 text-gray-100' : 'bg-gray-200 text-gray-800';
  const now = DateTime.now().setZone('Asia/Jakarta');
  const start = DateTime.fromISO(startTime, { zone: 'Asia/Jakarta' });
  const end = DateTime.fromISO(endTime, { zone: 'Asia/Jakarta' });
  if (!start.isValid || !end.isValid) return theme === 'dark' ? 'bg-gray-700 text-gray-100' : 'bg-gray-200 text-gray-800';
  if (now < start) return theme === 'dark' ? 'bg-blue-700 text-blue-100' : 'bg-blue-100 text-blue-800';
  if (now >= start && now <= end) return theme === 'dark' ? 'bg-green-700 text-green-100' : 'bg-green-100 text-green-800';
  return theme === 'dark' ? 'bg-red-700 text-red-100' : 'bg-red-100 text-red-800';
};

export const isExpired = (endTime) => {
  if (!endTime) return true;
  const now = DateTime.now().setZone('Asia/Jakarta');
  const end = DateTime.fromISO(endTime, { zone: 'Asia/Jakarta' });
  return end < now;
};

export const getProductNames = (products, language) => {
  if (!products || !Array.isArray(products) || products.length === 0) return '-';
  return products
    .map((product) => {
      const productName = product.product?.name || translations[language].unknownProduct;
      const variantNames = product.variants
        ?.filter((variant) => variant.in_flash_sale)
        .map((variant) => variant.name || translations[language].unknownVariant)
        .filter(Boolean)
        .join(', ');
      return variantNames ? `${productName} (${variantNames})` : productName;
    })
    .join(', ') || '-';
};

export const getDiscountPercentage = (products, language) => {
  if (!products || !Array.isArray(products) || products.length === 0) return translations[language].variedDiscount;
  const percentages = products
    .map((product) =>
      product.variants?.length > 0
        ? product.variants
            .filter((variant) => variant.in_flash_sale)
            .map((v) => v.discount_percentage)
            .filter(Boolean)
        : [product.discount_percentage]
    )
    .flat()
    .filter(Boolean);
  if (percentages.length === 0) return translations[language].variedDiscount;
  if (percentages.length === 1) return `${percentages[0]}%`;
  const min = Math.min(...percentages);
  const max = Math.max(...percentages);
  return min === max ? `${min}%` : `${min}% - ${max}%`;
};

export const fetchFlashSaleData = async (
  setFlashSales,
  setLoading,
  setDetailLoading,
  showError,
  language
) => {
  setLoading(true);
  try {
    const response = await apiGetFlashSaleList();
    const flashSalesData = (response.data || []).filter(
      (flashSale) =>
        flashSale &&
        flashSale.id &&
        flashSale.name &&
        flashSale.start_time &&
        flashSale.end_time
    );
    setFlashSales(flashSalesData);

    const detailedFlashSales = await Promise.all(
      flashSalesData.map(async (flashSale) => {
        setDetailLoading((prev) => ({ ...prev, [flashSale.id]: true }));
        try {
          const details = await apiGetFlashSaleDetails(flashSale.id);
          const filteredProducts = (details?.products || []).map((product) => ({
            ...product,
            product: product.product || { id: product.id, name: translations[language].unknownProduct },
            variants: (product.variants || []).filter((variant) => variant.in_flash_sale) || [],
          }));
          return { ...flashSale, products: filteredProducts };
        } catch (err) {
          return { ...flashSale, products: [] };
        } finally {
          setDetailLoading((prev) => ({ ...prev, [flashSale.id]: false }));
        }
      })
    );
    setFlashSales(
      detailedFlashSales.filter(
        (flashSale) => flashSale.products && flashSale.products.length > 0
      )
    );
  } catch (err) {
    showError(
      translations[language].errorLoad,
      err.message || translations[language].errorLoadMessage
    );
  } finally {
    setLoading(false);
  }
};

export const handleDeleteFlashSale = async (
  flashSaleId,
  setFlashSales,
  showConfirmDelete,
  showSuccess,
  showError,
  language
) => {
  if (!flashSaleId) {
    showError(
      translations[language].errorDelete,
      translations[language].errorInvalidId
    );
    return;
  }
  const result = await showConfirmDelete(
    translations[language].confirmDeleteTitle,
    translations[language].confirmDeleteMessage,
    translations[language].confirmButton,
    translations[language].cancelButton
  );

  if (result && result.isConfirmed) {
    try {
      await apiDeleteFlashSale(flashSaleId);
      setFlashSales((prev) => prev.filter((flashSale) => flashSale.id !== flashSaleId));
      showSuccess(
        translations[language].successDelete,
        translations[language].successDeleteMessage
      );
    } catch (err) {
      showError(
        translations[language].errorDelete,
        err.message || translations[language].errorDeleteMessage
      );
    }
  }
};

export const handleDeleteVariant = async (
  flashSaleId,
  productId,
  variantId,
  setFlashSales,
  showConfirmDelete,
  showSuccess,
  showError,
  language
) => {
  if (!flashSaleId || !productId || !variantId) {
    showError(
      translations[language].errorDelete,
      translations[language].errorInvalidId
    );
    return;
  }

  const result = await showConfirmDelete(
    translations[language].confirmDeleteTitle,
    translations[language].confirmDeleteVariantMessage,
    translations[language].confirmButton,
    translations[language].cancelButton
  );

  if (result && result.isConfirmed) {
    try {
      await apiDeleteFlashSale(flashSaleId, productId, variantId);
      setFlashSales((prevFlashSales) =>
        prevFlashSales
          .map((flashSale) =>
            flashSale.id === flashSaleId
              ? {
                  ...flashSale,
                  products: flashSale.products
                    .map((product) =>
                      product.product.id === productId
                        ? {
                            ...product,
                            variants: product.variants.filter(
                              (variant) => variant.id !== variantId
                            ),
                          }
                        : product
                    )
                    .filter((product) => product.variants.length > 0 || product.discount_percentage),
                }
              : flashSale
          )
          .filter((flashSale) => flashSale.products.length > 0)
      );
      showSuccess(
        translations[language].successDelete,
        translations[language].successDeleteVariantMessage
      );
    } catch (err) {
      showError(
        translations[language].errorDelete,
        err.message.includes('Tidak ada item dengan flash_sale_id itu')
          ? translations[language].errorNotFound
          : err.message || translations[language].errorDeleteVariantMessage
      );
    }
  }
};

export const getAvailableFlashSaleProducts = async (id, currentLanguage) => {
  try {
    const response = await apiGetAvailableFlashSaleProducts(id);
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorLoadData);
  }
};

export const updateFlashSaleProducts = async (id, data, currentLanguage) => {
  try {
    const response = await apiUpdateFlashSaleProducts(id, data);
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorUpdateFlashSale);
  }
};

export const getFlashSaleDetails = async (id, currentLanguage) => {
  try {
    const response = await apiGetFlashSaleDetails(id);
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorLoadFlashSaleDetails);
  }
};

export const getFlashSaleList = async (currentLanguage) => {
  try {
    const response = await apiGetFlashSaleList();
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorLoadFlashSales);
  }
};

export const getAvailableProducts = async (currentLanguage) => {
  try {
    const response = await apiGetAvailableProducts();
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorLoadProducts);
  }
};

export const getFlashSaleDateList = async (currentLanguage) => {
  try {
    const response = await apiGetFlashSaleDateList();
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorLoadSessions);
  }
};

export const registerFlashSale = async (id, data, currentLanguage) => {
  try {
    const response = await apiRegisterFlashSale(id, data);
    return response;
  } catch (err) {
    throw new Error(translations[currentLanguage].errorRegisterFlashSale);
  }
};