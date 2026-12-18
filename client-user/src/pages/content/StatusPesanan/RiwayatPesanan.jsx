import React, { useState, useEffect, useCallback } from 'react';
import { FaBox, FaBoxOpen, FaSpinner } from 'react-icons/fa';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { useNavigate } from 'react-router-dom';
import SweetAlert from '../../../Ui/SweetAlert';
import { getCanceledOrders, getReceivedOrders } from '../../../api/CartGet';
import OrderItem from './OrderItem';
import { formatDate, formatPrice, getStatusText } from '../../../utils/StatusOrderUtils';
import OrderSectionTabs from './OrderSectionTabs';
import ChatModal from './ChatModal';
import { getChatList, sendMessage } from '../../../api/ChatGet';
import OrderListControls from '../../../components/shared/OrderListControls';
import Pagination from '../../../components/shared/Pagination';
import { useOrderListControls } from '../../../hooks/Menu/useOrderListControls';

function RiwayatPesanan() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [historyTab, setHistoryTab] = useState('received');
  const [loading, setLoading] = useState(true);
  const [chatState, setChatState] = useState(null);
  const [chatLoadingOrder, setChatLoadingOrder] = useState(null);
  const [modalState, setModalState] = useState({
    alert: null,
  });
  const orderList = useOrderListControls(orders, { filterMode: 'period' });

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

  const handleChatSeller = async (order) => {
    if (!localStorage.getItem('userId')) {
      navigate('/login');
      return;
    }
    if (window.matchMedia('(max-width: 767px)').matches) {
      navigate(`/chat?order=${encodeURIComponent(order.id)}`);
      return;
    }

    setChatLoadingOrder(order.id);
    try {
      const message = await sendMessage({ sender_type: 'user', body: String(order.id), type: 'order' });
      const response = await getChatList();
      const chats = Array.isArray(response) ? response : response?.chats || [];
      const chat = chats.find((item) => item.id === message.chat_id);
      setChatState({
        id: message.chat_id,
        seller_id: order.seller_id,
        store_name: chat?.store_name || order.seller_full_address?.split(',')[0] || 'Penjual',
        store_image_url: chat?.store_image_url || '/placeholder-store.png',
      });
    } catch (error) {
      showAlert('error', 'Gagal', error.message || 'Gagal memulai chat dengan penjual.');
    } finally {
      setChatLoadingOrder(null);
    }
  };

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

  return (
    <HelmetProvider>
      <Helmet>
        <title>Riwayat Pesanan - CIHUY STORE</title>
        <meta name="description" content="Lihat riwayat pesanan Anda di CIHUY STORE." />
      </Helmet>
      <div className="min-h-screen bg-[#FFFDF7] text-[#24333C] px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-5xl mx-auto space-y-5">
          {modalState.alert && (
            <SweetAlert
              icon={modalState.alert.type}
              title={modalState.alert.title}
              text={modalState.alert.message}
              confirmButtonText="OK"
              onClose={clearAlert}
            />
          )}

          <OrderSectionTabs />
          <div className="flex bg-white border border-[#DCE3E9] rounded-xl p-1.5 gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryTab('received')}
              className={`flex-1 py-2 text-xs font-bold rounded-[8px] transition-colors cursor-pointer ${
                historyTab === 'received'
                  ? 'bg-[#24333C] text-[#FFEEB3]'
                  : 'text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC]'
              }`}
            >
              Diterima
            </button>
            <button
              type="button"
              onClick={() => setHistoryTab('canceled')}
              className={`flex-1 py-2 text-xs font-bold rounded-[8px] transition-colors cursor-pointer ${
                historyTab === 'canceled'
                  ? 'bg-[#24333C] text-[#FFEEB3]'
                  : 'text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC]'
              }`}
            >
              Dibatalkan
            </button>
          </div>

          {!loading && orders.length > 0 ? <OrderListControls
            query={orderList.query}
            onQueryChange={orderList.setQuery}
            filter={orderList.filter}
            onFilterChange={orderList.setFilter}
            filterLabel="Periode"
            filterOptions={[
              { value: 'last30', label: '30 hari terakhir' },
              { value: 'days31to90', label: '31–90 hari' },
              { value: 'older90', label: 'Lebih dari 90 hari' },
            ]}
            resultCount={orderList.filteredOrders.length}
          /> : null}

          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[45vh]">
              <FaSpinner className="animate-spin text-[#F47321] text-3xl" aria-hidden="true" />
              <span className="mt-3 text-sm font-bold text-[#526470]">Memuat Riwayat Pesanan...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl flex flex-col items-center justify-center py-14 px-6 text-center">
              <FaBoxOpen className="text-[#F47321] text-5xl mb-4" aria-hidden="true" />
              <h2 className="text-lg font-extrabold text-[#24333C]">
                Tidak Ada Pesanan {historyTab === 'received' ? 'Diterima' : 'Dibatalkan'}
              </h2>
              <p className="text-sm text-[#526470] mt-1">
                Belanja produk UMKM lokal sekarang untuk melihat riwayat pesanan di sini.
              </p>
              <button
                type="button"
                onClick={() => navigate('/home?sort=Semua')}
                className="mt-4 bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold py-2.5 px-6 rounded-[8px] transition-colors cursor-pointer"
              >
                Belanja Sekarang
              </button>
            </div>
          ) : orderList.filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-[#DDE5EA] bg-white px-5 py-10 text-center">
              <h2 className="font-bold text-[#24333C]">Pesanan tidak ditemukan</h2>
              <p className="mt-1 text-sm text-[#526470]">Ubah kata pencarian atau periode.</p>
              <button type="button" onClick={orderList.clear} className="mt-3 min-h-10 rounded-lg border border-[#24333C] px-4 text-sm font-bold text-[#24333C]">Hapus pencarian dan filter</button>
            </div>
          ) : (
            <>
            <div className="space-y-4">
              {orderList.pageOrders.map((order) => {
                const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
                const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

                return (
                  <div
                    key={order.id}
                    className="bg-white border border-[#DCE3E9] rounded-2xl p-4 sm:p-5 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#DCE3E9]">
                      <div className="flex items-center gap-2">
                        <FaBox className="text-[#F47321] text-base" aria-hidden="true" />
                        <span className="text-xs font-bold text-[#24333C]">Order #{String(order.id).slice(0, 8)}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[#24333C] text-[11px] font-bold">
                        {getStatusText(order.status, order.pickup_method)}
                      </span>
                    </div>
                    {order.seller_full_address && (
                      <p className="text-xs text-[#526470] mb-2">
                        Alamat Toko: {order.seller_full_address}
                      </p>
                    )}
                    {(order.order_items || []).map((item, index) => (
                      <OrderItem key={index} item={item} index={index} itemPrice={itemPrice} />
                    ))}
                    <div className="mt-3 pt-3 border-t border-[#DCE3E9] flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-[#526470]">
                        Biaya Pengiriman: Rp {formatPrice(order.delivery_fee || 0)}
                      </p>
                      <p className="text-sm font-extrabold text-[#F47321]">
                        Total: Rp {formatPrice(order.total_price || 0)}
                      </p>
                    </div>
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/pesanan/${order.id}`, { state: { from: '/RiwayatPesanan' } })}
                        className="inline-flex min-h-10 items-center rounded-lg border border-[#DCE3E9] px-4 text-xs font-bold text-[#24333C] hover:bg-[#F5F7F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
                      >
                        Detail pesanan
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleChatSeller(order);
                        }}
                        disabled={chatLoadingOrder === order.id}
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#24333C] px-4 text-xs font-bold text-white transition-colors hover:bg-[#1B272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
                      >
                        {chatLoadingOrder === order.id ? 'Membuka chat...' : 'Chat Seller'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <Pagination currentPage={orderList.currentPage} totalPages={orderList.totalPages} onPageChange={orderList.setPage} ariaLabel="Halaman riwayat pesanan" />
            </>
          )}

          {chatState && (
            <ChatModal
              isOpen
              onClose={() => setChatState(null)}
              chatId={chatState.id}
              sellerId={chatState.seller_id}
              storeName={chatState.store_name}
              storeImage={chatState.store_image_url}
              userId={localStorage.getItem('userId')}
              showAlert={showAlert}
            />
          )}
        </div>
      </div>
    </HelmetProvider>
  );
}

export default RiwayatPesanan;
