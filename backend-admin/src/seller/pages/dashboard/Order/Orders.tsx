import { Package, CheckCircle, XCircle, Truck, Clock, Info, X, QrCode } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import { DateTime } from 'luxon';
import { getProgressWidth, getStatusText } from '../../../utils/OrderUtils';
import { translations } from '../../../translations/OrderTranslate';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import useOrders from '../../../hooks/Orders/useOrders';

// Utility function for normalizing image URLs
const normalizeImageUrl = (item) => {
  const imageUrl = item.variant?.variant_image_url || item.product_image_url;
  if (!imageUrl) {
    return 'https://placehold.co/400x400?text=No+Image';
  }
  if (Array.isArray(imageUrl)) {
    return imageUrl[0] || 'https://placehold.co/400x400?text=No+Image';
  }
  if (typeof imageUrl === 'string') {
    // Split comma-separated string and take the first valid URL
    const urls = imageUrl.split(',').map(url => url.trim()).filter(url => url);
    return urls[0] || 'https://placehold.co/400x400?text=No+Image';
  }
  return 'https://placehold.co/400x400?text=No+Image';
};

// Utility function for consistent button styles
const getButtonStyles = (theme, color, disabled) => {
  const baseStyles =
    'flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 focus:ring-2 focus:ring-yellow-400';
  const colorStyles = {
    green: theme === 'dark' ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-green-500 text-white hover:bg-green-600',
    red: theme === 'dark' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-500 text-white hover:bg-red-600',
    yellow: 'bg-[#F47321] text-white hover:bg-[#D96218]',
    blue: theme === 'dark' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-blue-500 text-white hover:bg-blue-600',
  };
  return `${baseStyles} ${colorStyles[color]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

// Utility function for action buttons
const getActionButtons = (
  order,
  currentTheme,
  currentLanguage,
  buttonLoading,
  globalCooldown,
  setGlobalCooldown,
  setCooldownTime,
  handleUpdateStatus,
  handleGenerateAWB,
  setOrders,
  setButtonLoading
) => {
  const { status, pickup_method, id } = order;
  const normalizedStatus = status === 'pending' ? 'menunggu konfirmasi' : status;

  const buttonContent = (action, icon, text) => (
    buttonLoading[`${id}_${action}`] || (action === 'awb' && buttonLoading.awb) ? (
      <span className="flex items-center">
        <svg
          className="animate-spin h-4 w-4 mr-2 text-white"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        {translations[currentLanguage].processing}
      </span>
    ) : (
      <span className="flex items-center">
        {icon} {text}
      </span>
    )
  );

  const buttons = {
    diambil: {
      'menunggu konfirmasi': [
        {
          action: 'accept',
          icon: <CheckCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].accept,
          color: 'green',
          onClick: () =>
            handleUpdateStatus(
              id,
              'accept',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
        {
          action: 'cancel',
          icon: <XCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].cancel,
          color: 'red',
          onClick: () =>
            handleUpdateStatus(
              id,
              'cancel',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
      'diterima': [],
      'sedang di kemas': [
        {
          action: 'ready',
          icon: <Package size={16} className="mr-2" />,
          text: translations[currentLanguage].ready,
          color: 'yellow',
          onClick: () =>
            handleUpdateStatus(
              id,
              'ready',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
      'siap di ambil': [
        {
          action: 'complete',
          icon: <CheckCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].complete,
          color: 'green',
          onClick: () =>
            handleUpdateStatus(
              id,
              'complete',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
    },
    diantar: {
      'menunggu konfirmasi': [
        {
          action: 'accept',
          icon: <CheckCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].accept,
          color: 'green',
          onClick: () =>
            handleUpdateStatus(
              id,
              'accept',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
        {
          action: 'cancel',
          icon: <XCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].cancel,
          color: 'red',
          onClick: () =>
            handleUpdateStatus(
              id,
              'cancel',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
      'diterima': [],
      'sedang di kemas': [
        {
          action: 'awb',
          icon: <Truck size={16} className="mr-2" />,
          text: translations[currentLanguage].generateAWB,
          color: 'yellow',
          onClick: () => handleGenerateAWB([id]),
        },
        {
          action: 'ship',
          icon: <Truck size={16} className="mr-2" />,
          text: translations[currentLanguage].ship,
          color: 'blue',
          onClick: () =>
            handleUpdateStatus(
              id,
              'ship',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
      'sedang di antar': [
        {
          action: 'complete',
          icon: <CheckCircle size={16} className="mr-2" />,
          text: translations[currentLanguage].complete,
          color: 'green',
          onClick: () =>
            handleUpdateStatus(
              id,
              'complete',
              setOrders,
              setButtonLoading,
              setGlobalCooldown,
              setCooldownTime,
              null,
              currentLanguage
            ),
        },
      ],
    },
  };

  return (
    buttons[pickup_method]?.[normalizedStatus]?.map((btn) => (
      <button
        key={btn.action}
        onClick={btn.onClick}
        disabled={buttonLoading[`${id}_${btn.action}`] || (btn.action === 'awb' && buttonLoading.awb) || globalCooldown}
        className={getButtonStyles(
          currentTheme,
          btn.color,
          buttonLoading[`${id}_${btn.action}`] || (btn.action === 'awb' && buttonLoading.awb) || globalCooldown
        )}
        aria-label={btn.text}
      >
        {buttonContent(btn.action, btn.icon, btn.text)}
      </button>
    )) || null
  );
};

// OrderCard Component
const OrderCard = ({ order, currentTheme, currentLanguage, buttonLoading, globalCooldown, setGlobalCooldown, setCooldownTime, handleUpdateStatus, handleGenerateAWB, setOrders, setButtonLoading, setSelectedImage }) => {
  const formatPrice = (price) =>
    new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: currentLanguage === 'id' ? 'IDR' : 'USD',
      minimumFractionDigits: 0,
    }).format(price);

  return (
    <div
      className={`border rounded-lg p-6 hover:shadow-lg transition-all duration-200 ${
        currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
        <div className="flex-1 space-y-1">
          <div className="flex items-center justify-between">
            <p
              className={`font-semibold text-lg ${
                currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
              }`}
            >
              {translations[currentLanguage].orderId}: {order.id}
            </p>
            <span className="text-yellow-500 text-sm font-medium">
              {getStatusText(order.status, order.pickup_method, currentLanguage)}
            </span>
          </div>
          <p
            className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
          >
            {translations[currentLanguage].date}:{' '}
            {DateTime.fromISO(order.created_at)
              .setZone('Asia/Jakarta')
              .setLocale(currentLanguage)
              .toFormat('dd LLL yyyy HH:mm')}
          </p>
          <p
            className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
          >
            {translations[currentLanguage].method}:{' '}
            {order.pickup_method === 'diantar'
              ? translations[currentLanguage].delivery
              : translations[currentLanguage].pickup}
          </p>
          {order.buyer_info && (
            <p
              className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
            >
              {translations[currentLanguage].buyer}:{' '}
              {order.buyer_info.nama_penerima ||
                order.buyer_info.username ||
                translations[currentLanguage].unknown}
            </p>
          )}
          {order.buyer_full_address && (
            <p
              className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
            >
              {translations[currentLanguage].address}: {order.buyer_full_address}
            </p>
          )}
          {order.can_process && (
            <p
              className={`text-sm flex items-center ${
                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
              }`}
            >
              <Clock
                size={16}
                className={`mr-1 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`}
              />
              {translations[currentLanguage].confirmDeadline}
            </p>
          )}
        </div>
        <div className="mt-4 sm:mt-0 flex flex-wrap gap-2 justify-center">
          {order.can_process &&
            getActionButtons(
              order,
              currentTheme,
              currentLanguage,
              buttonLoading,
              globalCooldown,
              setGlobalCooldown,
              setCooldownTime,
              handleUpdateStatus,
              handleGenerateAWB,
              setOrders,
              setButtonLoading
            )}
          {['siap di ambil', 'dalam pengiriman', 'sedang di kemas'].includes(String(order.status || '').toLowerCase()) && (
            <button
              type="button"
              onClick={async () => {
                const qrToken = window.prompt('Masukkan Token QR Serah Terima dari Pembeli (opsional untuk Proof-of-Delivery):') || '';
                const proofUrl = window.prompt('Tempel URL Foto Bukti Serah Terima (opsional):') || '';
                try {
                  const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
                  const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';
                  const token = localStorage.getItem('seller_token') || localStorage.getItem('token') || '';
                  const res = await fetch(`${APP_URL}/seller/V1/order/orders/${order.id}/verify-pod`, {
                    method: 'POST',
                    headers: {
                      'x-api-key': API_KEY,
                      'Content-Type': 'application/json',
                      ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                      ...(qrToken.trim() ? { qr_token: qrToken.trim() } : {}),
                      ...(proofUrl.trim() ? { delivery_proof_url: proofUrl.trim() } : {}),
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.message || 'Gagal verifikasi POD');
                  showSuccess('Serah Terima / POD berhasil diverifikasi!');
                  setOrders((prev: any[]) => prev.map((o) => (o.id === order.id ? { ...o, status: 'diterima', pod_verified_at: new Date().toISOString() } : o)));
                } catch (err: any) {
                  showError(err.message);
                }
              }}
              className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#24333C] text-white hover:bg-[#1a252c]"
            >
              <QrCode size={15} /> Verifikasi QR / POD
            </button>
          )}
        </div>
      </div>
      <div className="mt-4">
        <p
          className={`font-semibold mb-2 ${
            currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-700'
          }`}
        >
          {translations[currentLanguage].orderItems}:
        </p>
        {Array.isArray(order.order_items) && order.order_items.length > 0 ? (
          <div className="space-y-4">
            {order.order_items.map((item) => {
              const productImage = normalizeImageUrl(item);
              const price = item.variant?.variant_final_price || item.price_per_item || 0;
              const discountedPrice = item.discount_percentage ? price * (1 - item.discount_percentage / 100) : price;
              const productName = item.product_name || translations[currentLanguage].productNotFound;
              const quantity = item.quantity || 1;
              const variantName = item.variant?.variant_name || null;

              return (
                <div
                  key={item.orderItemId}
                  className={`flex items-start gap-4 p-4 rounded-lg ${
                    currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}
                >
                  <img
                    src={productImage}
                    alt={productName}
                    className={`w-16 h-16 rounded-md object-cover cursor-pointer transition-all duration-200 hover:scale-105 ${
                      currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'
                    }`}
                    onError={(e) => (e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image')}
                    onClick={() =>
                      setSelectedImage({
                        url: productImage,
                        title: `${productName}${variantName ? ` (${variantName})` : ''}`,
                      })
                    }
                    loading="lazy"
                  />
                  <div className="flex-1">
                    <p
                      className={`font-semibold text-sm ${
                        currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                      }`}
                    >
                      {productName}
                      {variantName ? ` (${variantName})` : ''}
                    </p>
                    <p
                      className={`text-sm ${
                        currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}
                    >
                      {translations[currentLanguage].quantity}:{' '}
                      {quantity} x {formatPrice(discountedPrice)}
                    </p>
                    {item.discount_percentage > 0 && (
                      <p className="text-green-500 text-sm">
                        {translations[currentLanguage].discount}: {item.discount_percentage}%
                      </p>
                    )}
                  </div>
                  <p
                    className={`font-semibold text-sm ${
                      currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                    }`}
                  >
                    {formatPrice(discountedPrice * quantity)}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p
            className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
          >
            {translations[currentLanguage].noOrderItems}
          </p>
        )}
      </div>
      <div className="mt-4 flex justify-between items-center">
        <p
          className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}
        >
          {translations[currentLanguage].deliveryFee}: {formatPrice(order.delivery_fee)}
        </p>
        <p
          className={`font-bold text-base ${
            currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
          }`}
        >
          {translations[currentLanguage].total}: {formatPrice(order.total_price)}
        </p>
      </div>
      <div className="mt-4">
        <div
          className={`flex items-center justify-between text-xs ${
            currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
          } mb-2`}
        >
          <span>{translations[currentLanguage].statusPending}</span>
          <span>{translations[currentLanguage].statusTextAccepted || 'Diterima'}</span>
          <span>{translations[currentLanguage].statusPacking}</span>
          <span>
            {order.pickup_method === 'diambil'
              ? translations[currentLanguage].statusReady
              : translations[currentLanguage].statusShipping}
          </span>
          <span>{translations[currentLanguage].statusDelivered}</span>
        </div>
        <div
          className={`w-full rounded-full h-2.5 ${
            currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
          }`}
        >
          <div
            className="bg-[#F47321] h-2.5 rounded-full transition-all duration-500"
            style={{ width: getProgressWidth(order.status, order.pickup_method) }}
          />
        </div>
      </div>
    </div>
  );
};

// No Orders Component
const NoOrders = ({ currentTheme, currentLanguage }) => (
  <div
    className={`flex flex-col items-center justify-center gap-4 rounded-lg shadow-sm border p-6 text-center min-h-[300px] ${
      currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
    }`}
  >
    <Package
      size={48}
      className={`mx-auto ${currentTheme === 'dark' ? 'text-gray-600' : 'text-gray-400'}`}
    />
    <p
      className={`text-lg font-semibold ${
        currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
      }`}
    >
      {translations[currentLanguage].noOrders}
    </p>
    <p
      className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
    >
      {translations[currentLanguage].noOrdersDescription}
    </p>
    <button
      onClick={() => window.location.reload()}
      className={getButtonStyles(currentTheme, 'yellow', false)}
      aria-label={translations[currentLanguage].reloadOrdersList}
      title={translations[currentLanguage].reloadOrdersList}
    >
      {translations[currentLanguage].reload}
    </button>
  </div>
);

// Error Component
const ErrorState = ({ error, currentTheme, currentLanguage }) => (
  <div
    className={`rounded-lg shadow-sm border p-6 text-center ${
      currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
    }`}
  >
    <p
      className={`text-red-500 font-semibold text-lg mb-2 ${
        currentTheme === 'dark' ? 'text-red-400' : 'text-red-500'
      }`}
    >
      {translations[currentLanguage].error}: {error}
    </p>
    <button
      onClick={() => window.location.reload()}
      className={getButtonStyles(currentTheme, 'yellow', false)}
      aria-label={translations[currentLanguage].tryAgain}
    >
      {translations[currentLanguage].tryAgain}
    </button>
  </div>
);

// Loading Component
const LoadingState = ({ currentTheme, currentLanguage, activeTab }) => (
  <div
    className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} px-4 sm:px-6 lg:px-8 py-6`}
  >
    <div className="max-w-7xl mx-auto">
      <div
        className={`shadow-sm rounded-lg ${
          currentTheme === 'dark' ? 'bg-gray-800' : 'bg-white'
        }`}
      >
        <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <h1
                className={`text-2xl sm:text-3xl font-bold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
                }`}
              >
                {translations[currentLanguage].manageOrders}
              </h1>
              <button
                className={`transition-all ${
                  currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}
                aria-label={translations[currentLanguage].infoAriaLabel}
                disabled
              >
                <Info className="h-5 w-5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === 'active'
                    ? 'bg-[#24333C] text-[#FFEEB3]'
                    : 'bg-[#F8FAFC] border border-[#DCE3E9] text-[#526470]'
                }`}
                aria-selected={activeTab === 'active'}
                role="tab"
                disabled
              >
                {translations[currentLanguage].orderList}
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === 'cancelled'
                    ? 'bg-[#24333C] text-[#FFEEB3]'
                    : 'bg-[#F8FAFC] border border-[#DCE3E9] text-[#526470]'
                }`}
                aria-selected={activeTab === 'cancelled'}
                role="tab"
                disabled
              >
                {translations[currentLanguage].cancelledOrders}
              </button>
              <button
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                  activeTab === 'completed'
                    ? 'bg-[#24333C] text-[#FFEEB3]'
                    : 'bg-[#F8FAFC] border border-[#DCE3E9] text-[#526470]'
                }`}
                aria-selected={activeTab === 'completed'}
                role="tab"
                disabled
              >
                {translations[currentLanguage].completedOrders}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <div className="space-y-6">
          {[...Array(3)].map((_, index) => (
            <div key={index}>
              <div
                className={`border rounded-lg p-6 animate-pulse ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <div
                        className={`h-5 w-1/3 rounded ${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                      ></div>
                      <div
                        className={`h-4 w-1/4 rounded ${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                      ></div>
                    </div>
                    <div
                      className={`h-4 w-1/2 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-4 w-1/3 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-4 w-3/4 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-4 w-1/2 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                  </div>
                  <div className="mt-4 sm:mt-0 flex gap-2">
                    <div
                      className={`h-10 w-24 rounded-lg ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-10 w-24 rounded-lg ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div
                    className={`h-4 w-1/4 rounded ${
                      currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                    }`}
                  ></div>
                  <div
                    className={`flex items-start gap-4 p-4 rounded-lg ${
                      currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                    }`}
                  >
                    <div
                      className={`w-16 h-16 rounded-md ${
                        currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div className="flex-1 space-y-2">
                      <div
                        className={`h-4 w-1/2 rounded ${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                      ></div>
                      <div
                        className={`h-4 w-3/4 rounded ${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                      ></div>
                      <div
                        className={`h-4 w-1/4 rounded ${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                        }`}
                      ></div>
                    </div>
                    <div
                      className={`h-4 w-1/4 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                  </div>
                </div>
                <div className="mt-4 flex justify-between">
                  <div
                    className={`h-4 w-1/4 rounded ${
                      currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                    }`}
                  ></div>
                  <div
                     className={`h-4 w-1/4 rounded ${
                      currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                    }`}
                  ></div>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between">
                    <div
                      className={`h-3 w-1/6 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-3 w-1/6 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-3 w-1/6 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                    <div
                      className={`h-3 w-1/6 rounded ${
                        currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                      }`}
                    ></div>
                  </div>
                  <div
                    className={`h-2.5 rounded-full mt-2 ${
                      currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'
                    }`}
                  ></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const Orders = () => {
  const {
    orders,
    setOrders,
    cancelledOrders,
    completedOrders,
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
    currentLanguage,
    activeTab,
    setActiveTab,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleGenerateAWB,
    handleUpdateStatus,
  } = useOrders();

  if (loading) return <LoadingState currentTheme={currentTheme} currentLanguage={currentLanguage} activeTab={activeTab} />;
  if (error) return <ErrorState error={error} currentTheme={currentTheme} currentLanguage={currentLanguage} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#DDE5EA]">
        <div>
          <span className="inline-flex items-center px-2.5 py-0.5 mb-2 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20">
            MANAJEMEN TOKO
          </span>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#24333C] tracking-tight">
              {translations[currentLanguage].manageOrders}
            </h1>
            <button
              onClick={() => setShowInfoModal(true)}
              className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
              aria-label={translations[currentLanguage].infoAriaLabel}
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 bg-white border border-[#DDE5EA] rounded-2xl p-1.5">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'active'
                ? 'bg-[#24333C] text-white'
                : 'text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC]'
            }`}
            aria-selected={activeTab === 'active'}
            role="tab"
          >
            {translations[currentLanguage].orderList}
          </button>
          <button
            onClick={() => setActiveTab('cancelled')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'cancelled'
                ? 'bg-[#24333C] text-white'
                : 'text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC]'
            }`}
            aria-selected={activeTab === 'cancelled'}
            role="tab"
          >
            {translations[currentLanguage].cancelledOrders}
          </button>
          <button
            onClick={() => setActiveTab('completed')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-[#24333C] text-white'
                : 'text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC]'
            }`}
            aria-selected={activeTab === 'completed'}
            role="tab"
          >
            {translations[currentLanguage].completedOrders}
          </button>
        </div>
      </div>

      <div className="w-full space-y-6">

        {/* Info Modal */}
        {showInfoModal && (
          <div
            className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 transition-opacity duration-300 ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            }`}
            ref={infoModalRef}
          >
            <div className="flex justify-between items-center mb-2">
              <h3
                className={`text-sm font-semibold ${
                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                }`}
              >
                {translations[currentLanguage].usageGuide}
              </h3>
              <button
                onClick={() => setShowInfoModal(false)}
                className={`p-1 ${
                  currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'
                }`}
                aria-label={translations[currentLanguage].close}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol
              className={`list-decimal pl-4 text-sm space-y-1 ${
                currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'
              }`}
            >
              {translations[currentLanguage].guideItems.map((item, index) => (
                <li key={index} className="flex items-center">
                  {item.includes('klik') ? (
                    <>
                      {item.split('klik')[0]}klik
                      {item.includes('terima') && <CheckCircle className="inline h-4 w-4 mx-1" />}
                      {item.includes('tolak') && <XCircle className="inline h-4 w-4 mx-1" />}
                      {item.includes('kirim') && <Truck className="inline h-4 w-4 mx-1" />}
                      {item.includes('siap') && <Package className="inline h-4 w-4 mx-1" />}
                      {item.split('klik')[1]}
                    </>
                  ) : (
                    item
                  )}
                </li>
              ))}
            </ol>
            <div
              className={`absolute -top-2 right-4 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
              }`}
            />
          </div>
        )}

        {/* Cooldown Message */}
        {globalCooldown && (
          <div
            className={`mb-4 p-4 rounded-lg shadow-sm border text-center text-sm flex items-center justify-center transition-all duration-300 ${
              currentTheme === 'dark'
                ? 'bg-yellow-900/50 border-yellow-700 text-yellow-200'
                : 'bg-yellow-100 border-yellow-200 text-yellow-700'
            } animate-pulse`}
          >
            <Clock size={16} className="mr-2" />
            {translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)}
          </div>
        )}

        {/* Orders List */}
        <div className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden">
          <div className="p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-[#24333C] mb-5">
              {activeTab === 'active'
                ? translations[currentLanguage].orderList
                : activeTab === 'cancelled'
                ? translations[currentLanguage].cancelledOrders
                : translations[currentLanguage].completedOrders}
            </h2>
            <div className="space-y-6">
              {(activeTab === 'active' ? orders : activeTab === 'cancelled' ? cancelledOrders : completedOrders).length === 0 ? (
                <NoOrders currentTheme={currentTheme} currentLanguage={currentLanguage} />
              ) : (
                (activeTab === 'active' ? orders : activeTab === 'cancelled' ? cancelledOrders : completedOrders).map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    currentTheme={currentTheme}
                    currentLanguage={currentLanguage}
                    buttonLoading={buttonLoading}
                    globalCooldown={globalCooldown}
                    setGlobalCooldown={setGlobalCooldown}
                    setCooldownTime={setCooldownTime}
                    handleUpdateStatus={handleUpdateStatus}
                    handleGenerateAWB={handleGenerateAWB}
                    setOrders={setOrders}
                    setButtonLoading={setButtonLoading}
                    setSelectedImage={setSelectedImage}
                  />
                ))
              )}
            </div>
          </div>
        </div>
        {selectedImage && (
          <ImagePopupZoom
            imageUrl={selectedImage.url}
            title={selectedImage.title}
            theme={currentTheme}
            onClose={() => setSelectedImage(null)}
          />
        )}
      </div>
    </div>
  );
};

export default Orders;