import React, { useState, useEffect, useCallback } from 'react';
import { FaBox, FaBoxOpen, FaSpinner } from 'react-icons/fa';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { useNavigate } from 'react-router-dom';
import SweetAlert from '../../../Ui/SweetAlert';
import { getCanceledOrders, getReceivedOrders, getOrderById } from '../../../api/CartGet';
import OrderItem from './OrderItem';
import { formatDate, formatPrice, getStatusText } from '../../../utils/StatusOrderUtils';

function RiwayatPesanan() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [historyTab, setHistoryTab] = useState('received');
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState({
    orderId: null,
    details: null,
    loading: false,
    alert: null,
  });

  const debounce = (func, delay) => {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func(...args), delay);
    };
  };

  const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await fn();
      } catch (err) {
        console.error(`Retry attempt ${attempt + 1}/${maxRetries} failed:`, err.message, err);
        if (attempt < maxRetries - 1) {
          const delay = baseDelay * Math.pow(2, attempt);
          console.log(`Waiting ${delay}ms before retrying...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
        } else {
          throw err;
        }
      }
    }
  };

  const showAlert = useCallback((type, title, message) => {
    setModalState((prev) => ({ ...prev, alert: { type, title, message } }));
  }, []);

  const clearAlert = useCallback(() => {
    setModalState((prev) => ({ ...prev, alert: null }));
  }, []);

  const loadOrders = useCallback(async () => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      showAlert('error', 'Gagal', 'Harap login untuk melihat pesanan.');
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      const response = await retryWithBackoff(() =>
        historyTab === 'received' ? getReceivedOrders() : getCanceledOrders()
      );
      const validOrders = (response.orders || []).filter((order) => {
        const isValid = order.id && Array.isArray(order.order_items) && typeof order.total_price === 'number';
        if (!isValid) {
          console.warn(`Filtered out invalid ${historyTab} order:`, order);
        }
        return isValid && (historyTab === 'received' ? order.status === 'diterima oleh pembeli' : order.status === 'dibatalkan');
      });
      setOrders(validOrders);
      if (validOrders.length === 0 && response.orders?.length > 0) {
        showAlert('warning', 'Peringatan', 'Beberapa pesanan tidak valid dan telah difilter. Silakan hubungi dukungan jika masalah berlanjut.');
      }
    } catch (err) {
      console.error(`Error fetching ${historyTab} orders:`, err.message, err);
      showAlert('error', 'Gagal', err.message || 'Gagal memuat riwayat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [historyTab, navigate, showAlert]);

  const debouncedLoadOrders = useCallback(debounce(loadOrders, 300), [loadOrders]);

  useEffect(() => {
    debouncedLoadOrders();
  }, [debouncedLoadOrders, historyTab]);

  const openOrderDetails = useCallback(
    async (orderId) => {
      console.log(`Opening details for orderId: ${orderId}`);
      setModalState((prev) => ({ ...prev, orderId, details: null, loading: true, alert: null }));
      try {
        const response = await retryWithBackoff(() => getOrderById(orderId));
        console.log(`Fetched order details for ${orderId}:`, response);
        const order = response.order;
        if (!order || !order.id || !Array.isArray(order.order_items)) {
          throw new Error(`Data pesanan tidak valid atau tidak ditemukan: ${JSON.stringify(response)}`);
        }
        setModalState((prev) => ({
          ...prev,
          details: order,
          loading: false,
        }));
      } catch (err) {
        console.error(`Error fetching order details for ${orderId}:`, err.message, err);
        showAlert('error', 'Gagal', err.message || 'Gagal memuat detail pesanan. Silakan coba lagi nanti.');
        setModalState((prev) => ({ ...prev, loading: false, orderId: null }));
      }
    },
    [showAlert]
  );

  const closeModal = useCallback(() => {
    console.log('Closing modal');
    setModalState((prev) => ({ ...prev, orderId: null, details: null, loading: false, alert: null }));
  }, []);

  return (
    <HelmetProvider>
      <Helmet>
        <title>Riwayat Pesanan - CIHUY STORE</title>
        <meta name="description" content="Lihat riwayat pesanan Anda di CIHUY STORE." />
      </Helmet>
      <div className="min-h-screen bg-gray-100 px-4 sm:px-6 md:px-8 py-6">
        {modalState.alert && (
          <SweetAlert
            icon={modalState.alert.type}
            title={modalState.alert.title}
            text={modalState.alert.message}
            confirmButtonText="OK"
            onClose={clearAlert}
          />
        )}

        <div className="flex mb-4 bg-white rounded-lg shadow-sm p-2 sticky top-16 z-20 backdrop-blur-sm">
          <button
            onClick={() => setHistoryTab('received')}
            className={`flex-1 py-2 text-sm font-poppins ${historyTab === 'received' ? 'text-yellow-500 border-b-2 border-yellow-500' : 'text-gray-500 hover:text-yellow-500 transition-colors'
              }`}
          >
            Diterima
          </button>
          <button
            onClick={() => setHistoryTab('canceled')}
            className={`flex-1 py-2 text-sm font-poppins ${historyTab === 'canceled' ? 'text-yellow-500 border-b-2 border-yellow-500' : 'text-gray-500 hover:text-yellow-500 transition-colors'
              }`}
          >
            Dibatalkan
          </button>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh]">
            <FaSpinner className="animate-spin text-yellow-500 text-4xl" aria-hidden="true" />
            <span className="mt-4 text-lg font-poppins text-yellow-600">Memuat Riwayat Pesanan...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
            <FaBoxOpen className="text-yellow-500 text-6xl mb-4" aria-hidden="true" />
            <h2 className="text-lg sm:text-xl font-poppins font-semibold text-gray-700">
              Tidak Ada Pesanan {historyTab === 'received' ? 'Diterima' : 'Dibatalkan'}
            </h2>
            <p className="text-sm sm:text-base text-gray-500 font-inter mt-2">
              Belanja sekarang untuk melihat pesanan di sini!
            </p>
            <button
              onClick={() => navigate('/home')}
              className="mt-4 bg-yellow-500 text-white font-poppins font-medium py-2 px-6 rounded-full hover:bg-yellow-600 transition-colors"
            >
              Belanja Sekarang
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
              const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

              return (
                <div
                  key={order.id}
                  className="mt-10 relative bg-white rounded-lg shadow-sm p-4 sm:p-6 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => openOrderDetails(order.id)}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <FaBox className="text-yellow-500 text-lg" aria-hidden="true" />
                      <span className="font-poppins text-sm font-medium text-gray-700">Order ID: {order.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-500 text-sm font-inter">
                        {getStatusText(order.status, order.pickup_method)}
                      </span>
                    </div>
                  </div>
                  {order.seller_full_address && (
                    <p className="text-sm font-poppins text-gray-600 mb-2">
                      Alamat Toko: {order.seller_full_address}
                    </p>
                  )}
                  {(order.order_items || []).map((item, index) => (
                    <OrderItem key={index} item={item} index={index} itemPrice={itemPrice} />
                  ))}
                  <div className="mt-3">
                    <p className="text-sm font-inter text-gray-600">
                      Biaya Pengiriman: Rp {formatPrice(order.delivery_fee || 0)}
                    </p>
                    <p className="text-sm font-inter font-bold text-gray-800">
                      Total: Rp {formatPrice(order.total_price || 0)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {modalState.orderId && (
          <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto">
              {modalState.loading ? (
                <div className="p-6 flex flex-col items-center">
                  <FaSpinner className="animate-spin text-yellow-500 text-4xl" aria-hidden="true" />
                  <span className="mt-4 text-lg font-poppins text-yellow-600">Memuat Detail...</span>
                </div>
              ) : modalState.details ? (
                <>
                  <div className="p-6">
                    <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">
                      Detail Pesanan (ID: {modalState.orderId})
                    </h2>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <h3 className="text-sm font-poppins text-gray-500">Tanggal</h3>
                          <p className="text-sm font-inter text-gray-800">{formatDate(modalState.details.created_at)}</p>
                        </div>
                        <div>
                          <h3 className="text-sm font-poppins text-gray-500">Status</h3>
                          <p className="text-sm font-inter text-gray-800">
                            {getStatusText(modalState.details.status, modalState.details.pickup_method)}
                          </p>
                        </div>
                        <div>
                          <h3 className="text-sm font-poppins text-gray-500">Toko</h3>
                          <p className="text-sm font-inter text-gray-800">
                            {modalState.details.seller_full_address?.split(',')[0] || 'AmbaShop'}
                          </p>
                        </div>
                        <div>
                          <h3 className="text-sm font-poppins text-gray-500">Metode</h3>
                          <p className="text-sm font-inter text-gray-800">
                            {modalState.details.pickup_method === 'diantar'
                              ? 'Pengiriman'
                              : modalState.details.pickup_method === 'diambil'
                                ? 'Ambil Sendiri'
                                : 'Tidak Diketahui'}
                          </p>
                        </div>
                        {modalState.details.status === 'diterima oleh pembeli' && modalState.details.confirm_deadline && (
                          <div>
                            <h3 className="text-sm font-poppins text-gray-500">Batas Konfirmasi</h3>
                            <p className="text-sm font-inter text-gray-800">
                              {formatDate(modalState.details.confirm_deadline)}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-base font-poppins text-gray-900 mb-2">Alamat Pengiriman</h3>
                        <p className="text-sm font-inter text-gray-800">
                          <span className="font-medium">Alamat:</span> {modalState.details.buyer_full_address || '-'}
                        </p>
                        <p className="text-sm font-inter text-gray-800 mt-1">
                          <span className="font-medium">Catatan:</span> {modalState.details.buyer_address?.notes || '-'}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-base font-poppins text-gray-900 mb-2">Item Pesanan</h3>
                        {(modalState.details.order_items || []).map((item, index) => (
                          <OrderItem
                            key={index}
                            item={item}
                            index={index}
                            itemPrice={
                              (modalState.details.total_price - (modalState.details.delivery_fee || 0)) /
                              (modalState.details.total_quantity || 1)
                            }
                          />
                        ))}
                      </div>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="text-base font-poppins text-gray-900 mb-2">Rincian Biaya</h3>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm font-inter text-gray-600">
                            <span>Total Produk</span>
                            <span>
                              Rp {formatPrice(modalState.details.total_price - (modalState.details.delivery_fee || 0))}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm font-inter text-gray-600">
                            <span>Biaya Pengiriman</span>
                            <span>Rp {formatPrice(modalState.details.delivery_fee || 0)}</span>
                          </div>
                          <div className="flex justify-between text-sm font-inter font-bold text-gray-800 pt-2 border-t">
                            <span>Total Pesanan</span>
                            <span>Rp {formatPrice(modalState.details.total_price || 0)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 border-t bg-white flex gap-3">
                    <button
                      onClick={closeModal}
                      className="flex-1 py-2 bg-gray-200 text-gray-700 font-poppins text-sm font-medium rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Tutup
                    </button>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center">
                  <p className="text-sm font-inter text-gray-800">Tidak ada data pesanan untuk ditampilkan.</p>
                  <button
                    onClick={closeModal}
                    className="mt-4 py-2 bg-gray-200 text-gray-700 font-poppins text-sm font-medium rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Tutup
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </HelmetProvider>
  );
}

export default RiwayatPesanan;
