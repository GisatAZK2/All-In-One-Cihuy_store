import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getAvailableFlashSaleProducts,
  getFlashSaleDateList,
  getFlashSaleList,
  registerFlashSale,
  getFlashSaleDetails,
  fetchSettings,
} from '../../utils/FlashSaleUtils';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { useNotifications } from '../../ui/notification';
import { translations } from '../../translations/FlashSaleTranslate';

const useAddFlashSale = () => {
  const [formData, setFormData] = useState({
    flash_sale_id: '',
    items: [],
  });
  const [products, setProducts] = useState<any[]>([]);
  const [flashSaleSessions, setFlashSaleSessions] = useState<any[]>([]);
  const [flashSaleList, setFlashSaleList] = useState<any[]>([]);
  const [flashSaleDetails, setFlashSaleDetails] = useState<any[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(true);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const navigate = useNavigate();
  const { addNotification } = useNotifications();
  const infoModalRef = useRef<any>(null);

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
    const fetchData = async () => {
      setSessionsLoading(true);
      let settingsData = { language: 'id', theme: 'light' };
      try {
        settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme);
        setCurrentLanguage(settingsData.language);
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(settingsData.theme);

        const [sessionResponse, flashSaleResponse] = await Promise.all([
          getFlashSaleDateList(settingsData.language),
          getFlashSaleList(settingsData.language),
        ]);

        const sessions = Object.entries(sessionResponse.items || {}).flatMap(([date, sessions]) =>
          Object.entries(sessions).flatMap(([sessionType, sessionList]) =>
            sessionList.map((session) => ({
              ...session,
              date,
              sessionType,
            }))
          )
        );
        setFlashSaleSessions(sessions);

        setFlashSaleList(flashSaleResponse.data || []);

        const detailsPromises = sessions.map((session) =>
          getFlashSaleDetails(session.id, settingsData.language).catch((err) => {
            return null;
          })
        );
        const details = await Promise.all(detailsPromises);
        const validDetails = details.filter((detail) => {
          if (!detail || typeof detail !== 'object' || !detail.status) {
            return false;
          }
          return true;
        });
        setFlashSaleDetails(validDetails);
      } catch (err) {
        showError(translations[settingsData.language].error, err.message || translations[settingsData.language].errorLoadProducts);
        setFlashSaleDetails([]);
      } finally {
        setSessionsLoading(false);
      }
    };
    fetchData();
  }, [currentLanguage]);

  useEffect(() => {
    if (!formData.flash_sale_id) {
      setProducts([]);
      setProductsLoading(false);
      return;
    }

    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const productResponse = await getAvailableFlashSaleProducts(formData.flash_sale_id, currentLanguage);
        setProducts(productResponse.items || []);
      } catch (err) {
        showError(translations[currentLanguage].error, err.message || translations[currentLanguage].errorLoadProducts);
        setProducts([]);
      } finally {
        setProductsLoading(false);
      }
    };
    fetchProducts();
  }, [formData.flash_sale_id, currentLanguage]);

  const isProductInFlashSale = (productId, variantId = null) => {
    const product = products.find((p) => p.product_id === productId);
    if (!product) {
      return false;
    }
    if (variantId) {
      const variant = product.variants?.find((v) => v.variant_id === variantId);
      return variant?.in_flash_sale || false;
    }
    return product.in_flash_sale || false;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProductToggle = (productId, variantId = null) => {
    const product = products.find((p) => p.product_id === productId);
    if (!product) {
      setError(translations[currentLanguage].errorProductNotFound);
      return;
    }
    const variant = variantId ? product.variants?.find((v) => v.variant_id === variantId) : null;
    const itemName = variant ? variant.variant_data.variant_name : product.product_data.product_name;

    if (isProductInFlashSale(productId, variantId)) {
      showError(
        translations[currentLanguage].error,
        `${itemName} ${translations[currentLanguage].errorProductInFlashSale}`
      );
      return;
    }

    setSelectedProducts((prev) => {
      const existing = prev.find(
        (item) => item.product_id === productId && item.variant_id === variantId
      );
      return existing
        ? prev.filter(
            (item) => !(item.product_id === productId && item.variant_id === variantId)
          )
        : [
            ...prev,
            {
              product_id: productId,
              variant_id: variantId,
              stock: '',
              discount_percentage: '',
            },
          ];
    });
  };

  const handleItemChange = (productId, variantId, field, value) => {
    const product = products.find((p) => p.product_id === productId);
    const variant = variantId ? product?.variants?.find((v) => v.variant_id === variantId) : null;
    const itemName = variant ? variant.variant_data.variant_name : product?.product_data.product_name || 'produk';
    const maxStock = variant ? (variant.variant_data.variant_stock ?? Infinity) : (product?.product_data.stock ?? Infinity);

    if (field === 'stock') {
      const stockValue = parseInt(value);
      if (value !== '' && (isNaN(stockValue) || stockValue <= 0)) {
        setError(`${translations[currentLanguage].errorInvalidStock} ${itemName}`);
        return;
      }
      if (maxStock !== Infinity && stockValue > maxStock) {
        setError(`${translations[currentLanguage].errorStockExceeds} ${itemName} (${translations[currentLanguage].maxStock}: ${maxStock})`);
        return;
      }
    } else if (field === 'discount_percentage') {
      const discountValue = parseFloat(value);
      if (value !== '' && (isNaN(discountValue) || discountValue <= 0 || discountValue > 100)) {
        setError(`${translations[currentLanguage].errorInvalidDiscount} ${itemName} ${translations[currentLanguage].errorInvalidDiscountRange}`);
        return;
      }
    }

    setSelectedProducts((prev) =>
      prev.map((item) =>
        item.product_id === productId && item.variant_id === variantId
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const validateForm = () => {
    if (!formData.flash_sale_id) {
      setError(translations[currentLanguage].errorSelectSession);
      return false;
    }
    if (selectedProducts.length === 0) {
      setError(translations[currentLanguage].errorSelectProduct);
      return false;
    }

    for (const item of selectedProducts) {
      const stock = parseInt(item.stock);
      const discount = parseFloat(item.discount_percentage);
      const product = products.find((p) => p.product_id === item.product_id);
      const variant = item.variant_id
        ? product?.variants?.find((v) => v.variant_id === item.variant_id)
        : null;
      const itemName = variant
        ? variant.variant_data.variant_name
        : product?.product_data.product_name || 'produk';
      const maxStock = variant ? (variant.variant_data.variant_stock ?? Infinity) : (product?.product_data.stock ?? Infinity);

      if (isNaN(stock) || stock <= 0) {
        setError(`${translations[currentLanguage].errorInvalidStock} ${itemName}`);
        return false;
      }
      if (maxStock !== Infinity && stock > maxStock) {
        setError(`${translations[currentLanguage].errorStockExceeds} ${itemName} (${translations[currentLanguage].maxStock}: ${maxStock})`);
        return false;
      }
      if (isNaN(discount) || discount <= 0 || discount > 100) {
        setError(`${translations[currentLanguage].errorInvalidDiscount} ${itemName} ${translations[currentLanguage].errorInvalidDiscountRange}`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateForm()) return;

    setLoading(true);
    try {
      const flashSaleData = {
        flash_sale_id: formData.flash_sale_id,
        items: selectedProducts.map((item) => ({
          product_id: item.product_id,
          stock: parseInt(item.stock),
          discount_percentage: parseFloat(item.discount_percentage),
          ...(item.variant_id && {
            variants: [
              {
                variant_id: item.variant_id,
                stock: parseInt(item.stock),
                discount_percentage: parseFloat(item.discount_percentage),
              },
            ],
          }),
        })),
      };

      await registerFlashSale(formData.flash_sale_id, flashSaleData, currentLanguage);

      const selectedSession = flashSaleSessions.find(
        (session) => session.id === formData.flash_sale_id
      );
      const sessionName = selectedSession
        ? `${selectedSession.date} - ${selectedSession.sessionType} (${selectedSession.tag})`
        : translations[currentLanguage].chooseSession;

      addNotification(
        `${translations[currentLanguage].notificationFlashSale} "${sessionName}" ${translations[currentLanguage].notificationSuccess}`
      );
      showSuccess(
        translations[currentLanguage].successRegisterFlashSale,
        translations[currentLanguage].successRegisterFlashSale,
        () => navigate('/flash-sales')
      );
    } catch (err) {
      showError(
        translations[currentLanguage].error,
        err.message || translations[currentLanguage].errorRegisterFlashSale
      );
    } finally {
      setLoading(false);
    }
  };

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  return {
    formData,
    products,
    flashSaleSessions,
    flashSaleList,
    flashSaleDetails,
    selectedProducts,
    loading,
    productsLoading,
    sessionsLoading,
    error,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedImage,
    navigate,
    addNotification,
    infoModalRef,
    isProductInFlashSale,
    handleInputChange,
    handleProductToggle,
    handleItemChange,
    handleSubmit,
    openImageModal,
  };
};

export default useAddFlashSale;