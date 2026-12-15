import { useState, useEffect, useRef, useMemo } from 'react';
import { fetchReviews, fetchSettings, handleReply } from '../../utils/ReviewProductUtils';
import { showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/ReviewProductTranslate';

const useReviews = () => {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<any>({});
  const [submittingReply, setSubmittingReply] = useState<any>({});
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [selectedProduct, setSelectedProduct] = useState('all');
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const infoModalRef = useRef<any>(null);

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
        localStorage.setItem('theme', settingsData.theme || 'light');
        await fetchReviews(setReviews, settingsData.language);
      } catch (err) {
        showError(translations[settingsData.language || 'id'].error, err.message);
      } finally {
        setLoading(false);
      }
    };
    initialize();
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

  const openImageModal = (imageUrl, title) => {
    setSelectedImage({ url: imageUrl, title });
  };

  const uniqueProducts = useMemo(() => {
    // Get all product names that have at least one unreplied review
    const unrepliedProductNames = new Set<any>(
      reviews
        .filter((review) => review.rating_replies.length === 0)
        .map((review) => review.product_snapshot?.product_name)
        .filter(Boolean)
    );
    return ['all', ...unrepliedProductNames];
  }, [reviews]);

  const filteredReviews = useMemo(
    () => {
      const unreplied = reviews.filter((review) => review.rating_replies.length === 0);
      return selectedProduct === 'all'
        ? unreplied
        : unreplied.filter((review) => review.product_snapshot?.product_name === selectedProduct);
    },
    [reviews, selectedProduct]
  );

  return {
    reviews,
    loading,
    replyText,
    setReplyText,
    submittingReply,
    setSubmittingReply,
    showInfoModal,
    setShowInfoModal,
    selectedImage,
    setSelectedImage,
    selectedProduct,
    setSelectedProduct,
    currentTheme,
    currentLanguage,
    infoModalRef,
    uniqueProducts,
    filteredReviews,
    openImageModal,
    setReviews,
  };
};

export default useReviews;