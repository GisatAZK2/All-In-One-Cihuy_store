import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getFlashSaleDetails,
  getAvailableFlashSaleProducts,
  updateFlashSaleProducts,
  fetchSettings,
} from '../../utils/FlashSaleUtils';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/FlashSaleTranslate';

const useEditFlashSale = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [flashSale, setFlashSale] = useState<any>(null);
  const [availableProducts, setAvailableProducts] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [error, setError] = useState<any>(null);
  const [showAddSection, setShowAddSection] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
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
    const loadData = async () => {
      setLoading(true);
      let settingsData = { language: 'id', theme: 'light' };
      try {
        settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme);
        setCurrentLanguage(settingsData.language);
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(settingsData.theme);

        const [details, available] = await Promise.all([
          getFlashSaleDetails(id, settingsData.language),
          getAvailableFlashSaleProducts(id, settingsData.language),
        ]);

        if (!details || !details.id) {
          throw new Error(translations[settingsData.language].flashSaleNotFound);
        }
        setFlashSale(details);

        const initialProducts = details?.products?.map((product) => ({
          product_id: product.product?.id || '',
          product_name: product.product?.name || translations[settingsData.language].unknownProduct,
          product_image_url: product.product?.image_url || '/images/fallback-placeholder.png',
          stock: Math.max(0, parseInt(product.stock) || 0),
          discount_percentage: parseFloat(product.variants?.[0]?.discount_percentage || product.discount_percentage || 0),
          in_flash_sale: true,
          variants: product.variants
            ?.filter((variant) => variant.in_flash_sale)
            .map((variant) => ({
              variant_id: variant.id || '',
              variant_name: variant.name || translations[settingsData.language].unknownVariant,
              variant_image_url: variant.image_url || product.product?.image_url || '/images/fallback-placeholder.png',
              discount_percentage: parseFloat(variant.discount_percentage || 0),
              in_flash_sale: true,
              variant_stock: Math.max(0, parseInt(variant.variant_stock) || 0),
            })) || [],
        })) || [];

        const availableList: any[] = Array.isArray(available) ? available : (available?.items || []);
        const mergedProducts = availableList.map((product) => {
          const existingProduct = initialProducts.find((p) => p.product_id === product.id);
          return {
            product_id: product.id || '',
            product_name: product.product_name || translations[settingsData.language].unknownProduct,
            product_image_url: product.product_image_url || '/images/fallback-placeholder.png',
            stock: Math.max(0, parseInt(product.stock) || 0),
            discount_percentage: parseFloat(existingProduct?.discount_percentage || 0),
            in_flash_sale: !!existingProduct,
            temp_selected: false,
            variants: product.variants?.map((variant) => {
              const existingVariant = existingProduct?.variants.find((v) => v.variant_id === variant.id);
              return {
                variant_id: variant.id || '',
                variant_name: variant.variant_name || translations[settingsData.language].unknownVariant,
                variant_image_url: variant.variant_image_url || product.product_image_url || '/images/fallback-placeholder.png',
                discount_percentage: parseFloat(existingVariant?.discount_percentage || 0),
                in_flash_sale: !!existingVariant,
                variant_stock: Math.max(0, parseInt(variant.variant_stock) || 0),
                temp_selected: false,
              };
            }) || [],
          };
        });

        setAvailableProducts(availableList);
        setProducts(mergedProducts);
      } catch (err) {
        setError(err.message || translations[settingsData.language].errorLoadData);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id, currentLanguage]);

  const handleProductChange = (productId, field, value) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.product_id === productId
          ? {
              ...product,
              [field]:
                field === 'stock'
                  ? Math.max(0, Math.min(parseInt(value) || 0, 10000))
                  : Math.max(0, Math.min(parseFloat(value) || 0, 100)),
            }
          : product
      )
    );
  };

  const handleVariantChange = (productId, variantId, field, value) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.product_id === productId
          ? {
              ...product,
              variants: product.variants.map((variant) =>
                variant.variant_id === variantId
                  ? {
                      ...variant,
                      [field]:
                        field === 'variant_stock'
                          ? Math.max(0, Math.min(parseInt(value) || 0, 10000))
                          : Math.max(0, Math.min(parseFloat(value) || 0, 100)),
                    }
                  : variant
              ),
            }
          : product
      )
    );
  };

  const handleTempSelect = (productId, variantId = null) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.product_id === productId
          ? {
              ...product,
              temp_selected: variantId ? product.temp_selected : !product.temp_selected,
              discount_percentage: !variantId && !product.temp_selected ? 10 : product.discount_percentage,
              stock: !variantId && !product.temp_selected ? Math.max(0, parseInt(product.stock) || 0) : product.stock,
              variants: product.variants.map((variant) =>
                variantId && variant.variant_id === variantId
                  ? {
                      ...variant,
                      temp_selected: !variant.temp_selected,
                      discount_percentage: !variant.temp_selected ? 10 : variant.discount_percentage,
                      variant_stock: !variant.temp_selected ? Math.max(0, parseInt(variant.variant_stock) || 0) : variant.variant_stock,
                    }
                  : variant
              ),
            }
          : product
      )
    );
  };

  const handleTempDiscountChange = (productId, variantId = null, field, value) => {
    setProducts((prev) =>
      prev.map((product) =>
        product.product_id === productId
          ? {
              ...product,
              [field]:
                variantId
                  ? product[field]
                  : field === 'stock'
                  ? Math.max(0, Math.min(parseInt(value) || 0, 10000))
                  : Math.max(0, Math.min(parseFloat(value) || 0, 100)),
              variants: product.variants.map((variant) =>
                variantId && variant.variant_id === variantId
                  ? {
                      ...variant,
                      [field]:
                        field === 'variant_stock'
                          ? Math.max(0, Math.min(parseInt(value) || 0, 10000))
                          : Math.max(0, Math.min(parseFloat(value) || 0, 100)),
                    }
                  : variant
              ),
            }
          : product
      )
    );
  };

  const handleAddProducts = () => {
    setProducts((prev) =>
      prev.map((product) => ({
        ...product,
        in_flash_sale: product.in_flash_sale || product.temp_selected,
        temp_selected: false,
        stock: Math.max(0, parseInt(product.stock) || 0),
        variants: product.variants.map((variant) => ({
          ...variant,
          in_flash_sale: variant.in_flash_sale || variant.temp_selected,
          temp_selected: false,
          variant_stock: Math.max(0, parseInt(variant.variant_stock) || 0),
        })),
      }))
    );
    setShowAddSection(false);
  };

  const validateForm = () => {
    const selectedProducts = products.filter((p) => p.in_flash_sale || p.variants.some((v) => v.in_flash_sale));
    if (selectedProducts.length === 0) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorNoProducts);
      return false;
    }
    for (const product of selectedProducts) {
      if (product.variants.length === 0 || !product.variants.some((v) => v.in_flash_sale)) {
        if (!product.discount_percentage || product.discount_percentage <= 0 || product.discount_percentage > 100) {
          showError(
            translations[currentLanguage].error,
            `${translations[currentLanguage].errorInvalidDiscount} ${product.product_name} ${translations[currentLanguage].errorInvalidDiscountRange}`
          );
          return false;
        }
        if (product.stock < 0 || product.stock > 10000) {
          showError(
            translations[currentLanguage].error,
            `${translations[currentLanguage].errorInvalidStock} ${product.product_name} ${translations[currentLanguage].errorInvalidStockRange}`
          );
          return false;
        }
      }
      for (const variant of product.variants.filter((v) => v.in_flash_sale)) {
        if (!variant.discount_percentage || variant.discount_percentage <= 0 || variant.discount_percentage > 100) {
          showError(
            translations[currentLanguage].error,
            `${translations[currentLanguage].errorInvalidDiscount} ${variant.variant_name} ${translations[currentLanguage].errorInvalidDiscountRange}`
          );
          return false;
        }
        if (variant.variant_stock < 0 || variant.variant_stock > 10000) {
          showError(
            translations[currentLanguage].error,
            `${translations[currentLanguage].errorInvalidStock} ${variant.variant_name} ${translations[currentLanguage].errorInvalidStockRange}`
          );
          return false;
        }
      }
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      setSubmitting(false);
      return;
    }
    setSubmitting(true);
    const flashSaleData = {
      items: products
        .filter((p) => p.in_flash_sale || p.variants.some((v) => v.in_flash_sale))
        .map((product) => ({
          product_id: product.product_id,
          stock: product.variants.some((v) => v.in_flash_sale) ? undefined : Math.max(0, parseInt(product.stock) || 0),
          discount_percentage: product.variants.some((v) => v.in_flash_sale) ? undefined : product.discount_percentage,
          variants: product.variants
            .filter((v) => v.in_flash_sale)
            .map((variant) => ({
              variant_id: variant.variant_id,
              stock: Math.max(0, parseInt(variant.variant_stock) || 0),
              discount_percentage: variant.discount_percentage,
            })),
        })),
    };
    try {
      const response = await updateFlashSaleProducts(id, flashSaleData, currentLanguage);
      showSuccess(translations[currentLanguage].successUpdateFlashSale, translations[currentLanguage].successUpdateFlashSale);
      navigate('/flash-sales');
    } catch (err) {
      showError(
        translations[currentLanguage].error,
        err.message || translations[currentLanguage].errorUpdateFlashSale
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openImageModal = (imageUrl, title) => {
    if (imageUrl && title) {
      setSelectedImage({ url: imageUrl, title });
    }
  };

  return {
    id,
    navigate,
    loading,
    submitting,
    flashSale,
    availableProducts,
    products,
    error,
    showAddSection,
    setShowAddSection,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleProductChange,
    handleVariantChange,
    handleTempSelect,
    handleTempDiscountChange,
    handleAddProducts,
    handleSubmit,
    openImageModal,
  };
};

export default useEditFlashSale;