import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { motion } from 'framer-motion';
import SweetAlert from '../../../Ui/SweetAlert';
import ReCaptcha from '../../../Ui/ReCaptcha';
import useCheckout from '../../../hooks/Produk/useCheckoutProduct';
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
} from 'lucide-react';

const RECAPTCHA_SITE_KEY = ((import.meta.env.VITE_RECAPTCHA_SITE_KEY || import.meta.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) || '');

// Address Form Component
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
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="mt-10 bg-white rounded-xl shadow-lg p-6 border border-gray-100"
    >
      <header className="flex items-center gap-3 mb-6">
        <MapPin className="w-6 h-6 text-yellow-500" />
        <h2 className="text-xl font-semibold text-gray-800">Alamat Pengiriman</h2>
      </header>
      <div className="space-y-5">
        <div className="relative">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <User className="w-4 h-4 text-gray-500" />
            Nama Penerima
            {hasDelivery && !address.nama_penerima && <span className="text-red-500 ml-1">*</span>}
          </label>
          <input
            type="text"
            id="nama_penerima"
            name="nama_penerima"
            value={address.nama_penerima}
            onChange={handleAddressChange}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 placeholder-gray-400"
            placeholder="Masukkan nama penerima"
          />
        </div>
        <div className="relative">
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <Phone className="w-4 h-4 text-gray-500" />
            Nomor Telepon
            {hasDelivery && !address.no_telepon && <span className="text-red-500 ml-1">*</span>}
          </label>
          <input
            type="tel"
            id="no_telepon"
            name="no_telepon"
            value={address.no_telepon}
            onChange={handleAddressChange}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 placeholder-gray-400"
            placeholder="Masukkan nomor telepon"
          />
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Provinsi
            {hasDelivery && !address.provinsi_id && <span className="text-red-500 ml-1">*</span>}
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
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 bg-white"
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
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Kabupaten/Kota
            {hasDelivery && !address.kota_id && <span className="text-red-500 ml-1">*</span>}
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
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!address.provinsi_id}
          >
            <option value="">
              {address.provinsi_id ? 'Pilih Kabupaten/Kota' : 'Pilih Provinsi terlebih dahulu'}
            </option>
            {regencies.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Kecamatan
            {hasDelivery && !address.kecamatan_id && <span className="text-red-500 ml-1">*</span>}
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
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!address.kota_id}
          >
            <option value="">
              {address.kota_id ? 'Pilih Kecamatan' : 'Pilih Kabupaten/Kota terlebih dahulu'}
            </option>
            {districts.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Kelurahan
            {hasDelivery && !address.kelurahan_id && <span className="text-red-500 ml-1">*</span>}
          </label>
          <select
            id="kelurahan_id"
            name="kelurahan_id"
            value={address.kelurahan_id}
            onChange={handleAddressChange}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
            disabled={!address.kecamatan_id}
          >
            <option value="">
              {address.kecamatan_id ? 'Pilih Kelurahan' : 'Pilih Kecamatan terlebih dahulu'}
            </option>
            {villages.map((vil) => (
              <option key={vil.id} value={vil.id}>
                {vil.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Alamat Lengkap
            {hasDelivery && !address.alamat_lengkap && <span className="text-red-500 ml-1">*</span>}
          </label>
          <textarea
            id="alamat_lengkap"
            name="alamat_lengkap"
            value={address.alamat_lengkap}
            onChange={handleAddressChange}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 placeholder-gray-400"
            placeholder="Masukkan alamat lengkap"
            rows="4"
          />
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 text-gray-500" />
            Kode Pos
            {hasDelivery && !address.kode_pos && <span className="text-red-500 ml-1">*</span>}
          </label>
          <input
            type="text"
            id="kode_pos"
            name="kode_pos"
            value={address.kode_pos}
            onChange={handleAddressChange}
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 placeholder-gray-400"
            placeholder="Masukkan kode pos"
          />
        </div>
      </div>
    </motion.section>
  );
};

// Pickup Method Selection Component
const PickupMethodSelection = ({ products, pickupMethods, handlePickupMethodChange }) => (
  <motion.section
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay: 0.2 }}
    className="bg-white rounded-xl shadow-lg p-6 border border-gray-100"
  >
    <header className="flex items-center gap-3 mb-6">
      <Package className="w-6 h-6 text-yellow-500" />
      <h2 className="text-xl font-semibold text-gray-800">Metode Pengambilan</h2>
    </header>
    <div className="space-y-4">
      {products.map((product) => (
        <div key={product.id} className="space-y-3">
          <p className="text-sm font-medium text-gray-800">{product.name}</p>
          <div className="flex gap-4">
            <motion.div
              whileHover={{ scale: product.is_delivery_available ? 1.05 : 1 }}
              className={`flex-1 p-4 rounded-lg border transition-all duration-200 ${
                pickupMethods[product.id] === 'diantar' && product.is_delivery_available
                  ? 'border-yellow-500 bg-yellow-50'
                  : 'border-gray-200'
              } ${!product.is_delivery_available ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              onClick={() => product.is_delivery_available && handlePickupMethodChange(product.id, 'diantar')}
              title={!product.is_delivery_available ? 'Pengiriman tidak tersedia untuk produk ini' : ''}
            >
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-yellow-500" />
                <span className="text-sm font-medium text-gray-800">Diantar</span>
              </div>
              {pickupMethods[product.id] === 'diantar' && product.is_delivery_available && (
                <span className="text-xs text-yellow-600 mt-1 block">Dipilih</span>
              )}
              {!product.is_delivery_available && (
                <span className="text-xs text-red-500 mt-1 block">Tidak tersedia</span>
              )}
            </motion.div>
            <motion.div
              whileHover={{ scale: 1.05 }}
              className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                pickupMethods[product.id] === 'diambil' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200'
              }`}
              onClick={() => handlePickupMethodChange(product.id, 'diambil')}
            >
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-yellow-500" />
                <span className="text-sm font-medium text-gray-800">Diambil</span>
              </div>
              {pickupMethods[product.id] === 'diambil' && (
                <span className="text-xs text-yellow-600 mt-1 block">Dipilih</span>
              )}
            </motion.div>
          </div>
        </div>
      ))}
    </div>
  </motion.section>
);

// Order Summary Component
const OrderSummary = ({
  products,
  quantities,
  deliveryFeeData,
  paymentMethod,
  setPaymentMethod,
  setSelectedPaymentChannel,
  isPickupOnly,
  calculateTotal,
  pickupMethods,
  handleQuantityChange,
  isLoading,
  handlePlaceOrder,
}) => (
  <motion.section
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, delay: 0.4 }}
    className="w-full lg:w-3/5 bg-white rounded-xl shadow-lg p-6 border border-gray-100"
  >
    <header className="mt-10 flex items-center gap-3 mb-6">
      <ShoppingBag className="w-6 h-6 text-yellow-500" />
      <h2 className="text-xl font-semibold text-gray-800">Ringkasan Pesanan</h2>
    </header>
    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-4">
      {products.length === 0 ? (
        <p className="text-sm text-gray-500">Produk tidak tersedia</p>
      ) : (
        <>
          {products.map((product) => {
            const qty = quantities[product.id] || 1;
            const variant = product.variants?.find((v) => v.id === product.variantId) || {};
            const itemPrice = variant.price || product.price || 0;
            const discount = product.discount || 0;
            const discountedPrice = discount > 0 ? itemPrice * (1 - discount / 100) : itemPrice;
            const imageSrc = variant.image || product.images?.[0] || '/placeholder-image.jpg';
            return (
              <div key={product.id} className="flex gap-4 border-b pb-4">
                <div className="w-24 h-24 rounded-lg overflow-hidden">
                  <img
                    src={imageSrc}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-image.jpg';
                    }}
                  />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">{product.name || 'Produk Tidak Diketahui'}</p>
                  <p className="text-xs text-gray-500">{product.store_name || 'Toko Tidak Diketahui'}</p>
                  {product.variantId && (
                    <p className="text-xs text-gray-500">Varian: {variant.name || 'Unknown Variant'}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    Metode Pengambilan: {pickupMethods && pickupMethods[product.id] === 'diantar' ? 'Diantar' : 'Diambil'}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => handleQuantityChange(product.id, (quantities[product.id] || 1) - 1)}
                      className="w-10 h-10 border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 transition-all duration-200"
                      disabled={(quantities[product.id] || 1) <= 1}
                    >
                      <Minus className="w-4 h-4 text-gray-600" />
                    </button>
                    <input
                      type="number"
                      value={quantities[product.id] || 1}
                      onChange={(e) => handleQuantityChange(product.id, parseInt(e.target.value) || 1)}
                      className="w-14 h-10 border-t border-b border-gray-200 text-center outline-none text-sm"
                      min="1"
                      max={variant.stock || product.stock || 1}
                    />
                    <button
                      onClick={() => handleQuantityChange(product.id, (quantities[product.id] || 1) + 1)}
                      className="w-10 h-10 border border-gray-200 rounded-full flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 transition-all duration-200"
                      disabled={(quantities[product.id] || 1) >= (variant.stock || product.stock || 1)}
                    >
                      <Plus className="w-4 h-4 text-gray-600" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  {discount > 0 && (
                    <p className="text-xs text-gray-500 line-through">
                      Rp{itemPrice.toLocaleString('id-ID')}
                    </p>
                  )}
                  <p className="text-sm font-medium text-gray-800">
                    Rp{(discountedPrice * qty).toLocaleString('id-ID')}
                  </p>
                </div>
              </div>
            );
          })}
          <div className="border-t pt-4">
            <h3 className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
              <CreditCard className="w-5 h-5 text-yellow-500" />
              Metode Pembayaran
            </h3>
            <div className="flex gap-4 flex-wrap">
              {deliveryFeeData?.payment_methods && (
                <>
                  {deliveryFeeData.payment_methods.cod?.available && (
                    <motion.div
                      key="cod"
                      whileHover={{ scale: 1.05 }}
                      className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all duration-200 ${
                        paymentMethod === 'cod' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200'
                      }`}
                      onClick={() => {
                        setPaymentMethod('cod');
                        setSelectedPaymentChannel('');
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-yellow-500" />
                        <span className="text-sm font-medium text-gray-800">Bayar di Tempat</span>
                      </div>
                      {paymentMethod === 'cod' && (
                        <span className="text-xs text-yellow-600 mt-1 block">Dipilih</span>
                      )}
                    </motion.div>
                  )}
                  {!isPickupOnly && deliveryFeeData.payment_methods.balance?.available && (
                    <motion.div
                      key="balance"
                      className={`flex-1 p-4 rounded-lg border relative bg-black bg-opacity-50 cursor-not-allowed transition-all duration-200 border-gray-200`}
                      title="Metode ini belum tersedia untuk pengiriman"
                    >
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-gray-500" />
                        <span className="text-sm font-medium text-gray-800">
                          {deliveryFeeData.payment_methods.balance.name} (Rp{deliveryFeeData.payment_methods.balance.balance.toLocaleString('id-ID')})
                        </span>
                      </div>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">
                        BELUM TERSEDIA
                      </span>
                    </motion.div>
                  )}
                  {!isPickupOnly && deliveryFeeData.payment_methods.xendit?.channels?.some((ch) => ch.available) && (
                    <motion.div
                      key="xendit"
                      className={`flex-1 p-4 rounded-lg border relative bg-black bg-opacity-50 cursor-not-allowed transition-all duration-200 border-gray-200`}
                      title="Metode ini belum tersedia untuk pengiriman"
                    >
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-gray-500" />
                        <span className="text-sm font-medium text-gray-800">Pembayaran Digital</span>
                      </div>
                      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white">
                        BELUM TERSEDIA
                      </span>
                    </motion.div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="space-y-4">
            {deliveryFeeData?.sellers?.map((seller) => (
              <div key={seller.seller_id} className="border-t pt-4">
                <p className="text-sm font-medium text-gray-800">{seller.store_name || 'Toko Tidak Diketahui'}</p>
                <div className="flex justify-between text-sm text-gray-600 mt-2">
                  <span>Subtotal Produk</span>
                  <span>Rp{(seller.total_produk || 0).toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Biaya Ongkir</span>
                  <span>
                    {seller.delivery_fee >= 0
                      ? `Rp${seller.delivery_fee.toLocaleString('id-ID')}`
                      : 'Tidak Tersedia'}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-gray-800 mt-2">
                  <span>Total</span>
                  <span>Rp{(seller.total_semua || 0).toLocaleString('id-ID')}</span>
                </div>
              </div>
            ))}
            <div className="flex justify-between text-lg font-semibold text-gray-800 pt-4 border-t">
              <span>Total Keseluruhan</span>
              <span>Rp{(calculateTotal() || 0).toLocaleString('id-ID')}</span>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handlePlaceOrder}
            disabled={isLoading}
            className={`w-full bg-yellow-500 text-white text-sm font-medium py-3 rounded-lg hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-all duration-200 flex items-center justify-center ${
              isLoading ? 'cursor-not-allowed opacity-50' : ''
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                Memproses...
              </>
            ) : (
              'Buat Pesanan'
            )}
          </motion.button>
        </>
      )}
    </div>
  </motion.section>
);

// Main Checkout Component
export default function Checkout() {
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
    setCaptchaToken,
    pickupMethods,
    navigate,
  } = useCheckout();

  return (
    <HelmetProvider>
      <Helmet>
        <title>Checkout - CIHUY STORE</title>
        <meta name="description" content="Selesaikan pembelian Anda di CIHUY STORE." />
      </Helmet>
      <div className="min-h-screen bg-gray-50 flex flex-col px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <SweetAlert
            icon="error"
            title="Error"
            text={error}
            confirmButtonText="OK"
            onClose={() => setError(null)}
          />
        )}
        {success && (
          <SweetAlert
            icon="success"
            title="Sukses"
            text="Pesanan Anda telah berhasil dibuat. Anda akan menerima Email konfirmasi segera."
            confirmButtonText="OK"
            timer={3000}
            timerProgressBar={true}
            onClose={() => {
              setSuccess(false);
              navigate('/statuspesanan');
            }}
          />
        )}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-yellow-500 animate-spin" />
            <p className="mt-4 text-gray-600">Memuat...</p>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto w-full flex flex-col lg:flex-row gap-8">
            <div className="w-full lg:w-2/5 space-y-8">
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
              <ReCaptcha
                sitekey={RECAPTCHA_SITE_KEY}
                onCaptchaChange={setCaptchaToken}
              />
            </div>
            <OrderSummary
              products={products}
              quantities={quantities}
              deliveryFeeData={deliveryFeeData}
              paymentMethod={paymentMethod}
              setPaymentMethod={setPaymentMethod}
              setSelectedPaymentChannel={setSelectedPaymentChannel}
              isPickupOnly={isPickupOnly}
              calculateTotal={calculateTotal}
              pickupMethods={pickupMethods}
              handleQuantityChange={handleQuantityChange}
              isLoading={isLoading}
              handlePlaceOrder={handlePlaceOrder}
            />
          </div>
        )}
      </div>
    </HelmetProvider>
  );
}