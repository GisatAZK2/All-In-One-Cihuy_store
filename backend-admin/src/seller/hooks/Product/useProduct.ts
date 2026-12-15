import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllProducts, getProductCategories, deleteProduct, searchProducts, fetchSettings } from '../../utils/ProductUtils';
import { showConfirmDelete, showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/ProductTranslate';
import { getProductImages, FALLBACK_IMAGE } from '../../utils/ProductUtils';

const useProducts = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [sortOption, setSortOption] = useState('newest');
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const navigate = useNavigate();
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        const settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme || 'light');
        setCurrentLanguage(settingsData.language || 'id');
        localStorage.setItem('theme', settingsData.theme || 'light');

        const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
        if (!hasSeenModal) {
          setShowInfoModal(true);
          localStorage.setItem('hasSeenInfoModal', 'true');
        }

        const [categoryData, productData] = await Promise.all([
          getProductCategories(settingsData.language),
          getAllProducts(settingsData.language),
        ]);
        setCategories(categoryData.categories || []);
        const normalizedProducts = (productData.products || []).map((product) => ({
          ...product,
          sold: product.terjual || 0,
          variants: product.variants || [],
          product_price: parseFloat(product.product_price) || 0,
          finalStock: parseInt(product.finalStock) || parseInt(product.stock) || 0,
        }));
        setProducts(normalizedProducts);
      } catch (err) {
        showError(translations[currentLanguage].error, err.message);
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, [currentLanguage]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async () => {
    setLoading(true);
    try {
      const trimmedSearchTerm = searchTerm.trim();
      const filters: Record<string, any> = {
        product_name: trimmedSearchTerm.toLowerCase(),
      };
      if (selectedCategory) filters.category_id = selectedCategory;
      if (selectedStatus) filters.status = selectedStatus;
      filters.sort = sortOption;

      let productData;
      if (!trimmedSearchTerm && !selectedCategory && !selectedStatus) {
        productData = await getAllProducts(currentLanguage);
      } else {
        productData = await searchProducts(trimmedSearchTerm, filters, currentLanguage);
      }

      const normalizedProducts = (productData.products || []).map((product) => ({
        ...product,
        sold: product.terjual || 0,
        variants: product.variants || [],
        product_price: parseFloat(product.product_price) || 0,
        finalStock: parseInt(product.finalStock) || parseInt(product.stock) || 0,
      }));
      setProducts(normalizedProducts);
    } catch (err) {
      showError(translations[currentLanguage].error, err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (productId) => {
    const result = await showConfirmDelete(
      translations[currentLanguage].confirmDeleteTitle,
      translations[currentLanguage].confirmDeleteText,
      translations[currentLanguage].confirmDeleteConfirm,
      translations[currentLanguage].confirmDeleteCancel
    );
    if (result.isConfirmed) {
      try {
        await deleteProduct(productId, currentLanguage);
        setProducts(products.filter((product) => product.id !== productId));
        showSuccess(translations[currentLanguage].successDeleteProduct, translations[currentLanguage].successDeleteProduct);
      } catch (err) {
        showError(translations[currentLanguage].error, err.message);
      }
    }
  };

  const openImageModal = (product, index = 0) => {
    const images = getProductImages(product);
    setSelectedImage({
      url: images[index] || FALLBACK_IMAGE,
      title: product.product_name,
    });
  };

  return {
    searchTerm,
    selectedCategory,
    selectedStatus,
    sortOption,
    products,
    categories,
    loading,
    showFilters,
    showInfoModal,
    currentTheme,
    currentLanguage,
    selectedImage,
    infoModalRef,
    navigate,
    setSearchTerm,
    setSelectedCategory,
    setSelectedStatus,
    setSortOption,
    setShowFilters,
    setShowInfoModal,
    setSelectedImage,
    handleSearch,
    handleDelete,
    openImageModal,
  };
};

export default useProducts;