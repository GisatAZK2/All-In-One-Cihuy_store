import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../ui/notification';
import { getAvailableProducts, createStoreDiscount } from '../../api/EventsGet';
import { validateForm, showSuccessMessage, showErrorMessage, setTheme, setLanguage } from '../../utils/DiscountUtils';
import { translations } from '../../translations/DiscountTranslate';

const useAddDiscount = () => {
  const [formData, setFormData] = useState({
    name: '',
    start_time: '',
    end_time: '',
    timezone: 'Asia/Jakarta',
    items: [],
  });
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInfoModal, setShowInfoModal] = useState(true);
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [globalCooldown, setGlobalCooldown] = useState(false);
  const [cooldownTime, setCooldownTime] = useState(0);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const navigate = useNavigate();
  const { addNotification } = useNotifications();
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    setTheme(currentTheme, setCurrentTheme);
    setLanguage(currentLanguage, setCurrentLanguage);

    const savedCooldown = localStorage.getItem('discountCooldown');
    if (savedCooldown) {
      const { globalCooldown, cooldownTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = cooldownTime - elapsed;

      if (remainingTime > 0 && globalCooldown) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('discountCooldown');
      }
    }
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
    if (globalCooldown && cooldownTime > 0) {
      const cooldownData = {
        globalCooldown,
        cooldownTime,
        cooldownStartTime: Date.now(),
      };
      localStorage.setItem('discountCooldown', JSON.stringify(cooldownData));
    } else {
      localStorage.removeItem('discountCooldown');
    }
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    let interval;
    if (globalCooldown && cooldownTime > 0) {
      interval = setInterval(() => {
        setCooldownTime((prev) => {
          if (prev <= 1) {
            setGlobalCooldown(false);
            setCooldownTime(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const response = await getAvailableProducts();
        const items = Array.isArray(response.items)
          ? response.items.map((product) => {
              return {
                product_id: product.product_id,
                product_data: {
                  product_name: product.product_data?.product_name || translations[currentLanguage].unknownProduct,
                  stock: product.product_data?.stock_asli || product.product_data?.stock || 0,
                  store_discount_stock: product.product_data?.store_discount_stock || null,
                  product_image_url: Array.isArray(product.product_data?.product_image_url)
                    ? product.product_data.product_image_url[0] || '/images/fallback-placeholder.png'
                    : product.product_data?.product_image_url || '/images/fallback-placeholder.png',
                  is_on_discount: product.product_data?.is_on_discount || false,
                  product_description: product.product_data?.product_description || '',
                },
                variants: Array.isArray(product.variants)
                  ? product.variants.map((variant) => {
                      return {
                        variant_id: variant.variant_id,
                        variant_data: {
                          variant_name: variant.variant_data?.variant_name || translations[currentLanguage].unknownVariant,
                          variant_stock: variant.stock_asli || variant.variant_data?.variant_stock || 0,
                          variant_image_url: variant.variant_data?.variant_image_url || '/images/fallback-placeholder.png',
                        },
                        store_discount_stock: variant.store_discount_stock || null,
                        is_on_discount: variant.is_on_discount || false,
                      };
                    })
                  : [],
              };
            })
          : [];
        setProducts(items);
      } catch (err) {
        showErrorMessage(
          translations[currentLanguage].error,
          err.message || translations[currentLanguage].error
        );
      } finally {
        setProductsLoading(false);
      }
    };
    fetchProducts();
  }, [currentLanguage]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
  };

  const handleProductToggle = (productId, variantId = null) => {
    const product = products.find((p) => p.product_id === productId);
    if (!product) {
      setError(translations[currentLanguage].errorProductNotFound);
      return;
    }
    const variant = variantId ? product.variants.find((v) => v.variant_id === variantId) : null;

    if (variant && variant.is_on_discount) {
      const itemName = variant.variant_data?.variant_name || translations[currentLanguage].unknownVariant;
      setError(translations[currentLanguage].errorAlreadyOnDiscount.replace('{itemName}', itemName));
      return;
    }
    if (!variantId && product.product_data.is_on_discount) {
      const itemName = product.product_data?.product_name || translations[currentLanguage].unknownProduct;
      setError(translations[currentLanguage].errorAlreadyOnDiscount.replace('{itemName}', itemName));
      return;
    }
    if (!variantId && product.variants.length > 0) {
      const itemName = product.product_data?.product_name || translations[currentLanguage].unknownProduct;
      setError(translations[currentLanguage].errorProductHasVariants.replace('{itemName}', itemName));
      return;
    }

    setSelectedProducts((prev) => {
      const existing = prev.find(
        (item) => item.product_id === productId && item.variant_id === variantId
      );
      const newSelected = existing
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
      return newSelected;
    });
    setError('');
  };

  const handleItemChange = (productId, variantId, field, value) => {
    const product = products.find((p) => p.product_id === productId);
    if (!product) {
      setError(translations[currentLanguage].errorProductNotFound);
      return;
    }
    const variant = variantId ? product.variants.find((v) => v.variant_id === variantId) : null;
    const itemName = variant
      ? variant.variant_data?.variant_name || translations[currentLanguage].unknownVariant
      : product.product_data?.product_name || translations[currentLanguage].unknownProduct;

    if (field === 'stock') {
      if (value === '') {
        setSelectedProducts((prev) =>
          prev.map((item) =>
            item.product_id === productId && item.variant_id === variantId
              ? { ...item, stock: '' }
              : item
          )
        );
        setError('');
        return;
      }

      const stockValue = parseInt(value);
      if (isNaN(stockValue) || stockValue <= 0) {
        setError(translations[currentLanguage].errorStockNegative.replace('{itemName}', itemName));
        return;
      }

      const originalStock = variant
        ? variant.store_discount_stock !== null && variant.is_on_discount
          ? variant.store_discount_stock
          : variant.variant_data?.variant_stock
        : product.product_data?.store_discount_stock !== null && product.product_data.is_on_discount
        ? product.product_data.store_discount_stock
        : product.product_data?.stock;
      if (originalStock != null && !isNaN(originalStock) && stockValue > originalStock) {
        setError(
          translations[currentLanguage].errorStockExceeds
            .replace('{itemName}', itemName)
            .replace('{availableStock}', originalStock)
        );
        return;
      }
    }

    if (field === 'discount_percentage') {
      if (value === '') {
        setSelectedProducts((prev) =>
          prev.map((item) =>
            item.product_id === productId && item.variant_id === variantId
              ? { ...item, discount_percentage: '' }
              : item
          )
        );
        setError('');
        return;
      }

      const discountValue = parseFloat(value);
      if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
        setError(translations[currentLanguage].errorDiscountRange.replace('{itemName}', itemName));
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
    setError('');
  };

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm(formData, selectedProducts, products, currentLanguage);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setGlobalCooldown(true);
    setCooldownTime(11);

    try {
      const discountData = {
        name: formData.name,
        start_time: formData.start_time,
        end_time: formData.end_time,
        timezone: formData.timezone,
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

      await createStoreDiscount(discountData);
      addNotification(
        translations[currentLanguage].successMessage.replace('{name}', formData.name)
      );
      showSuccessMessage(
        translations[currentLanguage].successTitle,
        translations[currentLanguage].successMessage.replace('{name}', formData.name),
        () => navigate('/discounts')
      );
    } catch (err) {
      setGlobalCooldown(false);
      setCooldownTime(0);
      showErrorMessage(
        translations[currentLanguage].error,
        err.message || translations[currentLanguage].error
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    formData,
    products,
    selectedProducts,
    loading,
    productsLoading,
    error,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleInputChange,
    handleProductToggle,
    handleItemChange,
    openImageModal,
    handleSubmit,
  };
};

export default useAddDiscount;