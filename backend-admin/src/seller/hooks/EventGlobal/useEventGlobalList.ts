import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { showError } from '../../ui/SwetAlert';
import {
  fetchEventGlobalData,
  getProductNames,
  getDiscountPercentage,
} from '../../utils/EventGlobalUtils';
import { translations } from '../../translations/EventGlobalTranslate';

const useEventGlobalList = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState<any>({});
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [errorMessage, setErrorMessage] = useState<any>(null);
  const [productData, setProductData] = useState<any>({});
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const navigate = useNavigate();
  const infoModalRef = useRef<any>(null);
  const currentSellerId = localStorage.getItem('seller_id');

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    const language = localStorage.getItem('language') || 'id';
    setCurrentTheme(theme);
    setCurrentLanguage(language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);

    const hasSeenModal = localStorage.getItem('hasSeenEventGlobalModal');
    if (!hasSeenModal) {
      setShowInfoModal(true);
      localStorage.setItem('hasSeenEventGlobalModal', 'true');
    }

    fetchEventGlobalData(
      setEvents,
      setLoading,
      setDetailLoading,
      (title, message) => {
        setErrorMessage(message);
        showError(title, message);
      },
      language
    );
  }, [currentLanguage]);

  useEffect(() => {
    const fetchProductData = async () => {
      const newProductData: Record<string, any> = {};
      for (const event of events) {
        if (!productData[event.id]) {
          setDetailLoading((prev) => ({ ...prev, [event.id]: true }));
          try {
            const [names, discounts] = await Promise.all([
              getProductNames(event.id, currentLanguage, currentSellerId),
              getDiscountPercentage(event.id, currentLanguage),
            ]);
            newProductData[event.id] = { names, discounts };
          } catch (err) {
            newProductData[event.id] = {
              names: translations[currentLanguage].noData,
              discounts: translations[currentLanguage].noData,
            };
          } finally {
            setDetailLoading((prev) => ({ ...prev, [event.id]: false }));
          }
        }
      }
      setProductData((prev) => ({ ...prev, ...newProductData }));
    };

    if (events.length > 0) {
      fetchProductData();
    }
  }, [events, currentLanguage, currentSellerId]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoModalRef.current && !infoModalRef.current.contains(event.target)) {
        setShowInfoModal(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRefresh = () => {
    setErrorMessage(null);
    setProductData({});
    fetchEventGlobalData(
      setEvents,
      setLoading,
      setDetailLoading,
      (title, message) => {
        setErrorMessage(message);
        showError(title, message);
      },
      currentLanguage
    );
  };

  const handleCardClick = (eventId) => {
    navigate(`/detail-event-global/${eventId}`);
  };

  const handleImageClick = (imageUrl, eventTitle) => {
    setSelectedImage({ url: imageUrl, title: eventTitle });
  };

  return {
    events,
    loading,
    detailLoading,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    errorMessage,
    productData,
    selectedImage,
    setSelectedImage,
    navigate,
    infoModalRef,
    currentSellerId,
    handleRefresh,
    handleCardClick,
    handleImageClick,
  };
};

export default useEventGlobalList;