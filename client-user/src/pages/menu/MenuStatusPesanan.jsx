import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { motion } from 'framer-motion';
import { FaBox, FaBoxOpen, FaSpinner } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom'; 
import SweetAlert from '../../Ui/SweetAlert';
import ErrorBoundary from '../content/StatusPesanan/ErrorBoundary';
import OrderItem from '../content/StatusPesanan/OrderItem';
import RatingItem from '../content/StatusPesanan/RatingItem';
import ChatModal from '../content/StatusPesanan/ChatModal';
import { useStatusPesanan } from '../../hooks/Menu/useMenuStatusPesanan';
import { formatDate, formatPrice, getStatusText, getProgressWidth, slugify } from '../../utils/Menu/MenustatusPesananUtils';

const StatusPesanan = () => {
  const navigate = useNavigate();
  const {
    orders,
    loading,
    modalState,
    ratingState,
    buttonLoading,
    deletingOrderId,
    countdown,
    setModalState,
    openOrderDetails,
    openChatModal,
    closeModal,
    handleRatingChange,
    handleImageUpload,
    handleSubmitRating,
    handleConfirmReceipt,
    initiateDelete,
    cancelDelete,
  } = useStatusPesanan();

  const renderOrderDetailsModal = () => {
    if (!modalState.orderId || modalState.alert || modalState.showChat) return null;

    return (
      <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="bg-white rounded-lg max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto"
        >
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
                        {modalState.details.is_rated && <span className="text-green-600"> (Sudah Dirating)</span>}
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
                    {modalState.details.status === 'diterima oleh pembeli' && modalState.details.rating_deadline && (
                      <div>
                        <h3 className="text-sm font-poppins text-gray-500">Batas Rating</h3>
                        <p className="text-sm font-inter text-gray-800">
                          {formatDate(modalState.details.rating_deadline)}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-base font-poppins text-gray-900 mb-2">Alamat Pengiriman</h3>
                    <p className="text-sm font-inter text-gray-800">
                      <span className="font-medium">Alamat:</span> {modalState.details.buyer_full_address || 'Tidak Diketahui'}
                    </p>
                    {modalState.details.buyer_address?.notes && (
                      <p className="text-sm font-inter text-gray-800 mt-1">
                        <span className="font-medium">Catatan:</span> {modalState.details.buyer_address.notes}
                      </p>
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-poppins text-gray-900 mb-2">Item Pesanan</h3>
                    {Array.isArray(modalState.details.order_items) && modalState.details.order_items.length > 0 ? (
                      modalState.details.order_items.map((item, index) => (
                        <div key={item.orderItemId || index} className="flex flex-col gap-2 border-b pb-4 mb-4">
                          <OrderItem
                            item={item}
                            index={index}
                            itemPrice={item.price_per_item || 0}
                          />
                          <button
                            onClick={() => navigate(`/detail/produk/${slugify(item.product_name)}/${item.product_id}`)}
                            className="self-end py-1 px-4 bg-blue-500 text-white font-poppins rounded-lg hover:bg-blue-600 transition-colors text-sm"
                          >
                            Beli Lagi
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm font-inter text-gray-600">Tidak ada item pesanan.</p>
                    )}
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-base font-poppins text-gray-900 mb-2">Rincian Biaya</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm font-inter text-gray-600">
                        <span>Total Produk</span>
                        <span>Rp {formatPrice(modalState.details.total_price - (modalState.details.delivery_fee || 0))}</span>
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
                  <div className="bg-[#FFFDF7] border border-[#FFEEB3] p-4 rounded-lg space-y-2">
                    <h3 className="text-sm font-poppins font-semibold text-[#24333C]">
                      QR Serah Terima & Perlindungan Escrow
                    </h3>
                    <p className="text-xs text-gray-600">
                      Status Escrow: <strong>{modalState.details.escrow_status || 'held'}</strong>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('token') || '';
                            const apiKey = import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY || '';
                            const res = await fetch(`/order/orders/${modalState.details.id}/pickup-qr`, {
                              headers: {
                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                ...(apiKey ? { 'x-api-key': apiKey } : {}),
                              },
                              credentials: 'include',
                            });
                            const data = await res.json();
                            if (data?.qr_data_url) {
                              setModalState((prev) => ({
                                ...prev,
                                details: { ...prev.details, qr_data_url: data.qr_data_url, pickup_qr_token: data.pickup_qr_token },
                              }));
                            }
                          } catch {
                            // ignore
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-[#24333C] hover:bg-[#1B272E] text-white text-xs font-bold cursor-pointer"
                      >
                        Tampilkan QR Serah Terima
                      </button>
                    </div>
                    {modalState.details.qr_data_url && (
                      <div className="pt-2 flex items-center gap-3">
                        <img src={modalState.details.qr_data_url} alt="QR Serah Terima" className="w-28 h-28 border rounded bg-white p-1" />
                        <div className="text-xs text-gray-700">
                          <p className="font-semibold">Token Serah Terima:</p>
                          <code className="bg-gray-100 px-2 py-0.5 rounded">{modalState.details.pickup_qr_token}</code>
                          <p className="mt-1 text-gray-500">Tunjukkan ke kurir/toko saat serah terima barang.</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-base font-poppins text-gray-900 mb-2">Informasi Pembayaran</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm font-inter text-gray-600">
                        <span>Metode Pembayaran</span>
                        <div className="flex items-center gap-2">
                          {modalState.details.payment_info?.logo_url && (
                            <img
                              src={modalState.details.payment_info.logo_url}
                              alt={modalState.details.payment_info.channel_code || 'Payment Logo'}
                              className="h-6 w-6 object-contain"
                              onError={(e) => (e.target.src = '/placeholder-logo.png')}
                            />
                          )}
                          <span>
                            {modalState.details.payment_info?.channel_code || 
                             (modalState.details.payment_method === 'cod' ? 'Bayar di Tempat' : 'Tidak Diketahui')}
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-between text-sm font-inter text-gray-600">
                        <span>Kategori</span>
                        <span>{modalState.details.payment_info?.channel_category || 
                               (modalState.details.payment_method === 'cod' ? 'Cash on Delivery' : 'Tidak Diketahui')}</span>
                      </div>
                      <div className="flex justify-between text-sm font-inter text-gray-600">
                        <span>Status Pembayaran</span>
                        <span>
                          {modalState.details.payment_info?.status === 'pending'
                            ? 'Menunggu Pembayaran'
                            : modalState.details.payment_info?.status === 'paid'
                            ? 'Lunas'
                            : modalState.details.payment_info?.status === 'failed'
                            ? 'Gagal'
                            : modalState.details.payment_status || 'Tidak Diketahui'}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-inter text-gray-600">
                        <span>Batas Waktu Pembayaran</span>
                        <span>
                          {modalState.details.payment_info?.expiry_date 
                            ? formatDate(modalState.details.payment_info.expiry_date) 
                            : (modalState.details.confirm_deadline && modalState.details.payment_method === 'cod'
                              ? formatDate(modalState.details.confirm_deadline)
                              : 'Tidak Diketahui')}
                        </span>
                      </div>
                      {modalState.details.payment_info?.invoice_url && (
                        <div className="flex justify-between text-sm font-inter text-gray-600">
                          <span>Link Pembayaran</span>
                          <a
                            href={modalState.details.payment_info.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-500 hover:underline"
                          >
                            Lihat Detail
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-4 border-t bg-white flex gap-3">
                <button
                  onClick={() => setModalState((prev) => ({ ...prev, showRating: true }))}
                  disabled={modalState.details.is_rated || modalState.details.status !== 'diterima oleh pembeli'}
                  className={`flex-1 py-2.5 bg-[#F47321] text-white text-xs font-bold rounded-[8px] hover:bg-[#D96218] transition-colors cursor-pointer ${
                    modalState.details.is_rated || modalState.details.status !== 'diterima oleh pembeli'
                      ? 'opacity-50 cursor-not-allowed'
                      : ''
                  }`}
                >
                  Beri Rating
                </button>
                <button
                  onClick={closeModal}
                  className="flex-1 py-2 bg-gray-200 text-gray-700 font-poppins rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Tutup
                </button>
              </div>
            </>
          ) : (
            <div className="p-6">
              <p className="text-sm font-inter text-gray-600">Tidak ada data pesanan untuk ditampilkan.</p>
            </div>
          )}
        </motion.div>
      </div>
    );
  };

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
              onClose={modalState.alert.type === 'success' ? closeModal : () => setModalState((prev) => ({ ...prev, alert: null }))}
            />
          )}
          <div className="flex gap-2 mb-6 bg-white border border-[#DDE5EA] rounded-2xl p-1.5">
            <button className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#FFEEB3] border border-[#24333C] text-[#24333C]">
              Status Pesanan
            </button>
            <button
              onClick={() => navigate('/riwayatpesanan')}
              className="flex-1 py-2.5 rounded-xl text-xs font-bold text-[#526470] hover:text-[#24333C] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
            >
              Riwayat Pesanan
            </button>
          </div>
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
          ) : (
            <div className="mt-10 space-y-4">
              {orders.some((order) => order.status === 'pending') && (
                <div>
                  <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">Pembayaran Tertunda</h2>
                  {orders
                    .filter((order) => order.status === 'pending')
                    .map((order) => {
                      const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
                      const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

                      return (
                        <div
                          key={order.id}
                          className="relative bg-white rounded-lg shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow"
                          onClick={() => openOrderDetails(order.id)}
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
                {orders
                  .filter((order) => order.status !== 'pending')
                  .map((order) => {
                    const totalItems = order.order_items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0;
                    const itemPrice = totalItems > 0 ? (order.total_price - (order.delivery_fee || 0)) / totalItems : 0;

                    return (
                      <div
                        key={order.id}
                        className={`relative bg-white rounded-lg shadow-sm p-4 cursor-pointer hover:shadow-md transition-shadow ${
                          deletingOrderId === order.id ? 'filter' : ''
                        }`}
                        onClick={() => openOrderDetails(order.id)}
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
                                    openOrderDetails(order.id);
                                    setModalState((prev) => ({ ...prev, showRating: true }));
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
          )}
          {renderOrderDetailsModal()}
          {modalState.showRating && modalState.details && !modalState.alert && !modalState.showChat && (
            <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="bg-white rounded-lg max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto"
              >
                <div className="p-6">
                  <h2 className="text-lg font-poppins font-semibold text-gray-900 mb-4">
                    Berikan Rating (ID: {modalState.orderId})
                  </h2>
                  <div className="space-y-4">
                    {(modalState.details.order_items || []).map((item, index) => (
                      <RatingItem
                        key={item.orderItemId || index}
                        item={item}
                        ratingItem={ratingState.data.find((r) => r.orderItemId === item.orderItemId) || {}}
                        handleRatingChange={handleRatingChange}
                        handleImageUpload={handleImageUpload}
                      />
                    ))}
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={handleSubmitRating}
                      disabled={ratingState.loading || modalState.details.is_rated || ratingState.data.every((item) => item.hasRated)}
                      className={`flex-1 py-2.5 bg-[#F47321] text-white text-xs font-bold rounded-[8px] hover:bg-[#D96218] transition-colors cursor-pointer ${
                        ratingState.loading || modalState.details.is_rated || ratingState.data.every((item) => item.hasRated)
                          ? 'opacity-50 cursor-not-allowed'
                          : ''
                      }`}
                    >
                      {ratingState.loading ? 'Mengirim...' : 'Kirim Rating'}
                    </button>
                    <button
                      onClick={() => setModalState((prev) => ({ ...prev, showRating: false }))}
                      className="flex-1 py-2 bg-gray-200 text-gray-700 font-poppins rounded-lg hover:bg-gray-300 transition-colors"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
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
