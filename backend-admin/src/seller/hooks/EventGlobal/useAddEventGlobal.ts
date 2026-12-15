import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getAvailableEventGlobalProducts,
  getEventGlobalList,
  registerEventGlobal,
  parseCategories,
} from '../../utils/EventGlobalUtils';
import { showSuccess } from '../../ui/SwetAlert';
import { translations } from '../../translations/EventGlobalTranslate';

const useAddEventGlobal = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [eventId, setEventId] = useState('');
  const [eventList, setEventList] = useState<any[]>([]);
  const [showInfoModal, setShowInfoModal] = useState(true);
  const [error, setError] = useState('');
  const [categoryMessage, setCategoryMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    const language = localStorage.getItem('language') || 'id';
    setCurrentTheme(theme);
    setCurrentLanguage(language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchEventList = async () => {
      setLoading(true);
      try {
        const eventData = await getEventGlobalList(currentLanguage);
        setEventList(eventData.data || []);
      } catch (err) {
        setError(err.message || translations[currentLanguage].errorLoadEvents);
      } finally {
        setLoading(false);
      }
    };
    fetchEventList();
  }, [currentLanguage]);

  useEffect(() => {
    if (!eventId) {
      setProducts([]);
      setSelectedProducts([]);
      setError('');
      setCategoryMessage('');
      return;
    }

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const productData = await getAvailableEventGlobalProducts(eventId, currentLanguage);

        const selectedEvent = eventList.find((event) => event.id === eventId);
        let eventCategories = [];
        if (selectedEvent?.categories) {
          if (Array.isArray(selectedEvent.categories)) {
            if (selectedEvent.categories.length === 1 && typeof selectedEvent.categories[0] === 'string') {
              try {
                eventCategories = JSON.parse(selectedEvent.categories[0].replace(/'/g, '"') || '[]');
              } catch (err) {
                eventCategories = [];
              }
            } else {
              eventCategories = selectedEvent.categories;
            }
          } else if (typeof selectedEvent.categories === 'string') {
            try {
              eventCategories = JSON.parse(selectedEvent.categories.replace(/'/g, '"') || '[]');
            } catch (err) {
              eventCategories = [];
            }
          }
        }

        const categoryNames = parseCategories(eventCategories, currentLanguage);
        if (categoryNames !== translations[currentLanguage].noData) {
          setCategoryMessage(`Hanya Kategori: ${categoryNames}`);
        } else {
          setCategoryMessage('');
        }

        const normalizedProducts = (productData || [])
          .filter((product) => {
            const productCategory = product.category_id || product.category;
            const matchesCategory = eventCategories.length === 0 || eventCategories.includes(productCategory);
            return matchesCategory;
          })
          .map((product) => ({
            ...product,
            product_image_url: Array.isArray(product.product_image_url)
              ? product.product_image_url[0] || '/images/fallback-placeholder.png'
              : product.product_image_url || '/images/fallback-placeholder.png',
            product_price: parseFloat(product.product_price) || 0,
            min_price: parseFloat(product.min_price) || 0,
            max_price: parseFloat(product.max_price) || 0,
            stock: parseInt(product.event_stock) || parseInt(product.stock) || 0,
            variants: (product.variants || []).map((variant) => ({
              ...variant,
              variant_price: parseFloat(variant.variant_price) || 0,
              variant_stock: parseInt(variant.variant_stock) || parseInt(variant.stock) || 0,
              final_price: parseFloat(variant.final_price) || parseFloat(variant.variant_price) || 0,
              applied_discount: parseInt(variant.applied_discount) || 0,
            })),
          }));

        setProducts(normalizedProducts);

        if (normalizedProducts.length === 0) {
          setError(
            `${translations[currentLanguage].noProducts} ${categoryNames !== translations[currentLanguage].noData ? `(${translations[currentLanguage].selectedCategories}: ${categoryNames})` : ''}`
          );
        } else {
          setError('');
        }
      } catch (err) {
        setError(err.message || translations[currentLanguage].errorLoadProducts);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [eventId, currentLanguage, eventList]);

  const handleProductSelect = (productId, variantId = null) => {
    setSelectedProducts((prev) => {
      const exists = prev.find(
        (item) => item.product_id === productId && item.variant_id === variantId
      );
      if (exists) {
        return prev.filter(
          (item) => !(item.product_id === productId && item.variant_id === variantId)
        );
      }
      const product = products.find((p) => p.id === productId);
      const variant = variantId ? product?.variants?.find((v) => v.id === variantId) : null;
      const defaultDiscount = variant ? variant.applied_discount || 0 : 0;
      return [
        ...prev,
        {
          product_id: productId,
          variant_id: variantId,
          event_stock: 0,
          discount_percentage: defaultDiscount,
        },
      ];
    });
    setError('');
  };

  const handleInputChange = (productId, variantId, field, value, maxValue) => {
    let numValue = value === '' ? 0 : parseInt(value.replace(/^0+/, '')) || 0;
    if (numValue > maxValue) {
      numValue = maxValue;
    }
    setSelectedProducts((prev) =>
      prev.map((item) =>
        item.product_id === productId && item.variant_id === variantId
          ? {
              ...item,
              [field]:
                field === 'discount_percentage'
                  ? Math.min(Math.max(numValue, 0), 100)
                  : Math.max(numValue, 0),
            }
          : item
      )
    );
    setError('');
  };

  const formatPrice = (price) => {
    if (!isFinite(price) || price == null) {
      return translations[currentLanguage].notAvailable || 'Tidak Tersedia';
    }
    return new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: currentLanguage === 'id' ? 'IDR' : 'USD',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const validateForm = () => {
    if (!eventId) {
      setError(translations[currentLanguage].errorSelectSession);
      return false;
    }
    if (selectedProducts.length === 0) {
      setError(translations[currentLanguage].errorSelectProduct);
      return false;
    }

    for (const item of selectedProducts) {
      const product = products.find(
        (p) => p.id === item.product_id && (!item.variant_id || p.variants?.some((v) => v.id === item.variant_id))
      );
      if (!product) {
        setError(
          `${translations[currentLanguage].errorProductNotFound}: ${item.product_id}${item.variant_id ? ` (${item.variant_id})` : ''}`
        );
        return false;
      }

      const availableStock = item.variant_id
        ? product.variants?.find((v) => v.id === item.variant_id)?.variant_stock || 0
        : product.stock || 0;
      const productName = product.product_name || `Product ${product.id}`;
      const variantName = item.variant_id
        ? product.variants?.find((v) => v.id === item.variant_id)?.variant_name || `Variant ${item.variant_id}`
        : '';

      if (item.discount_percentage < 0 || item.discount_percentage > 100) {
        setError(
          `${translations[currentLanguage].errorInvalidDiscount} ${productName}${variantName ? ` (${variantName})` : ''} ${translations[currentLanguage].errorInvalidDiscountRange}`
        );
        return false;
      }

      if (item.event_stock < 0) {
        setError(
          `${translations[currentLanguage].errorInvalidStock} ${productName}${variantName ? ` (${variantName})` : ''} ${translations[currentLanguage].errorInvalidStockRange}`
        );
        return false;
      }
      if (item.event_stock > availableStock) {
        setError(
          `${translations[currentLanguage].errorStockExceeds} ${productName}${variantName ? ` (${variantName})` : ''} (${translations[currentLanguage].maxStock}: ${availableStock})`
        );
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const response = await registerEventGlobal(eventId, { products: selectedProducts }, currentLanguage);
      if (response.rejected && response.rejected.length > 0) {
        const rejectionMessages = response.rejected
          .map((item) => {
            const product = products.find((p) => p.id === item.product_id);
            const productName = product?.product_name || `Product ${item.product_id}`;
            const variantName = item.variant_id
              ? product?.variants?.find((v) => v.id === item.variant_id)?.variant_name || `Variant ${item.variant_id}`
              : '';
            return `${productName}${variantName ? ` (${variantName})` : ''}: ${item.reason}`;
          })
          .join('\n');
        setError(`${translations[currentLanguage].errorProductRejected}:\n${rejectionMessages}`);
      } else {
        showSuccess(
          translations[currentLanguage].successRegisterEvent,
          `${translations[currentLanguage].notificationEvent} ${eventId} ${translations[currentLanguage].notificationSuccess}`,
          () => navigate('/event-global')
        );
      }
    } catch (err) {
      const errorMessage = err.response?.message || err.message || translations[currentLanguage].errorRegisterEvent;
      const rejectionMessages = err.response?.rejected
        ? err.response.rejected
            .map((item) => {
              const product = products.find((p) => p.id === item.product_id);
              const productName = product?.product_name || `Product ${item.product_id}`;
              const variantName = item.variant_id
                ? product?.variants?.find((v) => v.id === item.variant_id)?.variant_name || `Variant ${item.variant_id}`
                : '';
              return `${productName}${variantName ? ` (${variantName})` : ''}: ${item.reason}`;
            })
            .join('\n')
        : '';
      setError(rejectionMessages ? `${errorMessage}\n${rejectionMessages}` : errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  return {
    navigate,
    products,
    selectedProducts,
    loading,
    submitting,
    currentTheme,
    currentLanguage,
    eventId,
    setEventId,
    eventList,
    showInfoModal,
    setShowInfoModal,
    error,
    categoryMessage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleProductSelect,
    handleInputChange,
    formatPrice,
    handleSubmit,
    openImageModal,
  };
};

export default useAddEventGlobal;