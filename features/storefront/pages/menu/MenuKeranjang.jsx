import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { FaImage, FaShoppingCart, FaSpinner } from 'react-icons/fa';
import SweetAlert from '../../Ui/SweetAlert';
import { useMenuKeranjang } from '../../hooks/Menu/useMenuKeranjang';
import { formatPrice, parseImageUrls, sanitizeName } from '../../utils/Menu/MenuKeranjangUtils';

const MenuKeranjang = () => {
  const {
    cartItems,
    selectedItems,
    pickupMethods,
    loading,
    error,
    currentImageIndices,
    showDeleteSuccess,
    showStockAlert,
    stockAlertMessage,
    deletingItemId,
    setShowDeleteSuccess,
    setShowStockAlert,
    setError,
    handleSelectAll,
    handleSelectItem,
    handlePickupMethodChange,
    handleQuantityChange,
    handleDeleteItem,
    handleProductClick,
    handleShopNow,
    handleCheckout,
    calculateTotal,
  } = useMenuKeranjang();

  return (
    <HelmetProvider>
      <Helmet>
        <title>Keranjang Belanja</title>
        <meta
          name="description"
          content="Lihat dan kelola produk di keranjang belanja Anda. Checkout sekarang untuk melanjutkan pembelian!"
        />
      </Helmet>
      <div className="px-4 sm:px-6 md:px-8 py-6 min-h-screen bg-gray-100">
        {showDeleteSuccess && (
          <SweetAlert
            icon="success"
            title="Berhasil!"
            text="Item berhasil dihapus dari keranjang."
            confirmButtonText="OK"
            onClose={() => setShowDeleteSuccess(false)}
          />
        )}
        {showStockAlert && (
          <SweetAlert
            icon="warning"
            title="Stok Terbatas!"
            text={stockAlertMessage}
            confirmButtonText="OK"
            onClose={() => setShowStockAlert(false)}
          />
        )}
        {error && (
          <SweetAlert
            icon="error"
            title="Gagal!"
            text={error}
            confirmButtonText="Coba Lagi"
            onClose={() => {
              setError(null);
              if (error.includes('memuat data keranjang')) {
                // Assuming fetchCart is handled in the hook
              }
            }}
          />
        )}
        {loading ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh]">
            <FaSpinner className="animate-spin text-yellow-500 text-4xl" aria-hidden="true" />
            <span className="mt-4 text-yellow-600 text-lg font-poppins font-medium">
              Memuat Keranjang...
            </span>
          </div>
        ) : cartItems.length > 0 ? (
          <div className="mt-15 space-y-6">
            <div className="flex items-center bg-white rounded-lg p-4 shadow-sm">
              <input
                type="checkbox"
                checked={selectedItems.length === cartItems.filter((item) => !item.isOwnProduct).length}
                onChange={handleSelectAll}
                className="w-5 h-5 text-yellow-500 border-gray-300 rounded focus:ring-yellow-500"
              />
              <span className="ml-3 font-poppins text-sm sm:text-base text-gray-700">
                Pilih Semua ({selectedItems.length}/{cartItems.filter((item) => !item.isOwnProduct).length})
              </span>
            </div>
            <div className="grid gap-4">
              {cartItems.map((item) => {
                const images = parseImageUrls(item.imageUrl);
                const currentImageIndex = currentImageIndices[item.id] || 0;
                const currentImage = images.length > 0 ? images[currentImageIndex] : null;

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-lg shadow-sm p-4 flex items-start space-x-4"
                  >
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item.id)}
                      onChange={() => handleSelectItem(item.id)}
                      className="w-5 h-5 mt-2 text-yellow-500 border-gray-300 rounded focus:ring-yellow-500"
                      disabled={item.isOwnProduct}
                    />
                    <div
                      className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden cursor-pointer relative"
                      onClick={() => handleProductClick(item.productId, item.productName)}
                    >
                      {currentImage ? (
                        <img
                          src={currentImage}
                          alt={`${item.productName}${item.variantName ? ` - ${item.variantName}` : ''}`}
                          className="w-full h-full object-cover transition-opacity duration-500"
                          loading="lazy"
                          onError={(e) => {
                            e.target.src = '/placeholder-image.png';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <FaImage className="text-gray-400 text-3xl" aria-hidden="true" />
                        </div>
                      )}
                      {images.length > 1 && (
                        <div className="absolute bottom-1 left-0 right-0 flex justify-center space-x-1">
                          {images.map((_, index) => (
                            <span
                              key={index}
                              className={`w-2 h-2 rounded-full ${index === currentImageIndex ? 'bg-yellow-500' : 'bg-gray-300'}`}
                            ></span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex justify-between">
                        <div>
                          <p className="text-xs sm:text-sm text-gray-500 font-inter">
                            {item.sellerName}
                          </p>
                          <h3
                            className="font-poppins font-semibold text-gray-900 text-sm sm:text-base line-clamp-2 cursor-pointer"
                            onClick={() => handleProductClick(item.productId, item.productName)}
                          >
                            {item.productName}
                          </h3>
                          {item.isOwnProduct && (
                            <span className="inline-block bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded-full mt-1">
                              Produk Toko Anda
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          disabled={deletingItemId === item.id}
                          className={`flex items-center text-red-500 hover:text-red-600 text-sm font-inter transition-colors ${deletingItemId === item.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {deletingItemId === item.id ? (
                            <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
                          ) : null}
                          {deletingItemId === item.id ? 'Menghapus...' : 'Hapus'}
                        </button>
                      </div>
                      {item.variantName && (
                        <p className="text-xs sm:text-sm text-gray-600 font-inter">
                          Varian: {item.variantName}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-red-500 font-robotoSlab font-bold text-base sm:text-lg">
                          Rp {formatPrice(item.finalPrice * item.qty)}
                        </span>
                        {item.isDiscounted && (
                          <div className="flex items-center gap-2">
                            <span className="text-gray-300">|</span>
                            <span className="text-gray-400 text-xs sm:text-sm line-through">
                              Rp {formatPrice(item.basePrice * item.qty)}
                            </span>
                            <span className="text-yellow-500 text-xs font-medium">
                              ({item.discountPercentage}% OFF)
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleQuantityChange(item.id, item.qty - 1)}
                            className="w-8 h-8 flex items-center justify-center bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 disabled:opacity-50"
                            disabled={item.qty <= 1 || item.isOwnProduct}
                          >
                            -
                          </button>
                          <span className="text-sm font-inter">{item.qty}</span>
                          <button
                            onClick={() => handleQuantityChange(item.id, item.qty + 1)}
                            className="w-8 h-8 flex items-center justify-center bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 disabled:opacity-50"
                            disabled={item.qty >= item.stock || item.isOwnProduct}
                          >
                            +
                          </button>
                        </div>
                        <select
                          value={pickupMethods[item.id] || 'diantar'}
                          onChange={(e) => handlePickupMethodChange(item.id, e.target.value)}
                          className="text-sm font-inter border-gray-300 rounded focus:ring-yellow-500"
                          disabled={item.isOwnProduct}
                        >
                          <option value="diantar">Diantar</option>
                          <option value="diambil">Diambil</option>
                        </select>
                      </div>
                      <span className="text-xs text-gray-500 font-inter">
                        Stok: {item.stock}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="bg-white rounded-lg shadow-lg p-4 sticky bottom-0 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedItems.length === cartItems.filter((item) => !item.isOwnProduct).length}
                    onChange={handleSelectAll}
                    className="w-5 h-5 text-yellow-500 border-gray-300 rounded focus:ring-yellow-500"
                  />
                  <span className="font-poppins text-sm sm:text-base text-gray-700">
                    Total ({selectedItems.length} barang):
                  </span>
                  <span className="font-robotoSlab font-bold text-xl text-red-500">
                    Rp {formatPrice(calculateTotal())}
                  </span>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={selectedItems.length === 0}
                  className="bg-yellow-500 text-white font-poppins font-medium py-2 px-6 rounded-full hover:bg-yellow-600 transition-colors disabled:bg-gray-300"
                >
                  Checkout ({selectedItems.length})
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
            <FaShoppingCart className="text-yellow-500 text-6xl mb-4" aria-hidden="true" />
            <h2 className="text-lg sm:text-xl font-poppins font-semibold text-gray-700">
              Keranjang Anda Kosong
            </h2>
            <p className="text-sm sm:text-base text-gray-500 font-inter mt-2">
              Tambahkan produk ke keranjang untuk memulai belanja!
            </p>
            <button
              onClick={handleShopNow}
              className="mt-4 bg-yellow-500 text-white font-poppins font-medium py-2 px-6 rounded-full hover:bg-yellow-600 transition-colors"
            >
              BELANJA SEKARANG!!
            </button>
          </div>
        )}
      </div>
    </HelmetProvider>
  );
};

export default MenuKeranjang;
