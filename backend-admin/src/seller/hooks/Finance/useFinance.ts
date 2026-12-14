import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchSettings, updateSettings, fetchFinanceData } from '../../utils/FinanceUtils';
import { showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/FinanceTranslate';

const useFinance = () => {
  const [currentLanguage, setCurrentLanguage] = useState(fetchSettings().language || 'id');
  const [currentTheme, setCurrentTheme] = useState(fetchSettings().theme || 'light');
  const [balance, setBalance] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pin, setPin] = useState('');
  const [oldPin, setOldPin] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawForm, setWithdrawForm] = useState({
    amount: '',
    bankCode: '',
    accountNumber: '',
    accountHolderName: '',
    pin: '',
  });
  const [fieldErrors, setFieldErrors] = useState<any>({});
  const [error, setError] = useState<any>(null);
  const [sellerId, setSellerId] = useState('');
  const [isSettingPin, setIsSettingPin] = useState(false);
  const [isViewingPin, setIsViewingPin] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    try {
      const cookieValue = document.cookie
        .split('; ')
        .find((row) => row.startsWith('seller_info='))
        ?.split('=')[1];
      const parsed = cookieValue ? JSON.parse(decodeURIComponent(cookieValue)) : null;
      const resolvedId = parsed?.id || parsed?.seller_id || localStorage.getItem('seller_id');
      if (!resolvedId) {
        throw new Error('Seller ID not found in cookie or session');
      }
      setSellerId(resolvedId);
    } catch (err) {
      setError(translations[currentLanguage].errorNoSellerId);
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    }
  }, [currentLanguage, navigate]);

  useEffect(() => {
    if (sellerId) {
      fetchFinanceData(
        setBalance,
        setTransactions,
        setWithdrawals,
        setLoading,
        (message) => {
          setError(message);
          showError(message, currentLanguage);
          if (message.includes('Unauthorized') || message.includes('Seller not found')) {
            setTimeout(() => {
              navigate('/login');
            }, 2000);
          }
        },
        currentLanguage,
        sellerId
      );
    } else {
      setError(translations[currentLanguage].errorNoSellerId);
      setLoading(false);
    }
  }, [currentLanguage, sellerId, navigate]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setWithdrawForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  return {
    currentLanguage,
    setCurrentLanguage,
    currentTheme,
    setCurrentTheme,
    balance,
    setBalance,
    transactions,
    setTransactions,
    withdrawals,
    setWithdrawals,
    loading,
    pin,
    setPin,
    oldPin,
    setOldPin,
    showPinModal,
    setShowPinModal,
    showWithdrawModal,
    setShowWithdrawModal,
    withdrawForm,
    setWithdrawForm,
    fieldErrors,
    setFieldErrors,
    error,
    handleInputChange,
    sellerId,
    isSettingPin,
    setIsSettingPin,
    isViewingPin,
    setIsViewingPin,
    isWithdrawing,
    setIsWithdrawing,
  };
};

export default useFinance;