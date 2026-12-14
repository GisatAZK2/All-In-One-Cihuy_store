import { getSellerOrders, updateOrderStatus, getCancelledOrders, getCompletedOrders } from '../api/OrdersGet';
import { showSuccess, showError } from '../ui/SwetAlert';
import { translations } from '../translations/OrderTranslate';

export const fetchOrders = async (
  setOrders,
  setCurrentTheme,
  setCurrentLanguage,
  setGlobalCooldown,
  setCooldownTime,
  setCompletedOrders
) => {
  try {
    const data = await getSellerOrders();
    setOrders(data);
    const completedData = await getCompletedOrders();
    setCompletedOrders(completedData);
    const savedCooldown = localStorage.getItem('orderCooldown');
    if (savedCooldown) {
      const { globalCooldown, cooldownTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = cooldownTime - elapsed;

      if (remainingTime > 0 && globalCooldown) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('orderCooldown');
      }
    }
    return { theme: localStorage.getItem('theme') || 'light', language: localStorage.getItem('language') || 'id' };
  } catch (err) {
    throw new Error(
      err.message.includes('401')
        ? translations[localStorage.getItem('language') || 'id'].errorMustLogin
        : err.message.includes('500')
        ? translations[localStorage.getItem('language') || 'id'].errorServer
        : err.message
    );
  }
};

export const handleUpdateStatus = async (
  orderId,
  action,
  setOrders,
  setButtonLoading,
  setGlobalCooldown,
  setCooldownTime,
  barcodeId = null,
  currentLanguage,
  awbNumber = null
) => {
  setButtonLoading((prev) => ({ ...prev, [`${orderId}_${action}`]: true }));
  setGlobalCooldown(true);
  setCooldownTime(11);

  let countdownInterval;
  try {
    const body: Record<string, any> = { action };
    if (barcodeId) body.barcodeId = barcodeId;
    if (awbNumber) body.awb_number = awbNumber;
    const updatedOrder = await updateOrderStatus(orderId, action, body);
    setOrders((prevOrders) =>
      prevOrders.map((order) => (order.id === updatedOrder.id ? { ...order, ...updatedOrder } : order))
    );

    let countdown = 11;
    const successMessage = translations[currentLanguage].successMessage
      .replace('{status}', getStatusText(updatedOrder.status, updatedOrder.pickup_method, currentLanguage))
      .replace('{countdown}', `<b id="countdown">${countdown}</b>`);

    showSuccess(
      translations[currentLanguage].successTitle,
      successMessage,
      () => {
        if (countdownInterval) {
          clearInterval(countdownInterval);
        }
        document.body.focus();
      }
    );

    const countdownElement = document.getElementById('countdown');
    if (countdownElement) {
      countdownInterval = setInterval(() => {
        countdown -= 1;
        countdownElement.textContent = String(countdown);
        if (countdown <= 0) {
          clearInterval(countdownInterval);
        }
      }, 1000);
    }
  } catch (err) {
    setGlobalCooldown(false);
    setCooldownTime(0);
    if (countdownInterval) {
      clearInterval(countdownInterval);
    }
    showError(
      translations[currentLanguage].error,
      err.message.includes('400')
        ? translations[currentLanguage].errorUpdateInvalid
        : err.message.includes('401')
        ? translations[currentLanguage].errorUpdateUnauthorized
        : err.message.includes('404')
        ? translations[currentLanguage].errorUpdateNotFound
        : err.message.includes('500')
        ? translations[currentLanguage].errorServer
        : err.message,
      () => {
        document.body.focus();
      }
    );
  } finally {
    setButtonLoading((prev) => ({ ...prev, [`${orderId}_${action}`]: false }));
  }
};

export const getProgressWidth = (status, pickupMethod) => {
  switch (status) {
    case 'pending':
    case 'menunggu konfirmasi':
      return '0%';
    case 'diterima':
      return '100%';
    case 'sedang di kemas':
      return '33%';
    case 'sedang di antar':
    case 'siap di ambil':
      return '66%';
    case 'diterima oleh pembeli':
      return '100%';
    default:
      return '0%';
  }
};

export const getStatusText = (status, pickupMethod, currentLanguage) => {
  const isPickup = pickupMethod === 'diambil';
  switch (status) {
    case 'pending':
    case 'menunggu konfirmasi':
      return translations[currentLanguage].statusTextPending || 'Menunggu Konfirmasi';
    case 'diterima':
      return translations[currentLanguage].statusTextAccepted || 'Diterima';
    case 'sedang di kemas':
      return translations[currentLanguage].statusTextPacking || 'Sedang Dikemas';
    case 'sedang di antar':
      return isPickup ? translations[currentLanguage].statusTextReady || 'Siap Diambil' : translations[currentLanguage].statusTextShipping || 'Sedang Diantar';
    case 'siap di ambil':
      return translations[currentLanguage].statusTextReady || 'Siap Diambil';
    case 'diterima oleh pembeli':
      return translations[currentLanguage].statusTextDelivered || 'Diterima oleh Pembeli';
    case 'dibatalkan':
      return translations[currentLanguage].statusTextCancelled || 'Dibatalkan';
    default:
      return translations[currentLanguage].statusTextNone || 'Tidak Diketahui';
  }
};