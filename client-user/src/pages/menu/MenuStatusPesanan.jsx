import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { FaBox, FaBoxOpen, FaSpinner } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom'; 
import SweetAlert from '../../Ui/SweetAlert';
import ErrorBoundary from '../content/StatusPesanan/ErrorBoundary';
import OrderItem from '../content/StatusPesanan/OrderItem';
import ChatModal from '../content/StatusPesanan/ChatModal';
import { useStatusPesanan } from '../../hooks/Menu/useMenuStatusPesanan';
import { formatDate, formatPrice, getStatusText, getProgressWidth } from '../../utils/Menu/MenustatusPesananUtils';
import OrderSectionTabs from '../content/StatusPesanan/OrderSectionTabs';
import OrderListControls from '../../components/shared/OrderListControls';
import Pagination from '../../components/shared/Pagination';
import { useOrderListControls } from '../../hooks/Menu/useOrderListControls';

const StatusPesanan = () => {
  const navigate = useNavigate();
  const {
    orders,
    loading,
    modalState,
    buttonLoading,
    deletingOrderId,
    countdown,
    setModalState,
    openChatModal,
    handleConfirmReceipt,
    initiateDelete,
    cancelDelete,
  } = useStatusPesanan();
  const orderList = useOrderListControls(orders);
  const statusOptions = [...new Set(orders.map((order) => order.status).filter(Boolean))].map((status) => ({
    value: status,
    label: getStatusText(status),
  }));


  return (
    <HelmetProvider>
      <Helmet>
        <title>Status Pesanan - CIHUY STORE</title>
        <meta name="description" content="Pantau status pesanan Anda di CIHUY STORE." />
      </Helmet>
      <ErrorBoundary>
        <div className="min-h-screen bg-[#FFFDF7] px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-5xl mx-auto">
          {modalState.alert && (
            <SweetAlert
              icon={modalState.alert.type}
              title={modalState.alert.title}
              text={modalState.alert.message}
              confirmButtonText="OK"
              onClose={() => setModalState((prev) => ({ ...prev, alert: null }))}
            />
          )}
          <OrderSectionTabs />
          {!loading && orders.length > 0 ? <OrderListControls query={orderList.query} onQueryChange={orderList.setQuery} filter={orderList.filter} onFilterChange={orderList.setFilter} filterOptions={statusOptions} resultCount={orderList.filteredOrders.length} /> : null}
          {loading ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] bg-white border border-[#DDE5EA] rounded-2xl">
              <FaSpinner className="animate-spin text-[#F47321] text-3xl" aria-hidden="true" />
              <span className="mt-3 text-xs font-bold text-[#526470]">Memuat Pesanan...</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] text-center bg-white border border-[#DDE5EA] rounded-2xl p-8">
              <FaBoxOpen className="text-[#F47321] text-4xl mb-3" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-[#24333C]">Tidak Ada Pesanan</h2>
              <p className="text-xs text-[#526470] mt-1">Mulai belanja produk UMKM sekarang!</p>
              <button
                onClick={() => navigate('/home')}
                className="mt-4 bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold py-2.5 px-5 rounded-xl transition-colors cursor-pointer"
              >
                Belanja Sekarang
              </button>
            </div>
          ) : orderList.filteredOrders.length === 0 ? (
            <div className="mt-5 rounded-xl border border-[#DDE5EA] bg-white px-5 py-10 text-center">
              <h2 className="font-bold text-[#24333C]">Pesanan tidak ditemukan</h2>
              <p className="mt-1 text-sm text-[#526470]">Ubah kata pencarian atau filter status.</p>
              <button type="button" onClick={orderList.clear} className="mt-3 min-h-10 rounded-lg border border-[#24333C] px-4 text-sm font-bold text-[#24333C]">Hapus pencarian dan filter</button>
            </div>
          ) : (
            <>
            <div className="mt-5 space-y-4">
              {orderList.pageOrders.some((order) => order.status === 'pending') && (
                <div>
                  <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Pembayaran Tertunda</h2>
                  {orderList.pageOrders
                    .filter((order) => order.status === 'pending')
                    .map((order) => {
                      const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
                      const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

                      return (
                        <div
                          key={order.id}
                          className="relative bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex justify-between mb-3">
                            <div className="flex gap-2 items-center">
                              <FaBox className="text-yellow-500" aria-hidden="true" />
                              <span className="font-poppins text-sm text-gray-700">Order ID: {order.id}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-inter text-yellow-600">
                                {getStatusText(order.status, order.pickup_method)}
                              </span>
                            </div>
                          </div>
                          {order.seller_full_address && (
                            <p className="text-sm font-poppins text-gray-600 mb-2">
                              Alamat Toko: {order.seller_full_address || 'Toko Tidak Diketahui'}
                            </p>
                          )}
                          {(order.order_items || []).map((item, index) => (
                            <OrderItem key={item.orderItemId || index} item={item} index={index} itemPrice={itemPrice} />
                          ))}
                          <div className="mt-3">
                            <p className="text-sm font-inter text-gray-600">
                              Biaya Pengiriman: Rp {formatPrice(order.delivery_fee || 0)}
                            </p>
                            <p className="text-sm font-inter font-bold text-gray-800">
                              Total: Rp {formatPrice(order.total_price || 0)}
                            </p>
                          </div>
                          <div className="mt-3 flex gap-3 flex-wrap">
                            <button type="button" onClick={() => navigate(`/pesanan/${order.id}`, { state: { from: '/StatusPesanan' } })} className="min-h-10 rounded-lg border border-[#DDE5EA] px-4 text-xs font-bold text-[#24333C] hover:bg-[#F5F7F8]">Detail pesanan</button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openChatModal(order.id);
                              }}
                              disabled={buttonLoading[order.id + '_chat']}
                              className={`py-2 px-3 bg-[#24333C] text-[#FFEEB3] text-xs font-bold rounded-[8px] hover:bg-[#1B272E] transition-colors cursor-pointer ${
                                buttonLoading[order.id + '_chat'] ? 'opacity-50 cursor-not-allowed' : ''
                              }`}
                              style={{ minWidth: '120px' }}
                            >
                              {buttonLoading[order.id + '_chat'] ? 'Memuat...' : 'Chat Seller'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
              <div>
                <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Pesanan Lainnya</h2>
                {orderList.pageOrders
                  .filter((order) => order.status !== 'pending')
                  .map((order) => {
                    const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
                    const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

                    return (
                      <div
                        key={order.id}
                        className={`relative bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow ${
                          deletingOrderId === order.id ? 'filter' : ''
                        }`}
                      >
                        {deletingOrderId === order.id && countdown !== null && (
                          <div className="absolute inset-0 bg-gray-200 bg-opacity-75 flex flex-col items-center justify-center rounded-lg z-10">
                            <div className="bg-white p-4 rounded-lg text-center">
                              <p className="text-lg font-poppins font-semibold text-gray-900">
                                Menghapus Pesanan dalam {countdown} detik
                              </p>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cancelDelete();
                                }}
                                className="mt-2 py-1 px-4 bg-red-500 text-white font-poppins rounded-lg hover:bg-red-600 transition-colors"
                              >
                                Batalkan
                              </button>
                            </div>
                          </div>
                        )}
                        <div className="flex justify-between mb-3">
                          <div className="flex gap-2 items-center">
                            <FaBox className="text-yellow-500" aria-hidden="true" />
                            <span className="font-poppins text-sm text-gray-700">Order ID: {order.id}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-inter text-yellow-600">
                              {getStatusText(order.status, order.pickup_method)}
                            </span>
                            {order.is_rated && (
                              <span className="text-sm font-inter text-green-600">(Sudah Dirating)</span>
                            )}
                          </div>
                        </div>
                        {order.seller_full_address && (
                          <p className="text-sm font-poppins text-gray-600 mb-2">
                            Alamat Toko: {order.seller_full_address || 'Toko Tidak Diketahui'}
                          </p>
                        )}
                        {(order.order_items || []).map((item, index) => (
                          <OrderItem key={item.orderItemId || index} item={item} index={index} itemPrice={itemPrice} />
                        ))}
                        <div className="mt-3">
                          <p className="text-sm font-inter text-gray-600">
                            Biaya Pengiriman: Rp {formatPrice(order.delivery_fee || 0)}
                          </p>
                          <p className="text-sm font-inter font-bold text-gray-800">
                            Total: Rp {formatPrice(order.total_price || 0)}
                          </p>
                        </div>
                        <div className="mt-3 flex gap-3 flex-wrap">
                          <button type="button" onClick={() => navigate(`/pesanan/${order.id}`, { state: { from: '/StatusPesanan' } })} className="min-h-10 rounded-lg border border-[#DDE5EA] px-4 text-xs font-bold text-[#24333C] hover:bg-[#F5F7F8]">Detail pesanan</button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              openChatModal(order.id);
                            }}
                            disabled={buttonLoading[order.id + '_chat']}
                            className={`py-2 px-3 bg-[#24333C] text-[#FFEEB3] text-xs font-bold rounded-[8px] hover:bg-[#1B272E] transition-colors cursor-pointer ${
                              buttonLoading[order.id + '_chat'] ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                            style={{ minWidth: '120px' }}
                          >
                            {buttonLoading[order.id + '_chat'] ? 'Memuat...' : 'Chat Seller'}
                          </button>
                          {['diterima', 'Diterima'].includes(order.status) && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleConfirmReceipt(order.id);
                              }}
                              disabled={buttonLoading[order.id + '_confirm']}
                              className={`py-2 bg-green-500 text-white font-poppins rounded-lg hover:bg-green-600 transition-colors ${
                                buttonLoading[order.id + '_confirm'] ? 'opacity-50 cursor-not-allowed' : ''
                              }`}
                              style={{ minWidth: '120px' }}
                            >
                              {buttonLoading[order.id + '_confirm'] ? 'Mengonfirmasi...' : 'Konfirmasi Penerimaan'}
                            </button>
                          )}
                          {order.status === 'diterima oleh pembeli' && (
                            <>
                              {!order.is_rated && !order.order_items.every((item) => item.hasRated) && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/pesanan/${order.id}`, { state: { from: '/StatusPesanan' } });
                                  }}
                                  disabled={buttonLoading[order.id + '_rating']}
                                  className={`py-2 px-3 bg-[#F47321] text-white text-xs font-bold rounded-[8px] hover:bg-[#D96218] transition-colors cursor-pointer ${
                                    buttonLoading[order.id + '_rating'] ? 'opacity-50 cursor-not-allowed' : ''
                                  }`}
                                  style={{ minWidth: '120px' }}
                                >
                                  {buttonLoading[order.id + '_rating'] ? 'Memproses...' : 'Berikan Rating'}
                                </button>
                              )}
                              {order.is_rated && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    initiateDelete(order.id);
                                  }}
                                  disabled={buttonLoading[order.id + '_delete']}
                                  className={`py-2 bg-red-500 text-white font-poppins rounded-lg hover:bg-red-600 transition-colors ${
                                    buttonLoading[order.id + '_delete'] ? 'opacity-50 cursor-not-allowed' : ''
                                  }`}
                                  style={{ minWidth: '120px' }}
                                >
                                  {buttonLoading[order.id + '_delete'] ? 'Menghapus...' : 'Hapus Pesanan'}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                        {!['sedang di antar', 'siap di ambil', 'diterima', 'diterima oleh pembeli'].includes(
                          order.status
                        ) && (
                          <div className="mt-3">
                            <div className="flex justify-between text-xs font-inter text-gray-500 mb-2">
                              <span>Menunggu</span>
                              <span>Dikemas</span>
                              <span>{order.pickup_method === 'diambil' ? 'Siap Diambil' : 'Diantar'}</span>
                              <span>Diterima</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-[#F47321] h-2 rounded-full transition-all duration-300"
                                style={{ width: getProgressWidth(order.status) }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
            <Pagination currentPage={orderList.currentPage} totalPages={orderList.totalPages} onPageChange={orderList.setPage} ariaLabel="Halaman status pesanan" />
            </>
          )}
          {modalState.showChat && modalState.chatId && (
            <ChatModal
              isOpen={modalState.showChat}
              onClose={() =>
                setModalState((prev) => ({
                  ...prev,
                  showChat: false,
                  chatId: null,
                  sellerId: null,
                  storeName: null,
                  storeImage: null,
                }))
              }
              chatId={modalState.chatId}
              sellerId={modalState.sellerId}
              storeName={modalState.storeName}
              storeImage={modalState.storeImage}
              userId={localStorage.getItem('userId')}
              showAlert={(type, title, message) => setModalState((prev) => ({ ...prev, alert: { type, title, message } }))}
            />
          )}
        </div>
        </div>
      </ErrorBoundary>
    </HelmetProvider>
  );
};

export default StatusPesanan;
