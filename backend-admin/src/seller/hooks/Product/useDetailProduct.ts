import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getProduct, fetchSettings } from '../../utils/ProductUtils';
import { translations } from '../../translations/ProductTranslate';

const useProductDetail = () => {
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const { id } = useParams();

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      let settingsData = { language: 'id', theme: 'light' };
      try {
        settingsData = await fetchSettings();
        setCurrentTheme(settingsData.theme);
        setCurrentLanguage(settingsData.language);
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(settingsData.theme);

        const response = await getProduct(id, settingsData.language);
        setProduct(response.product || null);
        if (response.product?.variants?.length > 0) {
          setSelectedVariant(response.product.variants[0]);
        }
      } catch (err) {
        setError(err.message || translations[settingsData.language].errorLoadProduct);
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  return {
    product,
    loading,
    error,
    selectedVariant,
    currentTheme,
    currentLanguage,
    selectedImage,
    setSelectedVariant,
    setSelectedImage,
  };
};

export default useProductDetail;