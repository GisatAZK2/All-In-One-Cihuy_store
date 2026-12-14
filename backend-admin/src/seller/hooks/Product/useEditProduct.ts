import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProduct, getProductCategories, updateProduct, fetchSettings } from '../../utils/ProductUtils';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/ProductTranslate';

const useEditProduct = () => {
  const [product, setProduct] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const { id } = useParams();
  const navigate = useNavigate();
  const infoModalRef = useRef<any>(null);
  const categoryDropdownRef = useRef<any>(null);

  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    category_id: '',
    stock: '',
    productPrice: '',
    variants: [],
    productImages: [],
    variantImages: [],
    productImagesToDelete: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      let settingsData = { language: 'id', theme: 'light' };
      try {
        settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme || 'light');
        setCurrentLanguage(settingsData.language || 'id');
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(settingsData.theme);

        const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
        if (!hasSeenModal) {
          setShowInfoModal(true);
          localStorage.setItem('hasSeenInfoModal', 'true');
        }

        const seller_id = localStorage.getItem('seller_id');
        const [productResponse, categoryResponse] = await Promise.all([
          getProduct(id, settingsData.language),
          getProductCategories(settingsData.language),
        ]);
        const productData = productResponse?.product;
        if (!productData) {
          throw new Error(translations[settingsData.language].errorProductNotFound);
        }
        setProduct(productData);
        setCategories(categoryResponse || []);
        setFormData({
          productName: productData.product_name || '',
          productDescription: productData.product_description || '',
          category_id: productData.category_id || '',
          stock: productData.stock || '',
          productPrice: productData.product_price || '',
          variants: productData.variants?.map((v) => ({
            id: v.id || undefined,
            name: v.variant_name || '',
            price: v.variant_price || '',
            stock: v.variant_stock || '',
            variant_image_url: v.variant_image_url || '',
          })) || [],
          productImages: [],
          variantImages: new Array(productData.variants?.length || 0).fill(null),
          productImagesToDelete: [],
        });
      } catch (err) {
        showError(
          translations[settingsData.language].error,
          err.message || translations[settingsData.language].errorLoadProduct
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target)) {
        setShowCategoryDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCategoryChange = (categoryId) => {
    setFormData((prev) => ({
      ...prev,
      category_id: categoryId,
    }));
    setShowCategoryDropdown(false);
  };

  const handleVariantChange = (index, field, value) => {
    setFormData((prev) => {
      const newVariants = [...prev.variants];
      newVariants[index] = { ...newVariants[index], [field]: value };
      return { ...prev, variants: newVariants };
    });
  };

  const removeVariant = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
      variantImages: prev.variantImages.filter((_, i) => i !== index),
    }));
  };

  const handleProductImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length + formData.productImages.length + (product.product_image_url && !formData.productImagesToDelete.includes(product.product_image_url) ? 1 : 0) > 10) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorMaxImages);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      productImages: [...prev.productImages, ...files],
    }));
  };

  const handleVariantImageChange = (index, e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFormData((prev) => {
      const newVariantImages = [...prev.variantImages];
      newVariantImages[index] = file;
      return { ...prev, variantImages: newVariantImages };
    });
  };

  const removeProductImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      productImages: prev.productImages.filter((_, i) => i !== index),
    }));
  };

  const deleteExistingImage = (url) => {
    setFormData((prev) => ({
      ...prev,
      productImagesToDelete: [...prev.productImagesToDelete, url],
    }));
  };

  const removeVariantImage = (index) => {
    setFormData((prev) => {
      const newVariantImages = [...prev.variantImages];
      newVariantImages[index] = null;
      const newVariants = [...prev.variants];
      newVariants[index] = { ...newVariants[index], variant_image_url: '' };
      return { ...prev, variantImages: newVariantImages, variants: newVariants };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.productName || !formData.category_id) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorRequiredFields);
      return;
    }
    if (formData.variants.length === 0 && (!formData.stock || !formData.productPrice)) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorStockPriceRequired);
      return;
    }
    if (formData.variants.some((v) => !v.name || !v.price || !v.stock)) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorVariantFields);
      return;
    }
    try {
      const seller_id = localStorage.getItem('seller_id');
      const formDataToSubmit = new FormData();
      formDataToSubmit.append('seller_id', seller_id);
      formDataToSubmit.append('productName', formData.productName);
      formDataToSubmit.append('productDescription', formData.productDescription);
      formDataToSubmit.append('category_id', formData.category_id);
      if (formData.variants.length === 0) {
        formDataToSubmit.append('stock', String(parseInt(formData.stock)));
        formDataToSubmit.append('productPrice', String(parseFloat(formData.productPrice)));
      }
      formDataToSubmit.append(
        'variants',
        JSON.stringify(
          formData.variants.map((variant) => ({
            id: variant.id || undefined,
            name: variant.name,
            price: parseFloat(variant.price),
            stock: parseInt(variant.stock),
            image_url: variant.variant_image_url || null,
          }))
        )
      );
      formData.productImages.forEach((file) => {
        formDataToSubmit.append('productImages', file);
      });
      formData.variantImages.forEach((file) => {
        if (file) {
          formDataToSubmit.append('variantImages', file);
        }
      });
      formDataToSubmit.append('productImagesToDelete', JSON.stringify(formData.productImagesToDelete));

      await updateProduct(id, formDataToSubmit, currentLanguage);
      showSuccess(translations[currentLanguage].successUpdateProduct, translations[currentLanguage].successUpdateProduct, () => {
        navigate('/products');
      });
    } catch (err) {
      showError(translations[currentLanguage].error, err.message || translations[currentLanguage].errorUpdateProduct);
    }
  };

  return {
    product,
    categories,
    loading,
    showInfoModal,
    showCategoryDropdown,
    selectedImage,
    currentTheme,
    currentLanguage,
    formData,
    infoModalRef,
    categoryDropdownRef,
    handleInputChange,
    handleCategoryChange,
    handleVariantChange,
    removeVariant,
    handleProductImageChange,
    handleVariantImageChange,
    removeProductImage,
    deleteExistingImage,
    removeVariantImage,
    handleSubmit,
    setSelectedImage,
    setShowInfoModal,
    setShowCategoryDropdown,
  };
};

export default useEditProduct;