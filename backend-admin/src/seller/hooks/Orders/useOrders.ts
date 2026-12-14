import { useState, useEffect, useRef } from 'react';
import { fetchOrders, handleUpdateStatus } from '../../utils/OrderUtils';
import { generateAWB, getCancelledOrders, getCompletedOrders } from '../../api/OrdersGet';
import { showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/OrderTranslate';

const useOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [cancelledOrders, setCancelledOrders] = useState<any[]>([]);
  const [completedOrders, setCompletedOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [buttonLoading, setButtonLoading] = useState<any>({});
  const [globalCooldown, setGlobalCooldown] = useState(false);
  const [cooldownTime, setCooldownTime] = useState(0);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [activeTab, setActiveTab] = useState('active');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const infoModalRef = useRef<any>(null);

  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        const hasSeenModal = localStorage.getItem('hasSeenInfoModal');
        if (!hasSeenModal) {
          setShowInfoModal(true);
          localStorage.setItem('hasSeenInfoModal', 'true');
        }

        const orderData = await fetchOrders(
          setOrders,
          setCurrentTheme,
          setCurrentLanguage,
          setGlobalCooldown,
          setCooldownTime,
          setCompletedOrders
        );
        const cancelledData = await getCancelledOrders();
        setCancelledOrders(cancelledData);

        setCurrentTheme(orderData.theme || 'light');
        setCurrentLanguage(orderData.language || 'id');
        localStorage.setItem('theme', orderData.theme || 'light');
      } catch (err) {
        setError(
          translations[currentLanguage][
            err.message.includes('401')
              ? 'errorMustLogin'
              : err.message.includes('500')
              ? 'errorServer'
              : 'errorGeneric'
          ] || err.message
        );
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

  useEffect(() => {
    if (globalCooldown && cooldownTime > 0) {
      localStorage.setItem(
        'orderCooldown',
        JSON.stringify({ globalCooldown, cooldownTime, cooldownStartTime: Date.now() })
      );
    } else {
      localStorage.removeItem('orderCooldown');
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

  const handleGenerateAWB = async (orderIds) => {
    try {
      setButtonLoading((prev) => ({ ...prev, awb: true }));
      setGlobalCooldown(true);
      setCooldownTime(11);

      const blob = await generateAWB(orderIds);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `AWB_${orderIds.join('_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      showSuccess(translations[currentLanguage].successGenerateAWB);
    } catch (error) {
      setGlobalCooldown(false);
      setCooldownTime(0);
      showError(
        translations[currentLanguage].errorGenerateAWB,
        error.message.includes('400')
          ? translations[currentLanguage].errorGenerateAWBInvalid
          : error.message.includes('401')
          ? translations[currentLanguage].errorMustLogin
          : error.message.includes('404')
          ? translations[currentLanguage].errorGenerateAWBNotFound
          : error.message.includes('500')
          ? translations[currentLanguage].errorServer
          : error.message
      );
    } finally {
      setButtonLoading((prev) => ({ ...prev, awb: false }));
    }
  };

  return {
    orders,
    setOrders,
    cancelledOrders,
    setCancelledOrders,
    completedOrders,
    setCompletedOrders,
    loading,
    error,
    buttonLoading,
    setButtonLoading,
    globalCooldown,
    setGlobalCooldown,
    cooldownTime,
    setCooldownTime,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    setCurrentTheme,
    currentLanguage,
    setCurrentLanguage,
    activeTab,
    setActiveTab,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleGenerateAWB,
    handleUpdateStatus,
  };
};

export default useOrders;