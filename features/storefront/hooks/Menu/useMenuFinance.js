import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { checkPin, changePin, requestPin, getTransactions, getBalance } from '../../api/FinanceGet';
import { formatCurrency, formatDate, formatSource } from '../../utils/Menu/MenuFinanceUtils';

export const useMenuFinance = () => {
  const navigate = useNavigate();
  const [userId] = useState(localStorage.getItem('userId'));
  const [hasPin, setHasPin] = useState(null);
  const [pinData, setPinData] = useState({ oldPin: '', newPin: '' });
  const [balance, setBalance] = useState({ total: 0, pending: 0, withdrawable: 0, hasPin: null });
  const [bankDetails, setBankDetails] = useState({
    account_holder_name: '',
    account_number: '',
    bank_code: '',
  });
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSettingPin, setIsSettingPin] = useState(false);
  const [isViewingPin, setIsViewingPin] = useState(false);

  useEffect(() => {
    if (!userId || localStorage.getItem('isLoggedIn') !== 'true') {
      setError('Silakan login terlebih dahulu.');
      navigate('/login');
      return;
    }

    const fetchFinancialData = async () => {
      setIsLoading(true);
      try {
        const pinStatus = await checkPin(userId);
        setHasPin(pinStatus.hasPin);

        const balanceData = await getBalance(userId);
        setBalance({
          total: balanceData.balance?.total || 0,
          pending: balanceData.balance?.pending || 0,
          withdrawable: balanceData.balance?.withdrawable || 0,
          hasPin: pinStatus.hasPin,
        });
        setBankDetails({
          account_holder_name: balanceData.balance?.account_holder_name || '',
          account_number: balanceData.balance?.account_number || '',
          bank_code: balanceData.balance?.bank_code || '',
        });

        const transactionData = await getTransactions(userId);
        setTransactions(transactionData.transactions || []);
      } catch (err) {
        setError(err.message || 'Gagal memuat data keuangan.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFinancialData();
  }, [userId, navigate]);

  const handleSetOrChangePin = async (e) => {
    e.preventDefault();
    const { oldPin, newPin } = pinData;

    if (!newPin || newPin.length < 4 || newPin.length > 6 || !/^\d+$/.test(newPin)) {
      setFieldErrors({ ...fieldErrors, newPin: 'PIN baru harus 4-6 digit angka.' });
      return;
    }
    if (hasPin && !oldPin) {
      setFieldErrors({ ...fieldErrors, oldPin: 'PIN lama diperlukan untuk mengubah PIN.' });
      return;
    }

    setIsSettingPin(true);
    setFieldErrors({});
    try {
      await changePin(userId, { old_pin: hasPin ? oldPin : undefined, new_pin: newPin });
      Swal.fire({
        icon: 'success',
        title: hasPin ? 'PIN Berhasil Diubah' : 'PIN Berhasil Diset',
        text: hasPin ? 'PIN Anda telah berhasil diubah.' : 'PIN Anda telah berhasil diatur.',
        confirmButtonText: 'OK',
        timer: 2000,
      });
      setPinData({ oldPin: '', newPin: '' });
      setHasPin(true);
      setShowPinModal(false);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.message || 'Gagal mengatur atau mengubah PIN. Silakan coba lagi.',
        confirmButtonText: 'OK',
      });
    } finally {
      setIsSettingPin(false);
    }
  };

  const handleRequestPin = async () => {
    setIsViewingPin(true);
    setFieldErrors({});
    try {
      await requestPin(userId);
      Swal.fire({
        icon: 'success',
        title: 'PIN Dikirim',
        text: 'PIN telah dikirim ke email Anda.',
        confirmButtonText: 'OK',
        timer: 2000,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.message || 'Gagal meminta PIN. Silakan coba lagi.',
        confirmButtonText: 'OK',
      });
    } finally {
      setIsViewingPin(false);
    }
  };

  const handlePinInputChange = (e) => {
    const { name, value } = e.target;
    setPinData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  };

  return {
    error,
    isLoading,
    balance,
    bankDetails,
    transactions,
    showPinModal,
    pinData,
    fieldErrors,
    isSettingPin,
    isViewingPin,
    setShowPinModal,
    handleSetOrChangePin,
    handleRequestPin,
    handlePinInputChange,
    formatCurrency,
    formatDate,
    formatSource,
  };
};