import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  updateEventGlobalProducts,
  getEventProductDetails,
  formatDate,
} from '../../utils/EventGlobalUtils';
import { showSuccess } from '../../ui/SwetAlert';
import { translations } from '../../translations/EventGlobalTranslate';

const useEditEventProduct = () => {
  const { eventId, productId, variantId } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<any>(null);
  const [stock, setStock] = useState('');
  const [eventDiscount, setEventDiscount] = useState('');
  const [originalStock, setOriginalStock] = useState(0);
  const [originalDiscount, setOriginalDiscount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    const language = localStorage.getItem('language') || 'id';
    setCurrentTheme(theme);
    setCurrentLanguage(language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);

    const hasSeenModal = localStorage.getItem('hasSeenEventProductModal');
    if (!hasSeenModal) {
      setShowInfoModal(true);
      localStorage.setItem('hasSeenEventProductModal', 'true');
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const itemData = await getEventProductDetails(eventId, productId, variantId, language);
        if (!itemData) {
          throw new Error(translations[language].errorProductNotFound);
        }
        setItem({
          ...itemData,
          product_image_url: Array.isArray(itemData.product_image_url)
            ? itemData.product_image_url[0] || '/images/fallback-placeholder.png'
            : itemData.product_image_url || '/images/fallback-placeholder.png',
        });
        const newStock = itemData.event_stock || 0;
        const newDiscount = itemData.event_discount || 0;
        setStock(newStock.toString());
        setEventDiscount(newDiscount.toString());
        setOriginalStock(newStock);
        setOriginalDiscount(newDiscount);
      } catch (err) {
        setError(err.message || translations[language].errorProductNotFound);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [eventId, productId, variantId, currentLanguage]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (field, value, maxValue) => {
    let numValue: any = value === '' ? '' : parseInt(value.replace(/^0+/, '')) || 0;
    if (numValue < 0) numValue = 0;
    if (field === 'stock' && numValue > maxValue && value !== '') numValue = maxValue;
    if (field === 'event_discount' && numValue > 100 && value !== '') numValue = 100;

    if (field === 'stock') {
      setStock(value === '' ? '' : numValue.toString());
    } else if (field === 'event_discount') {
      setEventDiscount(value === '' ? '' : numValue.toString());
    }
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const maxStock = variantId ? (item?.variant_stock || 0) : (item?.stock || 0);
    const productName = item?.product_name || translations[currentLanguage].unknownProduct;
    const variantName = variantId ? (item?.variant_name || translations[currentLanguage].unknownVariant) : '';

    const stockNum = stock === '' ? 0 : parseInt(stock);
    const discountNum = eventDiscount === '' ? 0 : parseInt(eventDiscount);

    if (stockNum === originalStock && discountNum === originalDiscount) {
      setError(
        `${translations[currentLanguage].errorUpdateEvent}: No changes detected for ${productName}${variantId ? ` (${variantName})` : ''}`
      );
      return;
    }

    if (discountNum < 0 || discountNum > 100) {
      setError(
        `${translations[currentLanguage].errorInvalidDiscount} ${productName}${variantId ? ` (${variantName})` : ''} ${translations[currentLanguage].errorInvalidDiscountRange}`
      );
      return;
    }

    if (stockNum < 0) {
      setError(
        `${translations[currentLanguage].errorInvalidStock} ${productName}${variantId ? ` (${variantName})` : ''} ${translations[currentLanguage].errorInvalidStockRange}`
      );
      return;
    }
    if (stockNum > maxStock) {
      setError(
        `${translations[currentLanguage].errorStockExceeds} ${productName}${variantId ? ` (${variantName})` : ''} (${translations[currentLanguage].maxStock}: ${maxStock})`
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: [
          {
            product_id: productId,
            variant_id: variantId || null,
            stock: stockNum,
            discount_percentage: discountNum,
          },
        ],
      };
      const response = await updateEventGlobalProducts(eventId, payload, currentLanguage);

      if (response.results && response.results[0]?.success) {
        if (
          response.results[0].new_stock === response.results[0].old_stock &&
          response.results[0].new_discount === response.results[0].old_discount
        ) {
          setError(
            `${translations[currentLanguage].errorUpdateEvent}: No changes applied for ${productName}${variantId ? ` (${variantName})` : ''}`
          );
        } else {
          showSuccess(
            translations[currentLanguage].successUpdateEvent,
            `${translations[currentLanguage].successUpdateEvent}: ${productName}${variantId ? ` (${variantName})` : ''}`,
            () => navigate(`/detail-event-global/${eventId}`)
          );
        }
      } else {
        const errorMessage = response.results?.[0]?.message || translations[currentLanguage].errorUpdateEvent;
        setError(errorMessage);
      }
    } catch (err) {
      let errorMessage = translations[currentLanguage].errorUpdateEvent;
      if (err.response?.status === 400) {
        errorMessage = err.response?.data?.message || translations[currentLanguage].errorInvalidRequest;
        if (err.response?.data?.rejected) {
          const rejectionMessage = err.response.data.rejected
            .map((item) => `${productName}${variantId ? ` (${variantName})` : ''}: ${item.reason}`)
            .join('\n');
          errorMessage += `\n${rejectionMessage}`;
        }
      } else if (err.response?.status === 500) {
        errorMessage = translations[currentLanguage].errorServer;
      }
      setError(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  const maxStock = variantId ? (item?.variant_stock || 0) : (item?.stock || 0);
  const originalPrice = variantId ? (item?.variant_price || 0) : (item?.product_price || 0);
  const finalPrice = variantId
    ? item?.final_price || 0
    : item?.final_price && item.final_price > 0
      ? item.final_price
      : item?.product_price * (1 - (item?.event_discount || 0) / 100);
  const isDiscounted = item?.event_discount > 0 && finalPrice < originalPrice;
  const eventPeriod = variantId
    ? item?.discount_details?.events?.[0]
      ? `${formatDate(item.discount_details.events[0].start_time, currentLanguage)} - ${formatDate(item.discount_details.events[0].end_time, currentLanguage)}`
      : translations[currentLanguage].noData
    : item?.discountDetails?.events?.[0]
      ? `${formatDate(item.discountDetails.events[0].start_time, currentLanguage)} - ${formatDate(item.discountDetails.events[0].end_time, currentLanguage)}`
      : translations[currentLanguage].noData;
  const displayName = variantId ? `${item?.product_name} (${item?.variant_name || translations[currentLanguage].unknownVariant})` : item?.product_name;

  return {
    eventId,
    productId,
    variantId,
    navigate,
    item,
    stock,
    eventDiscount,
    originalStock,
    originalDiscount,
    loading,
    submitting,
    currentTheme,
    currentLanguage,
    showInfoModal,
    setShowInfoModal,
    error,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleInputChange,
    handleSubmit,
    openImageModal,
    maxStock,
    originalPrice,
    finalPrice,
    isDiscounted,
    eventPeriod,
    displayName,
  };
};

export default useEditEventProduct;