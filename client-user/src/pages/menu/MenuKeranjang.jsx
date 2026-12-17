import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { FaImage, FaShoppingCart, FaSpinner } from 'react-icons/fa';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import SweetAlert from '../../Ui/SweetAlert';
import { useMenuKeranjang } from '../../hooks/Menu/useMenuKeranjang';
import { formatPrice, parseImageUrls } from '../../utils/Menu/MenuKeranjangUtils';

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

  const selectableCount = cartItems.filter((item) => !item.isOwnProduct).length;
  const desktopGroups = cartItems.reduce((groups, item) => {
    const seller = item.sellerName || 'Toko UMKM';
    if (!groups[seller]) groups[seller] = [];
    groups[seller].push(item);
    return groups;
  }, {});

  return (
    <HelmetProvider>
      <Helmet>
        <title>Keranjang Belanja - CIHUY STORE</title>
        <meta
          name="description"
          content="Lihat dan kelola produk di keranjang belanja Anda. Checkout sekarang untuk melanjutkan pembelian!"
        />
      </Helmet>

      <div className="min-h-screen bg-[#FFFDF7] py-8 px-4 sm:px-6 lg:px-8">
        {showDeleteSuccess ? (
          <SweetAlert
            icon="success"
            title="Berhasil!"
            text="Item berhasil dihapus dari keranjang."
            confirmButtonText="OK"
            onClose={() => setShowDeleteSuccess(false)}
          />
        ) : null}

        {showStockAlert ? (
          <SweetAlert
            icon="warning"
            title="Stok Terbatas!"
            text={stockAlertMessage}
            confirmButtonText="OK"
            onClose={() => setShowStockAlert(false)}
          />
        ) : null}

        {error ? (
          <SweetAlert
            icon="error"
            title="Gagal!"
            text={error}
            confirmButtonText="Tutup"
            onClose={() => setError(null)}
          />
        ) : null}

        <div className="max-w-5xl mx-auto space-y-6 lg:hidden">
          <div className="bg-white border border-[#DDE5EA] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C] uppercase mb-1">
                KERANJANG BELANJA
              </span>
              <h1 className="text-2xl font-extrabold text-[#24333C] tracking-tight">
                Produk Pilihan UMKM
              </h1>
            </div>
            <span className="px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] text-xs font-bold text-[#24333C]">
              {cartItems.length} Produk di Keranjang
            </span>
          </div>

          {loading ? (
            <div className="bg-white border border-[#DDE5EA] rounded-2xl py-20 text-center space-y-3">
              <FaSpinner className="animate-spin text-[#F47321] text-3xl mx-auto" />
              <p className="text-xs font-semibold text-[#526470]">Memuat Keranjang...</p>
            </div>
          ) : cartItems.length > 0 ? (
            <>
              <div className="flex items-center justify-between bg-white border border-[#DDE5EA] rounded-2xl px-5 py-3.5">
                <label className="inline-flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectableCount > 0 && selectedItems.length === selectableCount}
                    onChange={handleSelectAll}
                    className="w-4 h-4 accent-[#F47321] rounded border-[#DDE5EA]"
                  />
                  <span className="text-xs sm:text-sm font-bold text-[#24333C]">
                    Pilih Semua ({selectedItems.length}/{selectableCount})
                  </span>
                </label>
              </div>

              <div className="space-y-3">
                {cartItems.map((item) => {
                  const images = parseImageUrls(item.imageUrl);
                  const currentImageIndex = currentImageIndices[item.id] || 0;
                  const currentImage = images.length > 0 ? images[currentImageIndex] : null;

                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-[#DDE5EA] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#24333C]/40 transition-colors"
                    >
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(item.id)}
                          onChange={() => handleSelectItem(item.id)}
                          className="w-4 h-4 mt-2 accent-[#F47321] rounded border-[#DDE5EA] shrink-0"
                          disabled={item.isOwnProduct}
                        />
                        <div
                          onClick={() => handleProductClick(item.productId, item.productName)}
                          className="w-20 h-20 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] overflow-hidden shrink-0 cursor-pointer flex items-center justify-center"
                        >
                          {currentImage ? (
                            <img
                              src={currentImage}
                              alt={item.productName}
                              className="w-full h-full object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <FaImage className="text-[#8EA8C3] text-2xl" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0 space-y-1">
                          <span className="text-[11px] font-bold text-[#526470]">
                            {item.sellerName}
                          </span>
                          <h3
                            onClick={() => handleProductClick(item.productId, item.productName)}
                            className="font-bold text-sm text-[#24333C] line-clamp-2 cursor-pointer hover:text-[#F47321]"
                          >
                            {item.productName}
                          </h3>
                          {item.variantName ? (
                            <p className="text-xs text-[#526470]">Varian: {item.variantName}</p>
                          ) : null}
                          {item.isOwnProduct ? (
                            <span className="inline-block px-2 py-0.5 rounded-full bg-[#FFEEB3] border border-[#24333C]/20 text-[10px] font-bold text-[#24333C]">
                              Produk Toko Anda
                            </span>
                          ) : null}
                          <div className="flex items-baseline gap-2 pt-1">
                            <span className="text-base font-extrabold text-[#F47321] tabular-nums">
                              Rp {formatPrice(item.finalPrice * item.qty)}
                            </span>
                            {item.isDiscounted ? (
                              <span className="text-xs text-[#8EA8C3] line-through tabular-nums">
                                Rp {formatPrice(item.basePrice * item.qty)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#DDE5EA]">
                        <div className="flex items-center gap-2">
                          <select
                            value={pickupMethods[item.id] || 'diantar'}
                            onChange={(e) => handlePickupMethodChange(item.id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-xs font-semibold text-[#24333C]"
                            disabled={item.isOwnProduct}
                          >
                            <option value="diantar">Diantar</option>
                            <option value="diambil">Diambil</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            disabled={deletingItemId === item.id}
                            className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                            title="Hapus Item"
                          >
                            {deletingItemId === item.id ? (
                              <FaSpinner className="animate-spin text-xs" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-[#526470]">Stok: {item.stock}</span>
                          <div className="inline-flex items-center border border-[#DDE5EA] rounded-xl bg-[#F8FAFC] p-0.5">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.id, item.qty - 1)}
                              disabled={item.qty <= 1 || item.isOwnProduct}
                              className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#24333C] hover:bg-white disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-[#24333C] tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(item.id, item.qty + 1)}
                              disabled={item.qty >= item.stock || item.isOwnProduct}
                              className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#24333C] hover:bg-white disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sticky Summary Bar */}
              <div className="bg-white border border-[#24333C] rounded-2xl p-4 sm:p-5 sticky bottom-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-xs sm:text-sm font-bold text-[#526470]">
                    Total Terpilih ({selectedItems.length} barang):
                  </span>
                  <span className="text-xl font-extrabold text-[#F47321] tabular-nums">
                    Rp {formatPrice(calculateTotal())}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={selectedItems.length === 0}
                  className="px-6 py-3 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-45 cursor-pointer"
                >
                  Lanjut Checkout ({selectedItems.length})
                </button>
              </div>
            </>
          ) : (
            <div className="bg-white border border-[#DDE5EA] rounded-2xl p-12 text-center space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center mx-auto">
                <FaShoppingCart className="text-[#F47321] text-2xl" />
              </div>
              <h2 className="text-base font-extrabold text-[#24333C]">Keranjang Anda Kosong</h2>
              <p className="text-xs text-[#526470] max-w-sm mx-auto">
                Tambahkan produk UMKM favorit Anda ke keranjang untuk mulai berbelanja!
              </p>
              <button
                type="button"
                onClick={handleShopNow}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Belanja Sekarang</span>
              </button>
            </div>
          )}
        </div>

        <section className="hidden lg:block max-w-7xl mx-auto">
          <h1 className="mb-5 text-2xl font-extrabold tracking-tight text-[#24333C]">Keranjang Belanja ({cartItems.length} Produk)</h1>
          {loading ? (
            <div className="rounded-2xl border border-[#DDE5EA] bg-white py-20 text-center text-sm font-semibold text-[#526470]">Memuat keranjang...</div>
          ) : cartItems.length ? (
            <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-7">
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#DDE5EA] bg-white px-5 py-4">
                  <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-bold text-[#24333C]">
                    <input type="checkbox" checked={selectableCount > 0 && selectedItems.length === selectableCount} onChange={handleSelectAll} className="h-4 w-4 accent-[#F47321]" />
                    Pilih Semua ({selectedItems.length}/{selectableCount})
                  </label>
                </div>
                {Object.entries(desktopGroups).map(([sellerName, items]) => (
                  <section key={sellerName} className="rounded-2xl border border-[#DDE5EA] bg-white p-5">
                    <header className="mb-3 flex items-center justify-between border-b border-[#DDE5EA] pb-3">
                      <h2 className="text-sm font-extrabold text-[#24333C]">{sellerName}</h2>
                      <span className="rounded-lg bg-[#ECF7F3] px-3 py-1 text-[11px] font-bold text-[#0D7A52]">{items.length} produk</span>
                    </header>
                    <div className="divide-y divide-[#DDE5EA]">
                      {items.map((item) => {
                        const image = parseImageUrls(item.imageUrl)[0];
                        return <article key={item.id} className="flex items-center gap-4 py-3.5">
                          <input type="checkbox" checked={selectedItems.includes(item.id)} onChange={() => handleSelectItem(item.id)} disabled={item.isOwnProduct} aria-label={`Pilih ${item.productName}`} className="h-4 w-4 accent-[#F47321]" />
                          <button type="button" onClick={() => handleProductClick(item.productId, item.productName)} className="h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl border border-[#DDE5EA] bg-[#F8FAFC]">
                            {image ? <img src={image} alt={item.productName} className="h-full w-full object-contain" loading="lazy" /> : <FaImage className="m-auto text-2xl text-[#8EA8C3]" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <button type="button" onClick={() => handleProductClick(item.productId, item.productName)} className="block max-w-full truncate text-left text-sm font-bold text-[#24333C] hover:text-[#F47321]">{item.productName}</button>
                            <p className="mt-1 text-xs text-[#526470]">{item.variantName ? `Varian: ${item.variantName}` : 'Produk UMKM lokal'}</p>
                            <p className="mt-1 text-base font-extrabold text-[#F47321]">Rp {formatPrice(item.finalPrice * item.qty)}</p>
                          </div>
                          <select value={pickupMethods[item.id] || 'diantar'} onChange={(event) => handlePickupMethodChange(item.id, event.target.value)} aria-label={`Metode penerimaan ${item.productName}`} className="rounded-lg border border-[#DDE5EA] bg-white px-2.5 py-2 text-xs font-semibold text-[#24333C]" disabled={item.isOwnProduct}>
                            <option value="diantar">Diantar</option><option value="diambil">Ambil di toko</option>
                          </select>
                          <div className="flex items-center rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] p-0.5">
                            <button type="button" onClick={() => handleQuantityChange(item.id, item.qty - 1)} disabled={item.qty <= 1 || item.isOwnProduct} aria-label={`Kurangi ${item.productName}`} className="h-7 w-7 rounded-md hover:bg-white disabled:opacity-40"><Minus className="mx-auto h-3 w-3" /></button>
                            <span className="min-w-8 text-center text-xs font-bold tabular-nums text-[#24333C]">{item.qty}</span>
                            <button type="button" onClick={() => handleQuantityChange(item.id, item.qty + 1)} disabled={item.qty >= item.stock || item.isOwnProduct} aria-label={`Tambah ${item.productName}`} className="h-7 w-7 rounded-md hover:bg-white disabled:opacity-40"><Plus className="mx-auto h-3 w-3" /></button>
                          </div>
                          <button type="button" onClick={() => handleDeleteItem(item.id)} disabled={deletingItemId === item.id} aria-label={`Hapus ${item.productName}`} className="rounded-lg p-2 text-[#526470] hover:bg-red-50 hover:text-[#C82828] disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                        </article>;
                      })}
                    </div>
                  </section>
                ))}
              </div>
              <aside className="sticky top-6 rounded-2xl border border-[#DDE5EA] bg-white p-6">
                <h2 className="mb-4 text-lg font-extrabold text-[#24333C]">Ringkasan Belanja</h2>
                <div className="flex justify-between border-b border-[#DDE5EA] pb-4 text-sm text-[#526470]">
                  <span>Total produk terpilih ({selectedItems.length})</span><span className="font-semibold text-[#24333C]">Rp {formatPrice(calculateTotal())}</span>
                </div>
                <div className="flex justify-between py-4 text-base font-extrabold text-[#F47321]"><span>Total belanja</span><span>Rp {formatPrice(calculateTotal())}</span></div>
                <button type="button" onClick={handleCheckout} disabled={!selectedItems.length} className="w-full rounded-xl bg-[#F47321] px-5 py-3.5 text-sm font-bold text-white transition-colors hover:bg-[#D96218] disabled:cursor-not-allowed disabled:opacity-45">Lanjut ke Checkout →</button>
              </aside>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#DDE5EA] bg-white p-12 text-center">
              <FaShoppingCart className="mx-auto mb-3 text-3xl text-[#F47321]" />
              <h2 className="text-lg font-extrabold text-[#24333C]">Keranjang Anda Kosong</h2>
              <p className="mt-2 text-sm text-[#526470]">Tambahkan produk UMKM untuk mulai berbelanja.</p>
              <button type="button" onClick={handleShopNow} className="mt-5 rounded-xl bg-[#F47321] px-5 py-2.5 text-sm font-bold text-white">Belanja Sekarang</button>
            </div>
          )}
        </section>
      </div>
    </HelmetProvider>
  );
};

export default MenuKeranjang;
