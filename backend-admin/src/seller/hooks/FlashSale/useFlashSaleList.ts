import { useState, useEffect, useRef } from 'react';
import { fetchFlashSaleData } from '../../utils/FlashSaleUtils';
import { showError } from '../../ui/SwetAlert';

const useFlashSale = () => {
  const [flashSales, setFlashSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState<any>({});
  const [dropdownOpen, setDropdownOpen] = useState<any>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [error, setError] = useState<any>(null);
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    const theme = localStorage.getItem('theme') || 'light';
    const language = localStorage.getItem('language') || 'id';
    setCurrentTheme(theme);
    setCurrentLanguage(language);
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);

    const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
    if (!hasSeenModal) {
      setShowInfoModal(true);
      localStorage.setItem('hasSeenInfoModal', 'true');
    }

    fetchFlashSaleData(
      setFlashSales,
      setLoading,
      setDetailLoading,
      (message) => {
        setError(message);
        showError(message, currentLanguage);
      },
      currentLanguage
    );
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

  const toggleDropdown = (flashSaleId) => {
    setDropdownOpen((prev) => (prev === flashSaleId ? null : flashSaleId));
  };

  return {
    flashSales,
    setFlashSales,
    loading,
    detailLoading,
    dropdownOpen,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    error,
    infoModalRef,
    toggleDropdown,
  };
};

export default useFlashSale;