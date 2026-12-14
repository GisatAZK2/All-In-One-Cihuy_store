import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProduct, getProductCategories, fetchSettings } from '../../utils/ProductUtils';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { useNotifications } from '../../ui/notification';
import { translations } from '../../translations/ProductTranslate';

const useAddProduct = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [useVariants, setUseVariants] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const dropdownRef = useRef<any>(null);
  const infoModalRef = useRef<any>(null);
  const navigate = useNavigate();
  const { addNotification } = useNotifications();

  const [formData, setFormData] = useState({
    productName: '',
    productDescription: '',
    category_id: '',
    productPrice: '',
    stock: '',
    productImages: [],
    variants: [],
    status: 'active',
  });

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      let settingsData;
      try {
        const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
        if (!hasSeenModal) {
          setShowInfoModal(true);
          localStorage.setItem('hasSeenInfoModal', 'true');
        }

        settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme || 'light');
        setCurrentLanguage(settingsData.language || 'id');

        const response = await getProductCategories(settingsData.language);
        setCategories(response || []);

        const savedDrafts = localStorage.getItem('productDrafts');
        if (savedDrafts) {
          setDrafts(JSON.parse(savedDrafts));
        }
      } catch (err) {
        showError(
          translations[settingsData?.language || 'id'].error,
          err.message || translations[settingsData?.language || 'id'].errorGeneric
        );
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCategorySelect = (categoryId) => {
    setFormData((prev) => ({
      ...prev,
      category_id: categoryId,
    }));
    setIsDropdownOpen(false);
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files || []) as File[];
    if (files.length + formData.productImages.length > 10) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorImageSize);
      return;
    }
    files.forEach((file) => {
      if (file.size > 10 * 1024 * 1024) {
        showError(translations[currentLanguage].error, translations[currentLanguage].errorImageSize);
        return;
      }
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        showError(translations[currentLanguage].error, translations[currentLanguage].errorImageType);
        return;
      }
    });
    setFormData((prev) => ({
      ...prev,
      productImages: [...prev.productImages, ...files],
    }));
  };

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      productImages: prev.productImages.filter((_, i) => i !== index),
    }));
  };

  const toggleVariants = () => {
    setUseVariants(!useVariants);
    setFormData((prev) => ({
      ...prev,
      variants: !useVariants ? [{ name: '', price: '', stock: '', image: null }] : [],
      productPrice: !useVariants ? '' : prev.productPrice,
      stock: !useVariants ? '' : prev.stock,
    }));
  };

  const addVariant = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [...prev.variants, { name: '', price: '', stock: '', image: null }],
    }));
  };

  const removeVariant = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index),
    }));
  };

  const updateVariant = (index, updatedVariant) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) => (i === index ? { ...updatedVariant } : variant)),
    }));
  };

  const handleVariantImageUpload = (e, variantIndex) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorImageSize);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorImageType);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) =>
        i === variantIndex ? { ...variant, image: file } : variant
      ),
    }));
  };

  const removeVariantImage = (variantIndex) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.map((variant, i) =>
        i === variantIndex ? { ...variant, image: null } : variant
      ),
    }));
  };

  const validateForm = () => {
    if (!formData.productName) return translations[currentLanguage].errorInvalidProductName;
    if (!formData.productDescription) return translations[currentLanguage].errorInvalidDescription;
    if (!formData.category_id) return translations[currentLanguage].errorInvalidCategory;
    if (formData.productImages.length === 0) return translations[currentLanguage].errorNoImages;
    if (!useVariants) {
      if (!formData.productPrice || Number(formData.productPrice) <= 0) return translations[currentLanguage].errorInvalidPrice;
      if (!formData.stock || Number(formData.stock) < 0) return translations[currentLanguage].errorInvalidStock;
    } else if (formData.variants.length > 0) {
      for (let i = 0; i < formData.variants.length; i++) {
        const variant = formData.variants[i];
        if (!variant.name) return translations[currentLanguage].errorInvalidVariantName.replace('{index}', i + 1);
        if (!variant.price || variant.price <= 0) return translations[currentLanguage].errorInvalidVariantPrice.replace('{index}', i + 1);
        if (!variant.stock || variant.stock < 0) return translations[currentLanguage].errorInvalidVariantStock.replace('{index}', i + 1);
      }
    }
    return null;
  };

  const convertFileToDataURL = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  };

  const handleSaveDraft = async () => {
    const validationError = validateForm();
    if (validationError) {
      showError(translations[currentLanguage].error, validationError);
      return;
    }

    if (drafts.length >= 5) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorMaxDrafts);
      return;
    }

    setLoading(true);
    try {
      const productImagesDataURLs = await Promise.all(
        formData.productImages.map(async (file) => await convertFileToDataURL(file))
      );
      const variantImagesDataURLs = await Promise.all(
        formData.variants.map(async (variant) =>
          variant.image ? await convertFileToDataURL(variant.image) : null
        )
      );

      const draftData = {
        ...formData,
        productImages: productImagesDataURLs,
        variants: formData.variants.map((variant, index) => ({
          ...variant,
          image: variantImagesDataURLs[index],
        })),
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
      };

      const updatedDrafts = [...drafts, draftData];
      localStorage.setItem('productDrafts', JSON.stringify(updatedDrafts));
      setDrafts(updatedDrafts);

      addNotification(`${translations[currentLanguage].successSaveDraft} "${formData.productName}"`);
      showSuccess(translations[currentLanguage].successSaveDraft, translations[currentLanguage].successSaveDraft, () => {
        setFormData({
          productName: '',
          productDescription: '',
          category_id: '',
          productPrice: '',
          stock: '',
          productImages: [],
          variants: [],
          status: 'draft',
        });
        setUseVariants(false);
      });
    } catch (err) {
      showError(translations[currentLanguage].error, translations[currentLanguage].errorSaveDraft);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitDraft = async (draft) => {
    setLoading(true);
    try {
      const seller_id = localStorage.getItem('seller_id');
      if (!seller_id) {
        throw new Error(translations[currentLanguage].errorMustLogin);
      }

      const productImagesFiles = await Promise.all(
        draft.productImages.map(async (dataURL, index) => {
          const response = await fetch(dataURL);
          const blob = await response.blob();
          return new File([blob], `product_image_${index}.${blob.type.split('/')[1]}`, { type: blob.type });
        })
      );
      const variantImagesFiles = await Promise.all(
        draft.variants.map(async (variant) => {
          if (variant.image) {
            const response = await fetch(variant.image);
            const blob = await response.blob();
            return new File([blob], `variant_image_${variant.name}.${blob.type.split('/')[1]}`, { type: blob.type });
          }
          return null;
        })
      );

      const dataToSend = {
        seller_id,
        productName: draft.productName,
        productDescription: draft.productDescription,
        category_id: draft.category_id,
        productPrice: !draft.variants.length ? parseFloat(draft.productPrice) || 0 : undefined,
        stock: !draft.variants.length ? parseInt(draft.stock) || 0 : undefined,
        productImages: productImagesFiles,
        variantImages: variantImagesFiles.filter((img) => img !== null),
        variants: draft.variants.length > 0 ? draft.variants.map((v) => ({ ...v, image: undefined })) : undefined,
      };

      await createProduct(dataToSend, currentLanguage);
      addNotification(`${translations[currentLanguage].successCreateProduct} "${draft.productName}"`);
      showSuccess(translations[currentLanguage].successCreateProduct, translations[currentLanguage].successCreateProduct, () => {
        const updatedDrafts = drafts.filter((d) => d.id !== draft.id);
        localStorage.setItem('productDrafts', JSON.stringify(updatedDrafts));
        setDrafts(updatedDrafts);
        setShowDrafts(false);
        navigate('/products');
      });
    } catch (err) {
      showError(translations[currentLanguage].error, err.message || translations[currentLanguage].errorCreateProduct);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDraft = (draftId) => {
    const updatedDrafts = drafts.filter((d) => d.id !== draftId);
    localStorage.setItem('productDrafts', JSON.stringify(updatedDrafts));
    setDrafts(updatedDrafts);
    showSuccess(translations[currentLanguage].successDeleteDraft, translations[currentLanguage].successDeleteDraft);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const validationError = validateForm();
    if (validationError) {
      showError(translations[currentLanguage].error, validationError);
      setLoading(false);
      return;
    }

    try {
      const seller_id = localStorage.getItem('seller_id');
      if (!seller_id) {
        throw new Error(translations[currentLanguage].errorMustLogin);
      }

      const dataToSend = {
        seller_id,
        productName: formData.productName,
        productDescription: formData.productDescription,
        category_id: formData.category_id,
        productPrice: !useVariants ? parseFloat(formData.productPrice) || 0 : undefined,
        stock: !useVariants ? parseInt(formData.stock) || 0 : undefined,
        variants: useVariants && formData.variants.length > 0 ? formData.variants : undefined,
        productImages: formData.productImages,
        variantImages: useVariants ? formData.variants.map((v) => v.image).filter((img) => img !== null) : [],
      };

      await createProduct(dataToSend, currentLanguage);
      addNotification(`${translations[currentLanguage].successCreateProduct} "${formData.productName}"`);
      showSuccess(
        translations[currentLanguage].successCreateProduct,
        translations[currentLanguage].successCreateProduct,
        () => navigate('/products')
      );
    } catch (err) {
      showError(translations[currentLanguage].error, err.message || translations[currentLanguage].errorCreateProduct);
    } finally {
      setLoading(false);
    }
  };

  return {
    sidebarOpen,
    setSidebarOpen,
    categories,
    loading,
    useVariants,
    isDropdownOpen,
    showDrafts,
    showInfoModal,
    drafts,
    currentTheme,
    currentLanguage,
    selectedImage,
    formData,
    dropdownRef,
    infoModalRef,
    handleInputChange,
    handleCategorySelect,
    handleImageUpload,
    removeImage,
    toggleVariants,
    addVariant,
    removeVariant,
    updateVariant,
    handleVariantImageUpload,
    removeVariantImage,
    handleSaveDraft,
    handleSubmitDraft,
    handleDeleteDraft,
    handleSubmit,
    setSelectedImage,
    setShowDrafts,
    setShowInfoModal,
    setIsDropdownOpen,
  };
};

export default useAddProduct;