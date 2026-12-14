import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  getEventGlobalDetails,
  handleDeleteEventGlobalRobust,
  isExpired,
} from '../../utils/EventGlobalUtils';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/EventGlobalTranslate';

const useDetailEventGlobal = () => {
  const { eventId } = useParams();
  const [event, setEvent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const currentSellerId = localStorage.getItem('seller_id');

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    const language = localStorage.getItem('language') || 'id';
    setCurrentTheme(theme);
    setCurrentLanguage(language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);

    const fetchEventDetails = async () => {
      try {
        const response = await getEventGlobalDetails(eventId, currentLanguage);
        const normalizedEvent = {
          ...response,
          products: (response.products || [])
            .filter((product) => product.seller_id === currentSellerId)
            .map((product) => ({
              ...product,
              product_name: product.product_name || translations[language].unknownProduct,
              event_stock: parseInt(product.event_stock) || 0,
              product_price: parseFloat(product.product_price) || 0,
              finalPrice: parseFloat(product.finalPrice) || parseFloat(product.product_price) || 0,
              discountPercentage: parseInt(product.discountPercentage) || 0,
              variants: (product.variants || []).map((variant) => ({
                ...variant,
                variant_name: variant.variant_name || translations[language].unknownVariant,
                variant_stock: parseInt(variant.event_stock) || 0,
                variant_price: parseFloat(variant.variant_price) || 0,
                final_price: parseFloat(variant.final_price) || parseFloat(variant.variant_price) || 0,
                discount_percentage: parseInt(variant.event_discount) || 0,
              })),
            })),
        };
        setEvent(normalizedEvent);
      } catch (err) {
        showError(
          translations[currentLanguage].errorLoad,
          err.message || translations[currentLanguage].errorLoadEventDetails
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId, currentLanguage]);

  const handleDeleteProduct = (productId: any, variantId: any = null, productName?: any, variantName: any = null) => {
    handleDeleteEventGlobalRobust(
      eventId,
      productId,
      variantId,
      setEvent,
      showSuccess,
      showError,
      currentLanguage,
      productName,
      variantName,
      'product'
    );
  };

  const handleDeleteAllProducts = () => {
    handleDeleteEventGlobalRobust(
      eventId,
      'all',
      null,
      setEvent,
      showSuccess,
      showError,
      currentLanguage,
      null,
      null,
      'product'
    );
  };

  return {
    eventId,
    event,
    loading,
    currentTheme,
    currentLanguage,
    currentSellerId,
    handleDeleteProduct,
    handleDeleteAllProducts,
  };
};

export default useDetailEventGlobal;