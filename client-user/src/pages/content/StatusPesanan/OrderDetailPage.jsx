import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Loader2, PackageCheck, QrCode } from 'lucide-react';
import { Helmet, HelmetProvider } from '@/components/legacy-head';
import SweetAlert from '../../../Ui/SweetAlert';
import OrderItem from './OrderItem';
import RatingItem from './RatingItem';
import ChatModal from './ChatModal';
import PaymentInstructionsModal from '../../../components/payment/PaymentInstructionsModal';
import PaymentCountdown from '../../../components/payment/PaymentCountdown';
import OrderItemsAccordion from '../../../components/shared/OrderItemsAccordion';
import { refreshOrderPaymentStatus } from '../../../api/CartGet';
import { useStatusPesanan } from '../../../hooks/Menu/useMenuStatusPesanan';
import { formatDate, formatPrice, getStatusText, slugify } from '../../../utils/Menu/MenustatusPesananUtils';

const PAGE_LABELS = {
  '/StatusPesanan': 'Status Pesanan',
  '/RiwayatPesanan': 'Riwayat Pesanan',
};

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [showPayment, setShowPayment] = useState(false);
  const {
    modalState,
    ratingState,
    buttonLoading,
    setModalState,
    openOrderDetails,
    openChatModal,
    handleRatingChange,
    handleImageUpload,
    handleSubmitRating,
    handleConfirmReceipt,
  } = useStatusPesanan();

  const from = PAGE_LABELS[location.state?.from] ? location.state.from : '/StatusPesanan';
  const fromLabel = PAGE_LABELS[from];
  const order = modalState.details;
  const detailLoading = modalState.loading || (!order && !modalState.alert);

  useEffect(() => {
    if (orderId) openOrderDetails(orderId);
  }, [orderId, openOrderDetails]);

  const loadPickupQr = async () => {
    try {
      const token = localStorage.getItem('token') || '';
      const apiKey = import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY || '';
      const response = await fetch(`/order/orders/${orderId}/pickup-qr`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(apiKey ? { 'x-api-key': apiKey } : {}),
        },
        credentials: 'include',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'QR serah terima belum dapat dimuat.');
      setModalState((previous) => ({
        ...previous,
        details: { ...previous.details, qr_data_url: data.qr_data_url, pickup_qr_token: data.pickup_qr_token },
      }));
    } catch (error) {
      setModalState((previous) => ({ ...previous, alert: { type: 'error', title: 'Gagal memuat QR', message: error.message } }));
    }
  };

  const showAlert = (type, title, message) => setModalState((previous) => ({ ...previous, alert: { type, title, message } }));
  const canRate = order?.status === 'diterima oleh pembeli' && !order?.is_rated;
  const canConfirm = ['diterima', 'Diterima'].includes(order?.status);
  const canChat = order?.status !== 'dibatalkan';

  return (
    <HelmetProvider>
      <Helmet>
        <title>{order ? `Pesanan #${String(order.id).slice(0, 8)}` : 'Detail Pesanan'} - CIHUY STORE</title>
      </Helmet>
      <PaymentInstructionsModal
        payments={showPayment && order ? [order] : []}
        onClose={() => setShowPayment(false)}
        onCheckStatus={async (id) => {
          const result = await refreshOrderPaymentStatus(id);
          await openOrderDetails(id);
          return result;
        }}
      />
      {modalState.alert ? (
        <SweetAlert
          icon={modalState.alert.type}
          title={modalState.alert.title}
          text={modalState.alert.message}
          confirmButtonText="OK"
          onClose={() => setModalState((previous) => ({ ...previous, alert: null }))}
        />
      ) : null}
      <main className="min-h-[70vh] bg-[#FFFDF7] px-4 py-5 text-[#24333C] sm:px-6 lg:py-8">
        <div className="mx-auto max-w-5xl">
          <nav aria-label="Navigasi pesanan" className="mb-5 hidden items-center gap-2 text-sm text-[#526470] lg:flex">
            <Link to="/home" className="hover:text-[#24333C]">Beranda</Link>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <Link to={from} className="hover:text-[#24333C]">{fromLabel}</Link>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            <span aria-current="page" className="font-semibold text-[#24333C]">Detail pesanan</span>
          </nav>
          <button
            type="button"
            onClick={() => navigate(from)}
            className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#DDE5EA] bg-white px-4 text-sm font-bold text-[#24333C] hover:bg-[#F5F7F8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F47321] lg:hidden"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Kembali
          </button>

          {detailLoading || !order ? (
            <div className="flex min-h-[45vh] flex-col items-center justify-center rounded-2xl border border-[#DDE5EA] bg-white p-8 text-center">
              {detailLoading ? <Loader2 className="h-8 w-8 animate-spin text-[#F47321]" aria-hidden="true" /> : <PackageCheck className="h-8 w-8 text-[#526470]" aria-hidden="true" />}
              <h1 className="mt-3 text-lg font-extrabold">{detailLoading ? 'Memuat detail pesanan…' : 'Detail pesanan tidak tersedia'}</h1>
              {!detailLoading ? <button type="button" onClick={() => navigate(from)} className="mt-4 min-h-11 rounded-lg bg-[#24333C] px-5 text-sm font-bold text-white">Kembali ke {fromLabel}</button> : null}
            </div>
          ) : (
            <div className="space-y-5">
              <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDE5EA] pb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#526470]">Detail pesanan</p>
                  <h1 className="mt-1 text-2xl font-extrabold">Pesanan #{String(order.id).slice(0, 8)}</h1>
                  <p className="mt-1 text-sm text-[#526470]">Dibuat {formatDate(order.created_at)}</p>
                </div>
                <span className="rounded-lg border border-[#24333C]/15 bg-[#FFEEB3] px-3 py-2 text-sm font-bold">
                  {getStatusText(order.status, order.pickup_method)}
                </span>
              </header>

              <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="space-y-5">
                  <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                    <h2 className="mb-3 text-base font-extrabold">Produk pesanan</h2>
                    <OrderItemsAccordion
                      ariaLabel="Rincian produk pesanan"
                      items={(order.order_items || []).map((item) => ({
                        id: item.orderItemId || item.id,
                        name: item.product_name || 'Produk',
                        subtitle: item.variant?.variant_name || '',
                        image: item.product_image_url || item.image_url,
                        quantity: item.quantity || 1,
                        unitPrice: item.price_per_item || 0,
                        total: Number(item.price_per_item || 0) * Number(item.quantity || 1),
                        source: item,
                      }))}
                      renderDetails={(item, index) => <>
                          <OrderItem item={item} index={index} itemPrice={item.price_per_item || 0} />
                          <div className="mt-3 flex justify-end">
                            <button type="button" onClick={() => navigate(`/detail/produk/${slugify(item.product_name)}/${item.product_id}`)} className="min-h-10 rounded-lg border border-[#DDE5EA] px-4 text-xs font-bold hover:bg-[#F5F7F8]">Beli lagi</button>
                          </div>
                      </>}
                    />
                  </section>

                  <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                    <h2 className="mb-3 text-base font-extrabold">Alamat dan toko</h2>
                    <dl className="grid gap-4 text-sm sm:grid-cols-2">
                      <div><dt className="text-[#526470]">Toko</dt><dd className="mt-1 font-semibold">{order.seller_full_address?.split(',')[0] || 'Toko UMKM'}</dd></div>
                      <div><dt className="text-[#526470]">Pengambilan</dt><dd className="mt-1 font-semibold">{order.pickup_method === 'diantar' ? 'Diantar ke alamat' : 'Ambil sendiri'}</dd></div>
                      <div className="sm:col-span-2"><dt className="text-[#526470]">Alamat pengiriman</dt><dd className="mt-1 font-semibold">{order.buyer_full_address || 'Tidak ada alamat pengiriman'}</dd></div>
                      {order.buyer_address?.notes ? <div className="sm:col-span-2"><dt className="text-[#526470]">Catatan</dt><dd className="mt-1">{order.buyer_address.notes}</dd></div> : null}
                    </dl>
                  </section>

                  <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><h2 className="text-base font-extrabold">Pembayaran</h2><p className="mt-1 text-sm text-[#526470]">{order.payment_info?.channel_name || order.payment_info?.channel_code || (order.payment_method === 'cod' ? 'Bayar di tempat (COD)' : 'Pembayaran')}</p></div>
                      <span className="rounded-md bg-[#F5F7F8] px-3 py-1.5 text-sm font-semibold">{order.payment_status === 'paid' ? 'Lunas' : order.payment_status === 'pending' ? 'Menunggu pembayaran' : order.payment_status || 'Tidak diketahui'}</span>
                    </div>
                    {order.payment_status === 'pending' && order.payment_info?.instructions ? <button type="button" onClick={() => setShowPayment(true)} className="mt-4 min-h-11 w-full rounded-lg bg-[#F47321] px-4 text-sm font-bold text-white hover:bg-[#D96218]">Lihat instruksi pembayaran</button> : null}
                    {order.payment_status === 'pending' && order.payment_method === 'digital' && order.payment_expiry ? <div className="mt-4 space-y-2"><PaymentCountdown expiry={order.payment_expiry} /><p className="text-sm text-[#526470]">Batas pembayaran dari Midtrans: {formatDate(order.payment_expiry)}</p></div> : order.payment_status === 'pending' && order.payment_method === 'digital' ? <p className="mt-3 text-sm text-[#526470]">Batas pembayaran mengikuti waktu yang diberikan Midtrans.</p> : null}
                  </section>

                  <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                    <h2 className="text-base font-extrabold">Perlindungan pesanan</h2>
                    <p className="mt-1 text-sm text-[#526470]">Status escrow: <strong className="text-[#24333C]">{order.escrow_status || 'held'}</strong></p>
                    <button type="button" onClick={loadPickupQr} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#24333C] px-4 text-sm font-bold text-white hover:bg-[#354954]"><QrCode className="h-4 w-4" aria-hidden="true" /> Tampilkan QR serah terima</button>
                    {order.qr_data_url ? <div className="mt-4 flex flex-wrap items-center gap-4"><img src={order.qr_data_url} alt="QR serah terima pesanan" className="h-32 w-32 rounded-lg border border-[#DDE5EA] p-1" /><div className="text-sm"><p className="font-semibold">Token serah terima</p><code className="mt-1 block break-all rounded bg-[#F5F7F8] p-2">{order.pickup_qr_token}</code><p className="mt-2 text-[#526470]">Tunjukkan kepada kurir atau toko saat barang diserahkan.</p></div></div> : null}
                  </section>
                </div>

                <aside className="h-fit rounded-2xl border border-[#DDE5EA] bg-white p-5 lg:sticky lg:top-6">
                  <h2 className="text-base font-extrabold">Rincian biaya</h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between gap-3 text-[#526470]"><span>Total produk</span><span>Rp {formatPrice(order.total_price - (order.delivery_fee || 0))}</span></div>
                    <div className="flex justify-between gap-3 text-[#526470]"><span>Pengiriman</span><span>Rp {formatPrice(order.delivery_fee || 0)}</span></div>
                    <div className="flex justify-between gap-3 border-t border-[#DDE5EA] pt-3 text-base font-extrabold"><span>Total</span><span className="text-[#F47321]">Rp {formatPrice(order.total_price || 0)}</span></div>
                  </div>
                  <div className="mt-5 grid gap-2">
                    {canChat ? <button type="button" onClick={() => openChatModal(order.id)} disabled={buttonLoading[`${order.id}_chat`]} className="min-h-11 rounded-lg bg-[#24333C] px-4 text-sm font-bold text-white hover:bg-[#354954] disabled:opacity-60">{buttonLoading[`${order.id}_chat`] ? 'Membuka chat…' : 'Chat seller'}</button> : null}
                    {canConfirm ? <button type="button" onClick={() => handleConfirmReceipt(order.id)} disabled={buttonLoading[`${order.id}_confirm`]} className="min-h-11 rounded-lg bg-[#087A57] px-4 text-sm font-bold text-white hover:bg-[#066447] disabled:opacity-60">{buttonLoading[`${order.id}_confirm`] ? 'Mengonfirmasi…' : 'Konfirmasi pesanan diterima'}</button> : null}
                  </div>
                </aside>
              </section>

              {canRate ? (
                <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                  <h2 className="text-base font-extrabold">Beri ulasan untuk pesanan ini</h2>
                  <div className="mt-4 space-y-4">
                    {(order.order_items || []).map((item, index) => (
                      <RatingItem key={item.orderItemId || index} item={item} ratingItem={ratingState.data.find((rating) => rating.orderItemId === item.orderItemId) || {}} handleRatingChange={handleRatingChange} handleImageUpload={handleImageUpload} />
                    ))}
                  </div>
                  <button type="button" onClick={handleSubmitRating} disabled={ratingState.loading || ratingState.data.every((rating) => rating.hasRated)} className="mt-4 min-h-11 rounded-lg bg-[#F47321] px-5 text-sm font-bold text-white hover:bg-[#D96218] disabled:cursor-not-allowed disabled:opacity-50">{ratingState.loading ? 'Mengirim ulasan…' : 'Kirim ulasan'}</button>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </main>
      {modalState.showChat && modalState.chatId ? (
        <ChatModal isOpen onClose={() => setModalState((previous) => ({ ...previous, showChat: false, chatId: null, sellerId: null, storeName: null, storeImage: null }))} chatId={modalState.chatId} sellerId={modalState.sellerId} storeName={modalState.storeName} storeImage={modalState.storeImage} userId={localStorage.getItem('userId')} showAlert={showAlert} />
      ) : null}
    </HelmetProvider>
  );
}
