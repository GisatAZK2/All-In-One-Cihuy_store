import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getDiscountDetails,
  getAvailableProducts,
  editStoreDiscount,
} from '../../api/EventsGet';
import {
  setTheme,
  setLanguage,
  validateEditForm,
  showSuccessMessage,
  showErrorMessage,
} from '../../utils/DiscountUtils';
import { translations } from '../../translations/DiscountTranslate';

const useEditDiscount = () => {
  const [discount, setDiscount] = useState<any>(null);
  const [availableProducts, setAvailableProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState<any>({});
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [globalCooldown, setGlobalCooldown] = useState(false);
  const [cooldownTime, setCooldownTime] = useState(0);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const { id } = useParams();
  const navigate = useNavigate();
  const infoModalRef = useRef<any>(null);

  const [formData, setFormData] = useState({
    items: [],
  });

  useEffect(() => {
    setTheme(currentTheme, setCurrentTheme);
    setLanguage(currentLanguage, setCurrentLanguage);

    const hasSeenModal = localStorage.getItem('hasSeenInfoModalEdit');
    if (!hasSeenModal) {
      setShowInfoModal(true);
      localStorage.setItem('hasSeenInfoModalEdit', 'true');
    }

    const savedCooldown = localStorage.getItem('editDiscountCooldown');
    if (savedCooldown) {
      const { globalCooldown, cooldownTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = cooldownTime - elapsed;

      if (remainingTime > 0 && globalCooldown) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('editDiscountCooldown');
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
      localStorage.setItem('editDiscountCooldown', JSON.stringify(cooldownData));
    } else {
      localStorage.removeItem('editDiscountCooldown');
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

  const fetchData = async () => {
    setLoading(true);
    try {
      const [discountResponse, productsData] = await Promise.all([
        getDiscountDetails(id),
        getAvailableProducts(),
      ]);
      if (!discountResponse) {
        throw new Error(translations[currentLanguage].discountNotFound);
      }
      setDiscount(discountResponse);

      const discountProducts = discountResponse.items.map((item) => ({
        id: item.product_id,
        product_name: item.products?.product_name || translations[currentLanguage].unknownProduct,
        stock: item.products?.stock ?? 0,
        image_url: item.products?.product_image_url || '/images/fallback-placeholder.png',
      }));

      const availableProductsData = (productsData?.items || []).map((product) => ({
        id: product.product_id,
        product_name: product.product_data?.product_name || translations[currentLanguage].unknownProduct,
        stock: product.product_data?.stock ?? 0,
        image_url: product.product_data?.product_image_url || '/images/fallback-placeholder.png',
      }));

      const mergedProducts = [
        ...discountProducts,
        ...availableProductsData.filter(
          (p) => !discountProducts.some((dp) => dp.id === p.id)
        ),
      ].map((product) => ({
        ...product,
        stock: product.stock ?? 0,
      }));

      setAvailableProducts(mergedProducts);

      setFormData({
        items: discountResponse.items.map((item) => ({
          product_id: item.product_id,
          stock: item.store_discount_stock || '',
          discount_percentage: item.discount_percentage || '',
        })),
      });
    } catch (err) {
      showErrorMessage(
        translations[currentLanguage].errorTitle,
        err.message || translations[currentLanguage].errorLoadData
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, currentLanguage]);

  const handleItemChange = (index, field, value) => {
    setErrors((prev) => ({ ...prev, [index]: '' }));

    const item = formData.items[index];
    const selectedProduct = availableProducts.find((p) => p.id === item.product_id);
    const itemName = selectedProduct?.product_name || translations[currentLanguage].unknownProduct;

    if (field === 'stock') {
      if (value === '') {
        setFormData((prev) => {
          const newItems = [...prev.items];
          newItems[index] = { ...newItems[index], stock: '' };
          return { ...prev, items: newItems };
        });
        return;
      }

      const stockValue = parseInt(value);
      if (isNaN(stockValue) || stockValue <= 0) {
        setErrors((prev) => ({
          ...prev,
          [index]: translations[currentLanguage].errorStockInvalid.replace('{itemName}', itemName),
        }));
        return;
      }

      const originalStock = selectedProduct?.stock;
      if (originalStock != null && !isNaN(originalStock) && stockValue > originalStock) {
        setErrors((prev) => ({
          ...prev,
          [index]: translations[currentLanguage].errorStockExceeds
            .replace('{itemName}', itemName)
            .replace('{availableStock}', originalStock),
        }));
        return;
      }
    }

    if (field === 'discount_percentage') {
      if (value === '') {
        setFormData((prev) => {
          const newItems = [...prev.items];
          newItems[index] = { ...newItems[index], discount_percentage: '' };
          return { ...prev, items: newItems };
        });
        return;
      }

      const discountValue = parseFloat(value);
      if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
        setErrors((prev) => ({
          ...prev,
          [index]: translations[currentLanguage].errorDiscountRange.replace('{itemName}', itemName),
        }));
        return;
      }
    }

    setFormData((prev) => {
      const newItems = [...prev.items];
      newItems[index] = { ...newItems[index], [field]: value };
      return { ...prev, items: newItems };
    });
  };

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (globalCooldown) {
      showErrorMessage(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)
      );
      return;
    }

    const validationError = validateEditForm(formData, currentLanguage, availableProducts);
    if (validationError) {
      showErrorMessage(translations[currentLanguage].errorTitle, validationError);
      return;
    }

    const errors: Record<string, any> = {};
    formData.items.forEach((item, index) => {
      const selectedProduct = availableProducts.find((p) => p.id === item.product_id);
      const itemName = selectedProduct?.product_name || translations[currentLanguage].unknownProduct;

      if (!item.product_id) {
        errors[index] = translations[currentLanguage].errorProductRequired.replace('{itemName}', itemName);
      } else if (item.stock === '' || isNaN(parseInt(item.stock)) || parseInt(item.stock) <= 0) {
        errors[index] = translations[currentLanguage].errorStockInvalid.replace('{itemName}', itemName);
      } else if (item.discount_percentage === '' || isNaN(parseFloat(item.discount_percentage))) {
        errors[index] = translations[currentLanguage].errorDiscountRequired.replace('{itemName}', itemName);
      }
    });

    if (Object.keys(errors).length > 0) {
      setErrors(errors);
      showErrorMessage(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].errorFormInvalid
      );
      return;
    }

    setLoading(true);
    setGlobalCooldown(true);
    setCooldownTime(11);
    try {
      const updatedData = {
        items: formData.items.map((item) => ({
          product_id: item.product_id,
          stock: parseInt(item.stock),
          discount_percentage: parseFloat(item.discount_percentage),
        })),
      };
      await editStoreDiscount(id, updatedData);
      showSuccessMessage(
        translations[currentLanguage].successTitle,
        translations[currentLanguage].successUpdate,
        () => {
          navigate('/discounts');
        }
      );
    } catch (err) {
      setGlobalCooldown(false);
      setCooldownTime(0);
      showErrorMessage(
        translations[currentLanguage].errorTitle,
        err.message || translations[currentLanguage].errorUpdate
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    discount,
    availableProducts,
    loading,
    errors,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    selectedImage,
    setSelectedImage,
    formData,
    id,
    navigate,
    infoModalRef,
    fetchData,
    handleItemChange,
    openImageModal,
    handleSubmit,
  };
};

export default useEditDiscount;