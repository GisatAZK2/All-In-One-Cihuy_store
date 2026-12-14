import { DateTime } from 'luxon';
import { translations } from '../translations/FinanceTranslate';
import {
  getBalance as apiGetBalance,
  getTransactions as apiGetTransactions,
  getWithdrawals as apiGetWithdrawals,
  setPin as apiSetPin,
  withdrawBalance as apiWithdrawBalance,
  requestPin as apiRequestPin,
} from '../api/FinanceGet';

export const getThemeClasses = (theme, type) => {
  switch (type) {
    case 'background':
      return theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50';
    case 'card':
      return theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
    case 'text-primary':
      return theme === 'dark' ? 'text-gray-100' : 'text-gray-900';
    case 'text-secondary':
      return theme === 'dark' ? 'text-gray-300' : 'text-gray-600';
    case 'text-muted':
      return theme === 'dark' ? 'text-gray-400' : 'text-gray-500';
    case 'border':
      return theme === 'dark' ? 'border-gray-700' : 'border-gray-200';
    case 'button-primary':
      return theme === 'dark'
        ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500'
        : 'bg-yellow-500 text-white hover:bg-yellow-600';
    case 'button-secondary':
      return theme === 'dark'
        ? 'bg-gray-600 text-gray-200 hover:bg-gray-700'
        : 'bg-gray-300 text-gray-800 hover:bg-gray-400';
    case 'button-withdraw':
      return theme === 'dark'
        ? 'bg-green-400 text-gray-900 hover:bg-green-500'
        : 'bg-green-500 text-white hover:bg-green-600';
    case 'modal':
      return theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-200' : 'bg-white border-gray-300 text-gray-900';
    case 'spinner':
      return theme === 'dark' ? 'border-yellow-400 border-t-yellow-100' : 'border-blue-600 border-t-blue-200';
    default:
      return '';
  }
};

export const fetchSettings = () => {
  return {
    theme: localStorage.getItem('theme') || 'light',
    language: localStorage.getItem('language') || 'id',
  };
};

export const updateSettings = (settings) => {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(settings.theme);
};

export const formatDate = (dateString, language = 'id') => {
  if (!dateString) return translations[language].noData;
  return DateTime.fromISO(dateString, { zone: 'Asia/Jakarta' }).toLocaleString(
    DateTime.DATETIME_MED_WITH_SECONDS,
    { locale: language === 'id' ? 'id-ID' : 'en-US' }
  );
};

export const formatCurrency = (amount, language = 'id') => {
  if (!amount && amount !== 0) return translations[language].noData;
  const numericAmount = parseFloat(amount);
  if (isNaN(numericAmount)) return translations[language].noData;
  return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(numericAmount);
};

export const fetchFinanceData = async (
  setBalance,
  setTransactions,
  setWithdrawals,
  setLoading,
  showError,
  language,
  sellerId
) => {
  setLoading(true);
  try {
    const [balanceData, transactionsData, withdrawalsData] = await Promise.all([
      apiGetBalance(),
      apiGetTransactions(),
      apiGetWithdrawals(),
    ]);
    setBalance(balanceData?.balance || {});
    setTransactions(transactionsData?.transactions || []);
    setWithdrawals(withdrawalsData?.withdrawals || []);
  } catch (err) {
    const errorMessage = err.message || translations[language].errorGeneric;
    showError(translations[language].error, errorMessage);
    throw new Error(errorMessage);
  } finally {
    setLoading(false);
  }
};

export const handlePinSubmit = async (
  e,
  oldPin,
  newPin,
  setPin,
  setOldPin,
  setShowPinModal,
  setFieldErrors,
  showSuccess,
  showError,
  language,
  sellerId,
  setIsSettingPin
) => {
  e.preventDefault();
  setIsSettingPin(true);
  const errors: Record<string, any> = {};
  if (!oldPin) {
    errors.oldPin = translations[language].requiredField;
  } else if (!/^\d{4,6}$/.test(oldPin)) {
    errors.oldPin = translations[language].invalidPin;
  }
  if (!newPin) {
    errors.pin = translations[language].requiredField;
  } else if (!/^\d{4,6}$/.test(newPin)) {
    errors.pin = translations[language].invalidPin;
  }
  if (Object.keys(errors).length > 0) {
    setFieldErrors(errors);
    setIsSettingPin(false);
    return;
  }
  try {
    await apiSetPin(sellerId, { old_pin: oldPin, new_pin: newPin });
    showSuccess(
      translations[language].successTitle,
      translations[language].successPinSet
    );
    setPin('');
    setOldPin('');
    setShowPinModal(false);
    setFieldErrors({});
  } catch (err) {
    showError(
      translations[language].error,
      err.message || translations[language].errorGeneric
    );
  } finally {
    setIsSettingPin(false);
  }
};

export const handleRequestPin = async (
  sellerId,
  showSuccess,
  showError,
  language,
  setIsViewingPin
) => {
  setIsViewingPin(true);
  try {
    await apiRequestPin(sellerId);
    showSuccess(
      translations[language].successTitle,
      translations[language].successPinRequest
    );
  } catch (err) {
    showError(
      translations[language].error,
      err.message || translations[language].errorGeneric
    );
  } finally {
    setIsViewingPin(false);
  }
};

export const handleWithdrawSubmit = async (
  e,
  withdrawForm,
  setWithdrawals,
  setBalance,
  setWithdrawForm,
  setShowWithdrawModal,
  setFieldErrors,
  showConfirm,
  showSuccess,
  showError,
  formatCurrency,
  language,
  sellerId,
  setIsWithdrawing
) => {
  e.preventDefault();
  setIsWithdrawing(true);
  const errors: Record<string, any> = {};
  const rawAmount = withdrawForm.amount.replace(/[^0-9.]/g, '');
  const amount = parseFloat(rawAmount);

  if (!withdrawForm.amount || isNaN(amount) || amount <= 0) {
    errors.amount = translations[language].invalidAmount;
  } else if (amount < 10000) {
    errors.amount = translations[language].invalidAmount + ' (Minimum Rp 10.000)';
  }
  if (!withdrawForm.bankCode) {
    errors.bankCode = translations[language].requiredField;
  }
  if (!withdrawForm.accountNumber) {
    errors.accountNumber = translations[language].requiredField;
  }
  if (!withdrawForm.accountHolderName) {
    errors.accountHolderName = translations[language].requiredField;
  }
  if (!/^\d{4,6}$/.test(withdrawForm.pin)) {
    errors.pin = translations[language].invalidPin;
  }
  if (!sellerId) {
    errors.sellerId = translations[language].errorNoSellerId;
  }
  if (Object.keys(errors).length > 0) {
    setFieldErrors(errors);
    setIsWithdrawing(false);
    return;
  }

  showConfirm(
    translations[language].confirmWithdrawTitle,
    translations[language].confirmWithdrawMessage.replace(
      '{amount}',
      formatCurrency(amount, language)
    ),
    async () => {
      try {
        const withdrawal = await apiWithdrawBalance({
          seller_id: sellerId,
          amount: amount,
          bankCode: withdrawForm.bankCode,
          accountNumber: withdrawForm.accountNumber,
          accountHolderName: withdrawForm.accountHolderName,
          pin: withdrawForm.pin,
        });
        setWithdrawals((prev) => [withdrawal, ...prev]);
        setBalance((prev) => ({
          ...prev,
          withdrawable: prev.withdrawable - amount,
        }));
        showSuccess(
          translations[language].successTitle,
          translations[language].successWithdraw.replace(
            '{amount}',
            formatCurrency(amount, language)
          )
        );
        setWithdrawForm({
          amount: '',
          bankCode: '',
          accountNumber: '',
          accountHolderName: '',
          pin: '',
        });
        setShowWithdrawModal(false);
        setFieldErrors({});
      } catch (err) {
        showError(
          translations[language].error,
          err.message || translations[language].errorGeneric
        );
      } finally {
        setIsWithdrawing(false);
      }
    }
  );
};