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
      return 'bg-[#F47321] text-white hover:bg-[#D96218]';
    case 'button-secondary':
      return 'bg-white border border-[#DCE3E9] text-[#24333C] hover:border-[#24333C]';
    case 'button-withdraw':
      return 'bg-[#0D7A52] text-white hover:bg-[#095C3E]';
    case 'modal':
      return 'bg-white border-[#DCE3E9] text-[#24333C]';
    case 'spinner':
      return 'border-[#DCE3E9] border-t-[#F47321]';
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