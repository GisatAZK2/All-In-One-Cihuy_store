import { useState } from 'react';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import SweetAlert from '../../../Ui/SweetAlert';
import ReCaptcha from '../../../Ui/ReCaptcha';
import useCheckout from '../../../hooks/Produk/useCheckoutProduct';
import PaymentInstructionsModal from '../../../components/payment/PaymentInstructionsModal';
import { refreshOrderPaymentStatus } from '../../../api/CartGet';
import {
  User,
  Phone,
  MapPin,
  Package,
  ShoppingBag,
  Minus,
  Plus,
  CreditCard,
  Loader2,
  QrCode,
  Building2,
  Smartphone,
  ShieldCheck,
  X,
} from 'lucide-react';

const RECAPTCHA_SITE_KEY =
  import.meta.env.VITE_RECAPTCHA_SITE_KEY || import.meta.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '';

const inputClass =
  'w-full border border-[#DDE5EA] rounded-xl px-3.5 py-2.5 text-sm text-[#24333C] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-[#24333C] transition-colors disabled:opacity-60';
const labelClass = 'flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#526470] mb-1.5';

const AddressForm = ({
  address,
  setAddress,
  provinces,
  regencies,
  districts,
  villages,
  hasDelivery,
  setError,
}) => {
  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setAddress((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  return (
    <section className="bg-white rounded-2xl p-6 border border-[#DDE5EA] space-y-4">
      <header className="flex items-center gap-2.5 border-b border-[#DDE5EA] pb-3.5">
        <div className="h-8 w-8 rounded-xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
          <MapPin className="w-4 h-4 text-[#F47321]" />
        </div>
        <div>
          <h2 className="text-base font-extrabold text-[#24333C]">Alamat Pengiriman</h2>
          <p className="text-xs text-[#526470]">Lengkapi detail penerima dan titik alamat tujuan.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass} htmlFor="nama_penerima">
            <User className="w-3.5 h-3.5" /> Nama Penerima
            {hasDelivery && !address.nama_penerima ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <input
            type="text"
            id="nama_penerima"
            name="nama_penerima"
            value={address.nama_penerima}
            onChange={handleAddressChange}
            className={inputClass}
            placeholder="Masukkan nama penerima"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="no_telepon">
            <Phone className="w-3.5 h-3.5" /> Nomor Telepon
            {hasDelivery && !address.no_telepon ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <input
            type="tel"
            id="no_telepon"
            name="no_telepon"
            value={address.no_telepon}
            onChange={handleAddressChange}
            className={inputClass}
            placeholder="08xxxxxxxxxx"
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="provinsi_id">
            Provinsi
            {hasDelivery && !address.provinsi_id ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <select
            id="provinsi_id"
            name="provinsi_id"
            value={address.provinsi_id}
            onChange={(e) =>
              setAddress((prev) => ({
                ...prev,
                provinsi_id: e.target.value,
                kota_id: '',
                kecamatan_id: '',
                kelurahan_id: '',
              }))
            }
            className={inputClass}
          >
            <option value="">Pilih Provinsi</option>
            {provinces.map((prov) => (
              <option key={prov.id} value={prov.id}>
                {prov.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="kota_id">
            Kabupaten/Kota
            {hasDelivery && !address.kota_id ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <select
            id="kota_id"
            name="kota_id"
            value={address.kota_id}
            onChange={(e) =>
              setAddress((prev) => ({
                ...prev,
                kota_id: e.target.value,
                kecamatan_id: '',
                kelurahan_id: '',
              }))
            }
            className={inputClass}
            disabled={!address.provinsi_id}
          >
            <option value="">
              {address.provinsi_id ? 'Pilih Kabupaten/Kota' : 'Pilih Provinsi dahulu'}
            </option>
            {regencies.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="kecamatan_id">
            Kecamatan
            {hasDelivery && !address.kecamatan_id ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <select
            id="kecamatan_id"
            name="kecamatan_id"
            value={address.kecamatan_id}
            onChange={(e) =>
              setAddress((prev) => ({
                ...prev,
                kecamatan_id: e.target.value,
                kelurahan_id: '',
              }))
            }
            className={inputClass}
            disabled={!address.kota_id}
          >
            <option value="">
              {address.kota_id ? 'Pilih Kecamatan' : 'Pilih Kota dahulu'}
            </option>
            {districts.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="kelurahan_id">
            Kelurahan
            {hasDelivery && !address.kelurahan_id ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <select
            id="kelurahan_id"
            name="kelurahan_id"
            value={address.kelurahan_id}
            onChange={handleAddressChange}
            className={inputClass}
            disabled={!address.kecamatan_id}
          >
            <option value="">
              {address.kecamatan_id ? 'Pilih Kelurahan' : 'Pilih Kecamatan dahulu'}
            </option>
            {villages.map((vil) => (
              <option key={vil.id} value={vil.id}>
                {vil.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="alamat_lengkap">
            Alamat Lengkap
            {hasDelivery && !address.alamat_lengkap ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <textarea
            id="alamat_lengkap"
            name="alamat_lengkap"
            value={address.alamat_lengkap}
            onChange={handleAddressChange}
            className={inputClass}
            placeholder="Nama jalan, nomor rumah, patokan..."
            rows={2}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="kode_pos">
            Kode Pos
            {hasDelivery && !address.kode_pos ? <span className="text-[#C82828]">*</span> : null}
          </label>
          <input
            type="text"
            id="kode_pos"
            name="kode_pos"
            value={address.kode_pos}
            onChange={handleAddressChange}
            className={inputClass}
            placeholder="12345"
          />
        </div>
      </div>
    </section>
  );
};

const PickupMethodSelection = ({ products, pickupMethods, handlePickupMethodChange }) => (
  <section className="bg-white rounded-2xl p-6 border border-[#DDE5EA] space-y-4">
    <header className="flex items-center gap-2.5 border-b border-[#DDE5EA] pb-3.5">
      <div className="h-8 w-8 rounded-xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
        <Package className="w-4 h-4 text-[#F47321]" />
      </div>
      <div>
        <h2 className="text-base font-extrabold text-[#24333C]">Metode Pengambilan</h2>
        <p className="text-xs text-[#526470]">Tentukan pengiriman kurir lokal atau ambil langsung di toko.</p>
      </div>
    </header>

    <div className="space-y-4">
      {products.map((product) => (
        <div key={product.id} className="space-y-2">
          <p className="text-xs font-bold text-[#24333C]">{product.name}</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!product.is_delivery_available}
              onClick={() =>
                product.is_delivery_available && handlePickupMethodChange(product.id, 'diantar')
              }
              className={`p-3.5 rounded-xl border text-left transition-colors ${
                pickupMethods[product.id] === 'diantar' && product.is_delivery_available
                  ? 'border-[#24333C] bg-[#FFEEB3] text-[#24333C]'
                  : 'border-[#DDE5EA] bg-[#F8FAFC] text-[#526470]'
              } disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#24333C]">
                <Package className="w-4 h-4 text-[#F47321]" />
                <span>Diantar Kurir</span>
              </div>
              <span className="text-[11px] block mt-1">
                {!product.is_delivery_available
                  ? 'Tidak tersedia'
                  : pickupMethods[product.id] === 'diantar'
                    ? 'Dipilih'
                    : 'Antar ke alamat'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handlePickupMethodChange(product.id, 'diambil')}
              className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                pickupMethods[product.id] === 'diambil'
                  ? 'border-[#24333C] bg-[#FFEEB3] text-[#24333C]'
                  : 'border-[#DDE5EA] bg-[#F8FAFC] text-[#526470]'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#24333C]">
                <ShoppingBag className="w-4 h-4 text-[#F47321]" />
                <span>Ambil di Toko</span>
              </div>
              <span className="text-[11px] block mt-1">
                {pickupMethods[product.id] === 'diambil' ? 'Dipilih' : 'Bebas ongkir'}
              </span>
            </button>
          </div>
        </div>
      ))}
    </div>
  </section>
);

const FALLBACK_MIDTRANS_CHANNELS = [
  { channel_code: 'other_qris', name: 'QRIS', type: 'qris' },
  { channel_code: 'gopay', name: 'GoPay', type: 'ewallet' },
  { channel_code: 'shopeepay', name: 'ShopeePay', type: 'ewallet' },
  { channel_code: 'ovo', name: 'OVO', type: 'ewallet' },
  { channel_code: 'bca_va', name: 'BCA Virtual Account', type: 'bank_transfer' },
  { channel_code: 'bni_va', name: 'BNI Virtual Account', type: 'bank_transfer' },
  { channel_code: 'bri_va', name: 'BRI Virtual Account', type: 'bank_transfer' },
  { channel_code: 'permata_va', name: 'Permata Virtual Account', type: 'bank_transfer' },
  { channel_code: 'echannel', name: 'Mandiri Bill Payment', type: 'bank_transfer' },
  { channel_code: 'cimb_va', name: 'CIMB Virtual Account', type: 'bank_transfer' },
  { channel_code: 'indomaret', name: 'Indomaret', type: 'retail' },
  { channel_code: 'alfamart', name: 'Alfamart', type: 'retail' },
  { channel_code: 'dana', name: 'DANA', type: 'ewallet', available: false },
  { channel_code: 'credit_card', name: 'Kartu Kredit', type: 'card', available: false },
];

const OrderSummary = ({
  products,
  quantities,
  deliveryFeeData,
  paymentMethod,
  setPaymentMethod,
  selectedPaymentChannel,
  setSelectedPaymentChannel,
  calculateTotal,
  pickupMethods,
  handleQuantityChange,
  isLoading,
  handlePlaceOrder,
  voucherCode,
  setVoucherCode,
  voucherDiscount,
  voucherStatus,
  handleValidateVoucher,
  loyaltyWallet,
  useLoyaltyCoins,
  setUseLoyaltyCoins,
  onOpenQrisPreview,
}) => {
  const rawTotal = calculateTotal() || 0;
  const coinsToApply = useLoyaltyCoins
    ? Math.min(Number(loyaltyWallet?.coins_balance || 0), Math.max(0, rawTotal - voucherDiscount))
    : 0;
  const finalTotal = Math.max(0, rawTotal - Number(voucherDiscount || 0) - coinsToApply);
  const midtransChannels = deliveryFeeData?.payment_methods?.midtrans?.channels || FALLBACK_MIDTRANS_CHANNELS;

  return (
    <section className="w-full lg:w-5/12 bg-white rounded-2xl p-6 border border-[#DDE5EA] space-y-5 h-fit">
      <header className="flex items-center justify-between border-b border-[#DDE5EA] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
            <ShoppingBag className="w-4 h-4 text-[#F47321]" />
          </div>
          <h2 className="text-base font-extrabold text-[#24333C]">Ringkasan &amp; Pembayaran</h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#ECF7F3] border border-[#B4D7CD] text-[#0D7A52]">
          {products.length} Item
        </span>
      </header>

      {products.length === 0 ? (
        <p className="text-sm text-[#526470]">Produk tidak tersedia.</p>
      ) : (
        <>
          {/* Product Items */}
          <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
            {products.map((product) => {
              const qty = quantities[product.id] || 1;
              const variant = product.variants?.find((v) => v.id === product.variantId) || {};
              const itemPrice = variant.price || product.price || 0;
              const discount = product.discount || 0;
              const discountedPrice = discount > 0 ? itemPrice * (1 - discount / 100) : itemPrice;
              const imageSrc = variant.image || product.images?.[0] || '';

              return (
                <div
                  key={product.id}
                  className="flex gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]"
                >
                  <div className="w-16 h-16 rounded-xl bg-white border border-[#DDE5EA] overflow-hidden shrink-0">
                    {imageSrc ? (
                      <img src={imageSrc} alt={product.name} className="w-full h-full object-contain" />
                    ) : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-[#24333C] truncate">
                      {product.name || 'Produk UMKM'}
                    </p>
                    <p className="text-[11px] text-[#526470] truncate">
                      {product.store_name || 'Toko UMKM'}
                      {product.variantId ? ` • ${variant.name || 'Varian'}` : ''}
                    </p>
                    <p className="text-[11px] text-[#526470]">
                      {pickupMethods?.[product.id] === 'diantar' ? 'Diantar Kurir' : 'Ambil di Toko'}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center bg-white border border-[#DDE5EA] rounded-lg">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(product.id, qty - 1)}
                          disabled={qty <= 1}
                          className="h-6 w-6 flex items-center justify-center text-[#24333C] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold tabular-nums">{qty}</span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(product.id, qty + 1)}
                          disabled={qty >= (variant.stock || product.stock || 1)}
                          className="h-6 w-6 flex items-center justify-center text-[#24333C] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-xs font-extrabold text-[#F47321] tabular-nums">
                        Rp {(discountedPrice * qty).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Keep the current payment controls in the compact mobile summary. */}
          <div className="lg:hidden border-t border-[#DDE5EA] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#24333C]">
                <CreditCard className="w-4 h-4 text-[#F47321]" />
                <span>Metode Pembayaran</span>
              </h3>
              <button
                type="button"
                onClick={() => onOpenQrisPreview(finalTotal)}
                className="text-[11px] font-bold text-[#F47321] hover:underline cursor-pointer"
              >
                Pratinjau QRIS →
              </button>
            </div>

            <div className="space-y-2">
              {midtransChannels.map((ch) => {
                const Icon = ch.type === 'qris' ? QrCode : ch.type === 'bank_transfer' ? Building2 : Smartphone;
                const isSelected = paymentMethod === 'digital' && selectedPaymentChannel === ch.channel_code;
                return (
                  <button
                    key={ch.channel_code}
                    type="button"
                    disabled={ch.available === false}
                    onClick={() => {
                      setPaymentMethod('digital');
                      setSelectedPaymentChannel(ch.channel_code);
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      ch.available === false
                        ? 'cursor-not-allowed border-[#DDE5EA] bg-[#F1F4F6] opacity-55'
                        : isSelected
                        ? 'border-[#24333C] bg-[#FFEEB3]'
                        : 'border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-lg bg-white border border-[#DDE5EA] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-[#F47321]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#24333C] truncate">{ch.name}</div>
                        <div className="text-[11px] text-[#526470] truncate">Pembayaran diproses aman oleh Midtrans</div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected ? 'bg-[#24333C] text-white' : 'bg-white border border-[#DDE5EA] text-[#526470]'
                      }`}
                    >
                      {ch.available === false ? (ch.note || 'Belum tersedia di UI Cihuy') : isSelected ? 'Dipilih' : 'Midtrans'}
                    </span>
                  </button>
                );
              })}

              {deliveryFeeData?.payment_methods?.cod?.available !== false ? (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('cod');
                    setSelectedPaymentChannel('');
                  }}
                  className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'border-[#24333C] bg-[#FFEEB3]'
                      : 'border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-white border border-[#DDE5EA] flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4 text-[#0D7A52]" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#24333C]">Bayar di Tempat (COD)</div>
                      <div className="text-[11px] text-[#526470]">Bayar tunai saat serah terima pesanan</div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      paymentMethod === 'cod'
                        ? 'bg-[#24333C] text-white'
                        : 'bg-white border border-[#DDE5EA] text-[#526470]'
                    }`}
                  >
                    {paymentMethod === 'cod' ? 'Dipilih' : 'COD'}
                  </span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Per-Seller Fee Breakdown */}
          {deliveryFeeData?.sellers?.length > 0 ? (
            <div className="border-t border-[#DDE5EA] pt-4 space-y-2.5">
              {deliveryFeeData.sellers.map((seller) => (
                <div key={seller.seller_id} className="text-xs space-y-1">
                  <div className="font-bold text-[#24333C]">
                    {seller.store_name || 'Toko UMKM'}
                  </div>
                  <div className="flex justify-between text-[#526470]">
                    <span>Subtotal Produk</span>
                    <span>Rp {(seller.total_produk || 0).toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-[#526470]">
                    <span>Ongkir Lokal</span>
                    <span>
                      {seller.delivery_fee >= 0
                        ? `Rp ${seller.delivery_fee.toLocaleString('id-ID')}`
                        : 'Ambil di Toko'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {/* Voucher & Loyalty */}
          <div className="border-t border-[#DDE5EA] pt-4 space-y-3">
            <div>
              <label className={labelClass} htmlFor="voucher-code">
                Kode Voucher UMKM / Platform
              </label>
              <div className="flex gap-2">
                <input
                  id="voucher-code"
                  type="text"
                  value={voucherCode || ''}
                  onChange={(e) => setVoucherCode(e.target.value)}
                  placeholder="Contoh: CIHUY20"
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={handleValidateVoucher}
                  className="px-4 py-2 rounded-xl bg-[#24333C] hover:bg-[#1B272E] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Pakai
                </button>
              </div>
              {voucherStatus ? (
                <p
                  className={`text-xs mt-1 font-medium ${
                    voucherDiscount > 0 ? 'text-[#0D7A52]' : 'text-[#C82828]'
                  }`}
                >
                  {voucherStatus}
                </p>
              ) : null}
            </div>

            {Number(loyaltyWallet?.coins_balance || 0) > 0 ? (
              <label className="flex items-center justify-between p-3 rounded-xl bg-[#FFFDF7] border border-[#FFEEB3] cursor-pointer text-xs">
                <span className="font-bold text-[#24333C]">
                  Tukar {Number(loyaltyWallet.coins_balance).toLocaleString('id-ID')} Koin Loyalty (-Rp{' '}
                  {coinsToApply.toLocaleString('id-ID')})
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(useLoyaltyCoins)}
                  onChange={(e) => setUseLoyaltyCoins(e.target.checked)}
                  className="h-4 w-4 accent-[#F47321]"
                />
              </label>
            ) : null}
          </div>

          {/* Total Breakdown */}
          <div className="border-t border-[#DDE5EA] pt-4 space-y-1.5">
            {voucherDiscount > 0 ? (
              <div className="flex justify-between text-xs font-semibold text-[#0D7A52]">
                <span>Potongan Voucher</span>
                <span>-Rp {Number(voucherDiscount).toLocaleString('id-ID')}</span>
              </div>
            ) : null}
            {coinsToApply > 0 ? (
              <div className="flex justify-between text-xs font-semibold text-[#0D7A52]">
                <span>Tukar Koin Loyalty</span>
                <span>-Rp {coinsToApply.toLocaleString('id-ID')}</span>
              </div>
            ) : null}
            <div className="flex justify-between items-baseline pt-2">
              <span className="text-sm font-bold text-[#24333C]">Total Pembayaran</span>
              <span className="text-xl font-extrabold text-[#F47321] tabular-nums">
                Rp {finalTotal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={isLoading}
            className="w-full bg-[#F47321] hover:bg-[#D96218] text-white text-sm font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memproses Pesanan...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Buat Pesanan &amp; Bayar</span>
              </>
            )}
          </button>
        </>
      )}
    </section>
  );
};

export default function Checkout() {
  const [qrisModalAmount, setQrisModalAmount] = useState(null);

  const {
    address,
    setAddress,
    provinces,
    regencies,
    districts,
    villages,
    products,
    quantities,
    deliveryFeeData,
    paymentMethod,
    setPaymentMethod,
    selectedPaymentChannel,
    setSelectedPaymentChannel,
    isPickupOnly,
    hasDelivery,
    calculateTotal,
    handleQuantityChange,
    handlePickupMethodChange,
    isLoading,
    handlePlaceOrder,
    error,
    setError,
    success,
    setSuccess,
    paymentInstructions,
    setPaymentInstructions,
    setCaptchaToken,
    pickupMethods,
    navigate,
    voucherCode,
    setVoucherCode,
    voucherDiscount,
    voucherStatus,
    handleValidateVoucher,
    loyaltyWallet,
    useLoyaltyCoins,
    setUseLoyaltyCoins,
  } = useCheckout();

  return (
    <HelmetProvider>
      <Helmet>
        <title>Checkout &amp; Pembayaran - CIHUY STORE</title>
        <meta name="description" content="Selesaikan pembelian UMKM dengan COD atau kanal pembayaran Midtrans." />
      </Helmet>

      <div className="min-h-screen bg-[#FFFDF7] py-8 px-4 sm:px-6 lg:px-8">
        <PaymentInstructionsModal
          payments={paymentInstructions}
          onClose={() => { setPaymentInstructions([]); navigate('/StatusPesanan'); }}
          onCheckStatus={refreshOrderPaymentStatus}
        />
        {error ? (
          <SweetAlert
            icon="error"
            title="Perhatian"
            text={error}
            confirmButtonText="OK"
            onClose={() => setError(null)}
          />
        ) : null}

        {success ? (
          <SweetAlert
            icon="success"
            title="Pesanan Berhasil Dibuat"
            text="Pesanan UMKM Anda telah dibuat. Silakan pantau pembayaran & pengiriman pada halaman Status Pesanan."
            confirmButtonText="Lihat Status Pesanan"
            timer={3000}
            timerProgressBar={true}
            onClose={() => {
              setSuccess(false);
              navigate('/StatusPesanan');
            }}
          />
        ) : null}

        <div className="max-w-7xl mx-auto space-y-6 lg:hidden">
          <div className="bg-white border border-[#DDE5EA] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C] uppercase mb-1">
                CHECKOUT CEPAT
              </span>
              <h1 className="text-2xl font-extrabold text-[#24333C] tracking-tight">
                Pengiriman &amp; Pembayaran Midtrans
              </h1>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#ECF7F3] border border-[#B4D7CD] text-xs font-bold text-[#0D7A52]">
              <ShieldCheck className="w-4 h-4" /> Pembayaran aman oleh Midtrans
            </span>
          </div>

          {isLoading && products.length === 0 ? (
            <div className="py-20 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-[#F47321] animate-spin mx-auto" />
              <p className="text-xs font-semibold text-[#526470]">Memuat rincian checkout...</p>
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-6 items-start">
              <div className="w-full lg:w-7/12 space-y-6">
                <AddressForm
                  address={address}
                  setAddress={setAddress}
                  provinces={provinces}
                  regencies={regencies}
                  districts={districts}
                  villages={villages}
                  hasDelivery={hasDelivery}
                  setError={setError}
                />
                <PickupMethodSelection
                  products={products}
                  pickupMethods={pickupMethods}
                  handlePickupMethodChange={handlePickupMethodChange}
                />
                <div className="bg-white rounded-2xl p-5 border border-[#DDE5EA]">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#526470] mb-3">
                    Verifikasi Keamanan Checkout
                  </p>
                  <ReCaptcha sitekey={RECAPTCHA_SITE_KEY} onCaptchaChange={setCaptchaToken} />
                </div>
              </div>

              <OrderSummary
                products={products}
                quantities={quantities}
                deliveryFeeData={deliveryFeeData}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                selectedPaymentChannel={selectedPaymentChannel}
                setSelectedPaymentChannel={setSelectedPaymentChannel}
                isPickupOnly={isPickupOnly}
                calculateTotal={calculateTotal}
                pickupMethods={pickupMethods}
                handleQuantityChange={handleQuantityChange}
                isLoading={isLoading}
                handlePlaceOrder={handlePlaceOrder}
                voucherCode={voucherCode}
                setVoucherCode={setVoucherCode}
                voucherDiscount={voucherDiscount}
                voucherStatus={voucherStatus}
                handleValidateVoucher={handleValidateVoucher}
                loyaltyWallet={loyaltyWallet}
                useLoyaltyCoins={useLoyaltyCoins}
                setUseLoyaltyCoins={setUseLoyaltyCoins}
                onOpenQrisPreview={(amt) => setQrisModalAmount(amt)}
              />
            </div>
          )}
        </div>

        <section className="hidden lg:block max-w-7xl mx-auto space-y-6">
          <header className="flex items-end justify-between border-b border-[#DDE5EA] pb-4">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-[#526470]">Cihuy Store</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#24333C]">Checkout &amp; Pembayaran</h1>
            </div>
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#ECF7F3] px-3 py-2 text-xs font-bold text-[#0D7A52]"><ShieldCheck className="h-4 w-4" /> Pembayaran aman oleh Midtrans</span>
          </header>
          {isLoading && products.length === 0 ? (
            <div className="py-20 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-[#F47321]" /><p className="mt-3 text-sm text-[#526470]">Memuat rincian checkout...</p></div>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_420px] items-start gap-7">
              <div className="space-y-5">
                <AddressForm address={address} setAddress={setAddress} provinces={provinces} regencies={regencies} districts={districts} villages={villages} hasDelivery={hasDelivery} setError={setError} />
                <PickupMethodSelection products={products} pickupMethods={pickupMethods} handlePickupMethodChange={handlePickupMethodChange} />
                <section className="rounded-2xl border border-[#DDE5EA] bg-white p-6">
                  <h2 className="mb-1 text-base font-extrabold text-[#24333C]">Pilih Metode Pembayaran</h2>
                  <p className="mb-4 text-xs text-[#526470]">Pilih COD atau kanal yang aktif di akun Midtrans. Pembayaran digital dibuka langsung di halaman ini.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => { setPaymentMethod('cod'); setSelectedPaymentChannel(''); }} className={`rounded-xl border p-4 text-left transition-colors ${paymentMethod === 'cod' ? 'border-[#0D7A52] bg-[#ECF7F3]' : 'border-[#DDE5EA] hover:border-[#24333C]'}`}>
                      <span className="flex items-center gap-2 text-sm font-bold text-[#24333C]"><CreditCard className="h-4 w-4 text-[#0D7A52]" /> Bayar di Tempat (COD)</span>
                      <span className="mt-1 block text-xs text-[#526470]">Tunai saat pesanan diterima.</span>
                    </button>
                    {(deliveryFeeData?.payment_methods?.midtrans?.channels || FALLBACK_MIDTRANS_CHANNELS).map((channel) => {
                      const Icon = channel.type === 'qris' ? QrCode : channel.type === 'bank_transfer' ? Building2 : Smartphone;
                      const selected = paymentMethod === 'digital' && selectedPaymentChannel === channel.channel_code;
                      return <button key={channel.channel_code} type="button" disabled={channel.available === false} onClick={() => { setPaymentMethod('digital'); setSelectedPaymentChannel(channel.channel_code); }} className={`rounded-xl border p-4 text-left transition-colors ${channel.available === false ? 'cursor-not-allowed border-[#DDE5EA] bg-[#F1F4F6] opacity-55' : selected ? 'border-[#24333C] bg-[#FFEEB3]' : 'border-[#DDE5EA] hover:border-[#24333C]'}`}>
                        <span className="flex items-center gap-2 text-sm font-bold text-[#24333C]"><Icon className="h-4 w-4 text-[#F47321]" /> {channel.name}</span>
                        <span className="mt-1 block text-xs text-[#526470]">Diproses aman oleh Midtrans.</span>
                      </button>;
                    })}
                  </div>
                </section>
                <section className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[#526470]">Verifikasi Keamanan Checkout</p>
                  <ReCaptcha sitekey={RECAPTCHA_SITE_KEY} onCaptchaChange={setCaptchaToken} />
                </section>
              </div>

              <aside className="sticky top-6 rounded-2xl border border-[#DDE5EA] bg-white p-6">
                <h2 className="mb-4 text-lg font-extrabold text-[#24333C]">Ringkasan Pembayaran</h2>
                <div className="mb-4 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] p-3">
                  <label htmlFor="desktop-voucher-code" className="mb-2 block text-xs font-bold text-[#24333C]">Voucher</label>
                  <div className="flex gap-2">
                    <input id="desktop-voucher-code" type="text" value={voucherCode} onChange={(event) => setVoucherCode(event.target.value)} placeholder="Masukkan kode" className="min-w-0 flex-1 rounded-lg border border-[#DDE5EA] bg-white px-3 py-2 text-xs" />
                    <button type="button" onClick={handleValidateVoucher} className="rounded-lg bg-[#24333C] px-3 py-2 text-xs font-bold text-white">Pakai</button>
                  </div>
                  {voucherStatus ? <p className="mt-2 text-xs text-[#0D7A52]">{voucherStatus}</p> : null}
                </div>
                {deliveryFeeData?.sellers?.map((seller) => <div key={seller.seller_id} className="space-y-2 border-b border-[#DDE5EA] py-3 text-xs">
                  <p className="font-bold text-[#24333C]">{seller.store_name || 'Toko UMKM'}</p>
                  <div className="flex justify-between text-[#526470]"><span>Subtotal Produk</span><span>Rp {Number(seller.total_produk || 0).toLocaleString('id-ID')}</span></div>
                  <div className="flex justify-between text-[#526470]"><span>Ongkir Lokal</span><span>Rp {Number(seller.delivery_fee || 0).toLocaleString('id-ID')}</span></div>
                </div>)}
                <div className="space-y-3 py-4 text-sm">
                  <div className="flex justify-between text-[#526470]"><span>Produk ({products.length} item)</span><span>Rp {Number(deliveryFeeData?.total_produk_semua || 0).toLocaleString('id-ID')}</span></div>
                  <div className="flex justify-between text-[#526470]"><span>Ongkir Lokal</span><span>Rp {Number(deliveryFeeData?.total_ongkir_semua || 0).toLocaleString('id-ID')}</span></div>
                  {voucherDiscount > 0 ? <div className="flex justify-between font-semibold text-[#0D7A52]"><span>Voucher</span><span>-Rp {Number(voucherDiscount).toLocaleString('id-ID')}</span></div> : null}
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#526470]"><input type="checkbox" checked={useLoyaltyCoins} onChange={(event) => setUseLoyaltyCoins(event.target.checked)} className="h-4 w-4 accent-[#F47321]" /> Gunakan koin ({Number(loyaltyWallet?.coins_balance || 0).toLocaleString('id-ID')})</label>
                </div>
                <div className="flex justify-between border-t border-[#DDE5EA] pt-4 text-lg font-extrabold text-[#F47321]"><span>Total Bayar</span><span>Rp {Math.max(0, calculateTotal() - Number(voucherDiscount || 0) - (useLoyaltyCoins ? Math.min(Number(loyaltyWallet?.coins_balance || 0), Math.max(0, calculateTotal() - Number(voucherDiscount || 0))) : 0)).toLocaleString('id-ID')}</span></div>
                <button type="button" onClick={handlePlaceOrder} disabled={isLoading || !products.length || !paymentMethod} className="mt-5 w-full rounded-xl bg-[#F47321] px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#D96218] disabled:cursor-not-allowed disabled:opacity-50">{isLoading ? 'Memproses...' : paymentMethod === 'cod' ? 'Buat Pesanan COD' : 'Buat Pesanan & Bayar'}</button>
              </aside>
            </div>
          )}
        </section>
      </div>

      {/* QRIS Payment Instructions Modal */}
      {qrisModalAmount !== null ? (
        <div
          className="fixed inset-0 bg-[#24333C]/50 backdrop-blur-[2px] flex items-center justify-center z-50 p-4"
          onClick={() => setQrisModalAmount(null)}
        >
          <div
            className="bg-white border border-[#DDE5EA] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#DDE5EA] pb-3">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFEEB3] text-[10px] font-bold text-[#24333C] uppercase mb-1">
                  MIDTRANS QRIS
                </span>
                <h3 className="text-lg font-extrabold text-[#24333C]">Panduan Pembayaran QRIS</h3>
              </div>
              <button
                type="button"
                onClick={() => setQrisModalAmount(null)}
                className="p-1.5 rounded-lg border border-[#DDE5EA] text-[#526470] hover:text-[#24333C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-[#DDE5EA] text-center space-y-3">
              <QrCode className="w-24 h-24 text-[#24333C] mx-auto" />
              <div>
                <p className="text-xs text-[#526470]">Nominal Pembayaran</p>
                <p className="text-xl font-extrabold text-[#F47321] tabular-nums">
                  Rp {Number(qrisModalAmount || 0).toLocaleString('id-ID')}
                </p>
              </div>
              <p className="text-[11px] text-[#526470]">
                Pilih metode QRIS lalu lanjutkan. Instruksi pembayaran akan ditampilkan di halaman Cihuy setelah pesanan dibuat.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#DDE5EA]">
              <button
                type="button"
                onClick={() => setQrisModalAmount(null)}
                className="py-2.5 rounded-xl border border-[#DDE5EA] text-xs font-bold text-[#24333C] hover:border-[#24333C] cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('digital');
                  setSelectedPaymentChannel('other_qris');
                  setQrisModalAmount(null);
                }}
                className="py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold cursor-pointer"
              >
                Pilih QRIS Sekarang
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </HelmetProvider>
  );
}
