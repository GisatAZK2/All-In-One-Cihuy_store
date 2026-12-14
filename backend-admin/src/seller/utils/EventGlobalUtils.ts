import { DateTime } from 'luxon';
import Swal from 'sweetalert2';
import {
  getEventGlobalList as apiGetEventGlobalList,
  deleteEventGlobal as apiDeleteEventGlobal,
  deleteEventAllGlobal as apiDeleteEventAllGlobal,
  getAvailableEventGlobalProducts as apiGetAvailableEventGlobalProducts,
  updateEventGlobalProducts as apiUpdateEventGlobalProducts,
  registerEventGlobal as apiRegisterEventGlobal,
  getEventGlobalDetails as apiGetEventGlobalDetails,
} from '../api/EventsGet';
import { translations } from '../translations/EventGlobalTranslate';

export const CATEGORY_TAGS = {
  '3c722a24-39f5-4e40-a72b-e110e96e3d80': ['buah'],
  'ede016ea-7f96-4ad4-9c7a-0432f66280e9': ['sayuran'],
  '1453c189-4bcb-47ef-921c-5f4cf50bda6f': ['snack'],
  'e3a340d4-1adf-4633-ad5f-9da1325ed007': ['sembako'],
  '87aefa55-a9ba-4584-9be4-53742005e34d': ['makanan berat'],
};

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

export const formatPrice = (price, language = 'id') => {
  if (!isFinite(price) || price == null) {
    return translations[language]?.noData || 'No data';
  }
  return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: language === 'id' ? 'IDR' : 'USD',
    minimumFractionDigits: 0,
  }).format(price);
};

export const formatDate = (dateString, language) => {
  if (!dateString) return translations[language]?.noData || 'No data';
  return DateTime.fromISO(dateString, { zone: 'Asia/Jakarta' }).toLocaleString(
    DateTime.DATETIME_MED_WITH_SECONDS,
    { locale: language === 'id' ? 'id-ID' : 'en-US' }
  );
};

export const parseCategories = (categories, language) => {
  if (!categories) {
    return translations[language]?.noData || 'No data';
  }

  let categoryIds = [];
  if (Array.isArray(categories)) {
    if (categories.length === 1 && typeof categories[0] === 'string') {
      try {
        categoryIds = JSON.parse(categories[0]).filter(id => id && typeof id === 'string' && id.trim() !== '');
      } catch (err) {
        return translations[language]?.noData || 'No data';
      }
    } else {
      categoryIds = categories.filter(id => id && typeof id === 'string' && id.trim() !== '');
    }
  } else if (typeof categories === 'string') {
    try {
      categoryIds = JSON.parse(categories).filter(id => id && typeof id === 'string' && id.trim() !== '');
    } catch (err) {
      return translations[language]?.noData || 'No data';
    }
  } else {
    return translations[language]?.noData || 'No data';
  }

  if (categoryIds.length === 0) {
    return translations[language]?.noData || 'No data';
  }

  const tags = categoryIds
    .map(id => {
      const tagArray = CATEGORY_TAGS[id];
      if (!tagArray) {
        return null;
      }
      return tagArray[0];
    })
    .filter(tag => tag)
    .join(', ');

  return tags || translations[language]?.noData || 'No data';
};

export const getStatusTag = (startTime, endTime, language) => {
  if (!startTime || !endTime) return translations[language]?.unknownStatus || 'Unknown status';
  const now = DateTime.now().setZone('Asia/Jakarta');
  const start = DateTime.fromISO(startTime, { zone: 'Asia/Jakarta' });
  const end = DateTime.fromISO(endTime, { zone: 'Asia/Jakarta' });
  if (!start.isValid || !end.isValid) return translations[language]?.unknownStatus || 'Unknown status';
  if (now < start) return translations[language]?.statusUpcoming || 'Upcoming';
  if (now >= start && now <= end) return translations[language]?.statusOngoing || 'Ongoing';
  return translations[language]?.statusEnded || 'Ended';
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
  return now > end;
};

export const getEventGlobalDetails = async (eventId, language) => {
  if (!eventId) {
    throw new Error(translations[language]?.errorInvalidId || 'Invalid event ID');
  }
  try {
    const response = await apiGetEventGlobalDetails(eventId);
    if (!response.id) {
      throw new Error(translations[language]?.errorNotFound || 'Event not found');
    }
    return response;
  } catch (err) {
    throw new Error(err.message || translations[language]?.errorLoadEventDetails || 'Failed to load event details');
  }
};

export const getEventProductDetails = async (eventId, productId, variantId, language) => {
  if (!eventId || !language || !translations[language]) {
    throw new Error(translations[language]?.errorInvalidId || 'Invalid event ID or language');
  }
  try {
    const eventData = await getEventGlobalDetails(eventId, language);
    if (!eventData.products || !Array.isArray(eventData.products)) {
      throw new Error(translations[language]?.errorNotFound || 'Products not found');
    }
    if (productId && variantId) {
      const product = eventData.products.find((p) => p.id === productId);
      if (!product || !product.variants) {
        throw new Error(translations[language]?.errorProductNotFound || 'Product not found');
      }
      const variant = product.variants.find((v) => v.id === variantId);
      if (!variant) {
        throw new Error(translations[language]?.errorVariantNotFound || 'Variant not found');
      }
      return {
        ...variant,
        product_name: product.product_name || translations[language].unknownProduct,
        product_image_url: product.product_image_url,
        discountDetails: eventData.discountDetails || product.discountDetails || { events: [] },
      };
    }
    if (productId) {
      const product = eventData.products.find((p) => p.id === productId);
      if (!product) {
        throw new Error(translations[language]?.errorProductNotFound || 'Product not found');
      }
      return {
        ...product,
        discountDetails: eventData.discountDetails || product.discountDetails || { events: [] },
      };
    }
    return eventData;
  } catch (err) {
    throw new Error(err.message || translations[language]?.errorProductNotFound || 'Product or variant not found');
  }
};

export const getProductNames = async (eventId, language, _sellerId?: any) => {
  try {
    const response = await getEventProductDetails(eventId, null, null, language);
    const products = response.products || [];
    if (!products || !Array.isArray(products) || products.length === 0) {
      return null;
    }
    return products
      .map((p) => {
        if (p.variants?.length > 0) {
          return p.variants.map((v) => `${p.product_name} (${v.variant_name})`).join(', ');
        }
        return p.product_name || translations[language].unknownProduct;
      })
      .join(', ');
  } catch (err) {
    return null;
  }
};

export const getDiscountPercentage = async (eventId, language) => {
  try {
    const response = await getEventProductDetails(eventId, null, null, language);
    const products = response.products || [];
    if (!products || !Array.isArray(products) || products.length === 0) {
      return null;
    }
    const discounts = products.flatMap((p) =>
      p.variants?.length > 0
        ? p.variants.map((v) => v.discount_percentage || 0)
        : [p.discountPercentage || 0]
    );
    const uniqueDiscounts = [...new Set<any>(discounts)];
    if (uniqueDiscounts.length === 1) {
      return `${uniqueDiscounts[0]}%`;
    }
    return translations[language]?.variedDiscount || 'Varied';
  } catch (err) {
    return null;
  }
};

export const fetchEventGlobalData = async (setEvents, setLoading, setDetailLoading, showError, language) => {
  setLoading(true);
  try {
    const response = await apiGetEventGlobalList();
    if (!response.data || !Array.isArray(response.data)) {
      throw new Error(translations[language]?.errorLoadMessage || 'Failed to load events');
    }
    const events = response.data;
    setEvents(events);
    setDetailLoading({});
  } catch (err) {
    showError(translations[language]?.errorLoad || 'Error', err.message || translations[language]?.errorLoadMessage || 'Failed to load event list');
  } finally {
    setLoading(false);
  }
};

export const handleDeleteEventGlobalSimple = async (
  eventId,
  productId,
  variantId,
  setEvent,
  showSuccess,
  showError,
  language
) => {
  const isAllProducts = productId === 'all';
  const message = isAllProducts
    ? translations[language].confirmDeleteAllProductsMessage
    : translations[language].confirmDeleteProductMessage;

  try {
    const result = await Swal.fire({
      title: translations[language].confirmDeleteTitle,
      text: message,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: translations[language].confirmButton,
      cancelButtonText: translations[language].cancelButton,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    });

    if (result.isConfirmed) {
      const apiFunction = isAllProducts ? apiDeleteEventAllGlobal : apiDeleteEventGlobal;
      await apiFunction(eventId, productId);
      showSuccess(translations[language].successDelete, translations[language].successDeleteMessage);
      if (setEvent && isAllProducts) {
        setEvent((prevEvent) => ({ ...prevEvent, products: [] }));
      }
    }
  } catch (err) {
    showError(translations[language].errorDelete, err.message || translations[language].errorDeleteMessage);
  }
};

export const handleDeleteEventGlobalRobust = async (
  eventId,
  productId,
  variantId,
  setEvent,
  showSuccess,
  showError,
  language,
  productName,
  variantName
, _scope?: any) => {
  const isAllProducts = productId === 'all';
  const isVariant = !!variantId;
  const message = isAllProducts
    ? translations[language].confirmDeleteAllProductsMessage
    : isVariant
    ? translations[language].confirmDeleteVariantMessage
    : translations[language].confirmDeleteProductMessage;

  const formattedMessage = isAllProducts
    ? message
    : isVariant
    ? message.replace('{productName}', productName || translations[language].unknownProduct).replace('{variantName}', variantName || translations[language].unknownVariant)
    : message.replace('{productName}', productName || translations[language].unknownProduct);

  try {
    const result = await Swal.fire({
      title: translations[language].confirmDeleteTitle,
      text: formattedMessage,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: translations[language].confirmButton,
      cancelButtonText: translations[language].cancelButton,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
    });

    if (result.isConfirmed) {
      try {
        const response = isAllProducts
          ? await apiDeleteEventAllGlobal(eventId)
          : await apiDeleteEventGlobal(eventId, productId, variantId);
        showSuccess(translations[language].successDelete, translations[language].successDeleteMessage);
        if (setEvent) {
          setEvent((prevEvent) => ({
            ...prevEvent,
            products: isAllProducts
              ? []
              : prevEvent.products.map((product) =>
                  product.id === productId && variantId
                    ? {
                        ...product,
                        variants: product.variants.filter((v) => v.id !== variantId),
                      }
                    : product
                ).filter((product) => !productId || product.id !== productId || (product.variants && product.variants.length > 0)),
          }));
        }
      } catch (err) {
        let errorMessage = translations[language].errorDeleteMessage;
        if (err.status === 401) {
          errorMessage = translations[language].errorDeleteUnauthorized;
        } else if (err.status === 403) {
          errorMessage = translations[language].errorDeleteForbidden;
        } else if (err.status === 404) {
          errorMessage = translations[language].errorNotFound;
        }
        showError(translations[language].errorDelete, err.message || errorMessage);
      }
    }
  } catch (err) {
    showError(translations[language].errorDelete, translations[language].errorDeleteMessage);
  }
};

export const getAvailableEventGlobalProducts = async (eventId, language) => {
  if (!eventId) {
    throw new Error(translations[language]?.errorInvalidId || 'Invalid event ID');
  }
  try {
    const response = await apiGetAvailableEventGlobalProducts(eventId);
    if (!Array.isArray(response)) {
      throw new Error(translations[language]?.errorLoadProducts || 'Failed to load products');
    }
    return response;
  } catch (err) {
    throw new Error(err.message || translations[language]?.errorLoadProducts || 'Failed to load products');
  }
};

export const registerEventGlobal = async (eventId, eventData, language) => {
  if (!eventId || !eventData || !Array.isArray(eventData.products)) {
    throw new Error(translations[language]?.errorSelectProduct || 'No products selected');
  }
  try {
    const payload = {
      event_id: eventId,
      products: eventData.products.map((product) => ({
        product_id: product.product_id,
        variant_id: product.variant_id || null,
        event_stock: Number(product.event_stock),
        discount_percentage: Number(product.discount_percentage),
      })),
    };
    const response = await apiRegisterEventGlobal(eventId, payload);
    return response;
  } catch (err) {
    throw err;
  }
};

export const updateEventGlobalProducts = async (eventId, eventData, language) => {
  if (!eventId || !eventData || !Array.isArray(eventData.items)) {
    throw new Error(translations[language]?.errorNoProducts || 'No products or variants selected');
  }
  try {
    const payload = {
      items: eventData.items.map((item) => {
        if (item.variant_id && !item.product_id) {
          throw new Error(`Invalid payload: variant_id ${item.variant_id} provided without product_id`);
        }
        return {
          product_id: item.product_id,
          variant_id: item.variant_id || null,
          stock: Number(item.stock),
          event_discount: Number(item.discount_percentage),
        };
      }),
    };
    const response = await apiUpdateEventGlobalProducts(eventId, payload);
    if (!response.results || !Array.isArray(response.results)) {
      throw new Error(translations[language]?.errorUpdateEvent || 'Failed to update event: Invalid response format');
    }
    const hasFailures = response.results.some(result => !result.success);
    if (hasFailures) {
      const errorMessages = response.results
        .filter(result => !result.success)
        .map(result => `Failed to update ${result.variant_id ? `variant ${result.variant_id}` : `product ${result.product_id}`}: ${result.message}`)
        .join('; ');
      throw new Error(errorMessages || translations[language]?.errorUpdateEvent || 'Failed to update event');
    }
    return response;
  } catch (err) {
    throw new Error(err.message || translations[language]?.errorUpdateEvent || 'Failed to update event');
  }
};

export const getEventGlobalList = async (language) => {
  try {
    const response = await apiGetEventGlobalList();
    if (!response.data || !Array.isArray(response.data)) {
      throw new Error(translations[language]?.errorLoadEvents || 'Failed to load events');
    }
    return response;
  } catch (err) {
    throw new Error(err.message || translations[language]?.errorLoadEvents || 'Failed to load events');
  }
};