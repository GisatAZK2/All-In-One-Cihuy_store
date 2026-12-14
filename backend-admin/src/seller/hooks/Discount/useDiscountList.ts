import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStoreDiscounts, deleteStoreDiscount, getDiscountDetails, duplicateStoreDiscount } from '../../api/EventsGet';
import { showSuccess, showError, showConfirmDelete } from '../../ui/SwetAlert'; 
import {
  setTheme,
  setLanguage,
  validateDuplicateForm,
} from '../../utils/DiscountUtils';
import { translations } from '../../translations/DiscountTranslate';

const useEvents = () => {
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState<any>({});
  const [dropdownOpen, setDropdownOpen] = useState<any>(null);
  const [duplicateModalOpen, setDuplicateModalOpen] = useState<any>(null);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [duplicateFormData, setDuplicateFormData] = useState({
    newName: '',
    newStartTime: '',
    newEndTime: '',
    timezone: 'Asia/Jakarta',
  });
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [globalCooldown, setGlobalCooldown] = useState(false);
  const [cooldownTime, setCooldownTime] = useState(0);
  const infoModalRef = useRef<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    setTheme(currentTheme, setCurrentTheme);
    setLanguage(currentLanguage, setCurrentLanguage);

    const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
    if (!hasSeenModal) {
      setShowInfoModal(true);
      localStorage.setItem('hasSeenInfoModal', 'true');
    }

    const savedCooldown = localStorage.getItem('eventsCooldown');
    if (savedCooldown) {
      const { globalCooldown, cooldownTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = cooldownTime - elapsed;

      if (remainingTime > 0 && globalCooldown) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('eventsCooldown');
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
      localStorage.setItem('eventsCooldown', JSON.stringify(cooldownData));
    } else {
      localStorage.removeItem('eventsCooldown');
    }
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    let interval;
    if (globalCooldown && cooldownTime > 0) {
      interval = setInterval(() => {
        setCooldownTime((prev) => {
          const newTime = prev - 1;
          if (newTime <= 0) {
            setGlobalCooldown(false);
            setCooldownTime(0);
            return 0;
          }
          return newTime;
        });
      }, 1000);
    }
    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [globalCooldown, cooldownTime]);

  const loadDiscounts = async () => {
    setLoading(true);
    try {
      const response = await getStoreDiscounts();
      const discountsData = response.data || [];
      const detailedDiscounts = await Promise.all(
        discountsData.map(async (discount) => {
          setDetailLoading((prev) => ({ ...prev, [discount.id]: true }));
          const details = await getDiscountDetails(discount.id);
          setDetailLoading((prev) => ({ ...prev, [discount.id]: false }));
          return { ...discount, items: details?.items || [] };
        })
      );
      setDiscounts(detailedDiscounts);
    } catch (err) {
      showError(
        translations[currentLanguage].errorTitle,
        err.message || translations[currentLanguage].errorLoadDiscounts
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDiscounts();
  }, [currentLanguage]);

  const handleDelete = async (discountId, productId = null, variantId = null) => {
    if (globalCooldown) {
      showError(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)
      );
      return;
    }

    const actionText = productId && variantId
      ? `${translations[currentLanguage].delete} ${translations[currentLanguage].varied} ${variantId}`
      : productId
      ? `${translations[currentLanguage].delete} ${translations[currentLanguage].varied} ${productId}`
      : translations[currentLanguage].deleteEntireDiscount.toLowerCase();

    try {
      const result = await showConfirmDelete(
        translations[currentLanguage].confirmDeleteTitle,
        translations[currentLanguage].confirmDeleteText.replace('{actionText}', actionText),
        translations[currentLanguage].confirmButton,
        translations[currentLanguage].cancel
      );

      if (!result) {
        showError(
          translations[currentLanguage].errorTitle,
          translations[currentLanguage].errorConfirmDialog
        );
        return;
      }

      if (result.isConfirmed) {
        setGlobalCooldown(true);
        setCooldownTime(11);
        try {
          await deleteStoreDiscount(discountId, productId, variantId);
          await loadDiscounts();
          showSuccess(
            translations[currentLanguage].successTitle,
            translations[currentLanguage].successDelete.replace('{actionText}', actionText)
          );
        } catch (err) {
          setGlobalCooldown(false);
          setCooldownTime(0);
          showError(
            translations[currentLanguage].errorTitle,
            err.message || translations[currentLanguage].errorDelete.replace('{actionText}', actionText)
          );
        }
      }
    } catch (err) {
      showError(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].errorConfirmDialog
      );
    }
  };

  const toggleDropdown = (discountId) => {
    setDropdownOpen((prev) => (prev === discountId ? null : discountId));
  };

  const openDuplicateModal = (discountId, currentName) => {
    setDuplicateModalOpen(discountId);
    setDuplicateFormData({
      newName: currentName,
      newStartTime: '',
      newEndTime: '',
      timezone: 'Asia/Jakarta',
    });
  };

  const closeDuplicateModal = () => {
    setDuplicateModalOpen(null);
    setDuplicateFormData({
      newName: '',
      newStartTime: '',
      newEndTime: '',
      timezone: 'Asia/Jakarta',
    });
  };

  const handleDuplicateInputChange = (e) => {
    const { name, value } = e.target;
    setDuplicateFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleDuplicateSubmit = async (discountId) => {
    if (globalCooldown) {
      showError(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)
      );
      return;
    }

    const validationError = validateDuplicateForm(duplicateFormData, currentLanguage);
    if (validationError) {
      showError(translations[currentLanguage].errorTitle, validationError);
      return;
    }

    setGlobalCooldown(true);
    setCooldownTime(11);
    try {
      const response = await duplicateStoreDiscount(discountId, duplicateFormData);
      const newDiscount = response.store_discount;
      const details = await getDiscountDetails(newDiscount.id);
      setDiscounts((prev) => [...prev, { ...newDiscount, items: details?.items || [] }]);
      showSuccess(
        translations[currentLanguage].successTitle,
        translations[currentLanguage].successDuplicate
      );
      closeDuplicateModal();
    } catch (err) {
      setGlobalCooldown(false);
      setCooldownTime(0);
      showError(
        translations[currentLanguage].errorTitle,
        err.message || translations[currentLanguage].errorDuplicate
      );
    }
  };

  return {
    discounts,
    loading,
    detailLoading,
    dropdownOpen,
    duplicateModalOpen,
    showInfoModal,
    setShowInfoModal,
    duplicateFormData,
    currentTheme,
    currentLanguage,
    globalCooldown,
    cooldownTime,
    infoModalRef,
    loadDiscounts,
    handleDelete,
    toggleDropdown,
    openDuplicateModal,
    closeDuplicateModal,
    handleDuplicateInputChange,
    handleDuplicateSubmit,
  };
};

export default useEvents;