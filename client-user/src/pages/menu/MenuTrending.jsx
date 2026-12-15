import { HelmetProvider, Helmet } from '@/components/legacy-head';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../handlers/keranjangCount';
import SweetAlert from '../../Ui/SweetAlert';
import { useTrending } from '../../hooks/Menu/useMenuTrending';
import { parseImageUrls, formatPrice, sanitizeName } from '../../utils/productUtils';
import { AddToCart } from '../../api/CartGet';

const ProductCardSkeleton = () => (
  <div className="bg-white rounded-2xl shadow-lg p-4 animate-pulse flex flex-col">
    <div className="w-full h-40 bg-gray-200 rounded-xl mb-4" />
    <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
    <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
    <div className="h-5 bg-gray-200 rounded w-1/3" />
  </div>
);

const ProductDesign = ({ product, trending = false }) => {
  const navigate = useNavigate();
  const { refreshCartCount } = useCart();
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [addToCartLoading, setAddToCartLoading] = useState(false);
  const [addToCartError, setAddToCartError] = useState(null);
  const [addToCartSuccess, setAddToCartSuccess] = useState(false);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [showStockEmptyAlert, setShowStockEmptyAlert] = useState(false);

  const productName = product.product_name || 'Unnamed Product';
  const productId = product.id;
  const allImages = parseImageUrls(product.product_image_url);
  const finalPrice = Number(product.finalPrice) || 0;
  const originalPrice = Number(product.product_price) || 0;
  const discountPercentage = Number(product.discountPercentage) || 0;
  const flashSale = Boolean(product.flashSale);
  const stock = Math.max(Number(product.stock) || 0, 0);
  const rating = Number(product.avg_rating) || 0;
  const totalRatings = Number(product.total_ratings) || 0;
  const totalSold = Number(product.totalSold) || 0;
  const sellerName = product.seller_name || 'Unknown Seller';

  useEffect(() => {
    if (allImages.length > 0) {
      const image = new Image();
      image.src = allImages[0];
      image.onload = () => setIsImageLoading(false);
      image.onerror = () => setIsImageLoading(false);
    } else {
      setIsImageLoading(false);
    }
  }, [allImages]);

  const handleProductClick = () => {
    navigate(`/detail/produk/${sanitizeName(productName)}/${productId}`);
  };

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (stock <= 0) {
      setShowStockEmptyAlert(true);
      return;
    }
    if (localStorage.getItem('isLoggedIn') !== 'true') {
      setShowLoginAlert(true);
      return;
    }
    setAddToCartLoading(true);
    setAddToCartError(null);
    try {
      await AddToCart({ productId, qty: 1 });
      await refreshCartCount();
      setAddToCartSuccess(true);
    } catch (err) {
      if (err.message?.includes('Autentikasi gagal')) {
        navigate('/login');
      } else {
        setAddToCartError(err.message || 'Gagal menambahkan ke keranjang');
      }
    } finally {
      setAddToCartLoading(false);
    }
  };

  const NoImage = () => (
    <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center rounded-xl">
      <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span className="text-gray-500 text-xs font-inter">Gambar Tidak Tersedia</span>
    </div>
  );

  return (
    <>
      <div
        className={`bg-white rounded-2xl overflow-hidden transition-all duration-200 border ${trending ? 'border-[#24333C]/30 hover:border-[#24333C]' : 'border-[#DCE3E9] hover:border-[#24333C]'}`}
        role="article"
        aria-label={`Produk ${productName}`}
      >
        <div className="relative w-full h-44 overflow-hidden cursor-pointer bg-[#F8FAFC] border-b border-[#DCE3E9]" onClick={handleProductClick}>
          {isImageLoading && (
            <div className="absolute inset-0 bg-[#F8FAFC] animate-pulse flex items-center justify-center">
              <div className="w-6 h-6 rounded-full border-2 border-[#DCE3E9] border-t-[#F47321] animate-spin" />
            </div>
          )}
          {allImages[0] ? (
            <img
              loading="lazy"
              src={allImages[0]}
              alt={`Gambar produk ${productName}`}
              className="w-full h-full object-contain"
              onLoad={() => setIsImageLoading(false)}
              onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
            />
          ) : (
            <NoImage />
          )}
          {flashSale && (
            <div className="absolute top-2 right-2 bg-[#FEF2F2] text-[#C82828] border border-[#FECACA] text-[10px] font-bold px-2 py-0.5 rounded-[6px]">
              FLASH SALE
            </div>
          )}
          {discountPercentage > 0 && !flashSale && (
            <div className="absolute top-2 right-2 bg-[#FFEEB3] text-[#24333C] border border-[#24333C]/20 text-[10px] font-bold px-2 py-0.5 rounded-[6px]">
              -{discountPercentage}%
            </div>
          )}
          {trending && (
            <div className="absolute top-2 left-2 bg-[#24333C] text-[#FFEEB3] text-[10px] font-bold px-2 py-0.5 rounded-[6px]">
              #{product.ranking} Trending
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col flex-1">
          <div onClick={handleProductClick} className="cursor-pointer space-y-1.5">
            <h3 className="font-bold text-[#24333C] text-sm line-clamp-2 text-left">
              {productName}
            </h3>
            <div className="flex items-center justify-between text-base font-extrabold">
              <span className="text-[#F47321]">Rp {formatPrice(finalPrice)}</span>
              {discountPercentage > 0 && (
                <span className="text-[#526470] text-xs line-through">Rp {formatPrice(originalPrice)}</span>
              )}
            </div>
            <div className="text-xs text-[#526470] truncate">{sellerName}</div>
            <div className="flex items-center justify-between text-xs text-[#526470]">
              <span>Stok: {stock}</span>
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <svg
                    key={i}
                    className={`w-3 h-3 ${i < Math.floor(rating) ? 'text-[#F47321]' : 'text-[#DCE3E9]'}`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
                {totalRatings > 0 && <span className="ml-1">({totalRatings})</span>}
              </div>
            </div>
            {totalSold > 0 && (
              <div className="text-[11px] font-medium text-[#0D7A52]">Terjual: {totalSold.toLocaleString('id-ID')}</div>
            )}
          </div>
          <div className="flex justify-end mt-3">
            <button
              onClick={handleAddToCart}
              disabled={addToCartLoading || stock <= 0}
              className={`w-full py-2 rounded-[8px] text-xs font-bold text-white flex items-center justify-center cursor-pointer ${addToCartLoading || stock <= 0
                ? 'bg-[#DCE3E9] text-[#526470] cursor-not-allowed'
                : 'bg-[#F47321] hover:bg-[#D96218]'
                } transition-colors`}
              aria-label={`Tambah ${productName} ke keranjang`}
            >
              {addToCartLoading ? (
                <svg className="w-5 h-5 animate-spin mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6h2z"
                  />
                </svg>
              ) : (
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              )}
              Tambah
            </button>
          </div>
        </div>
      </div>
      {addToCartSuccess && (
        <SweetAlert
          icon="success"
          title="Berhasil!"
          text={`${productName} telah ditambahkan ke keranjang`}
          confirmButtonText="OK"
          timer={3000}
          timerProgressBar={true}
          onClose={() => setAddToCartSuccess(false)}
        />
      )}
      {showLoginAlert && (
        <SweetAlert
          icon="warning"
          title="Anda Perlu Login"
          text="Silakan login terlebih dahulu untuk menambahkan produk ke keranjang."
          confirmButtonText="Login"
          onClose={() => {
            setShowLoginAlert(false);
            navigate('/login');
          }}
        />
      )}
      {showStockEmptyAlert && (
        <SweetAlert
          icon="error"
          title="Stok Habis"
          text="Maaf, stok lagi kosong atau telah habis."
          confirmButtonText="OK"
          onClose={() => setShowStockEmptyAlert(false)}
        />
      )}
      {addToCartError && (
        <SweetAlert
          icon="error"
          title="Gagal"
          text={addToCartError}
          confirmButtonText="OK"
          onClose={() => setAddToCartError(null)}
        />
      )}
    </>
  );
};

const Trending = () => {
  const {
    products,
    loading,
    error,
    showErrorAlert,
    setShowErrorAlert,
    personalizationInfo,
  } = useTrending();

  return (
    <HelmetProvider>
      <Helmet>
        <title>Produk Trending - Cihuy Store</title>
        <meta
          name="description"
          content="Jelajahi produk-produk yang sedang trending di Cihuy Store! Temukan barang populer dengan penawaran terbaik."
        />
      </Helmet>
      <div className="px-4 sm:px-6 lg:px-8 py-6 min-h-screen bg-[#FFFDF7] text-[#24333C]">
        <div className="max-w-7xl mx-auto space-y-6">
          <header className="bg-[#FFEEB3] border border-[#24333C]/15 rounded-2xl p-6 sm:p-8 flex items-center justify-start gap-4">
            <div className="h-14 w-14 rounded-xl bg-white border border-[#24333C]/15 p-2 flex items-center justify-center shrink-0">
              <img
                src="/assets/ic-menu/Ic-Trending.gif"
                alt="Ikon Produk Trending"
                className="w-full h-full object-contain"
                onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
              />
            </div>
            <div className="text-left">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-white border border-[#24333C]/15 text-[10px] font-bold uppercase tracking-wider text-[#F47321] mb-1">
                Pilihan Paling Populer
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#24333C]">PRODUK TRENDING SEKARANG</h1>
              {personalizationInfo.personalized ? (
                <p className="text-xs sm:text-sm text-[#24333C]/80 mt-1">
                  Berdasarkan pencarian Anda di kategori "{personalizationInfo.main_category}" (
                  {personalizationInfo.search_keywords_used.join(', ')})
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-[#24333C]/80 mt-1">
                  Produk terlaris dan paling diminati dari pelaku UMKM terpercaya.
                </p>
              )}
            </div>
          </header>

          {showErrorAlert && (
            <SweetAlert
              icon="error"
              title="Gagal Memuat"
              text={error}
              confirmButtonText="OK"
              onClose={() => setShowErrorAlert(false)}
            />
          )}

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[...Array(8)].map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : error ? (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl p-8 text-center">
              <div className="text-[#C82828] text-sm font-semibold">{error}</div>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {products.map((product) => (
                <div key={product.id}>
                  <ProductDesign
                    product={product}
                    trending={true}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-[#DCE3E9] rounded-2xl flex flex-col items-center justify-center py-14 px-6 text-center">
              <img
                src="/assets/ic-animation/Ic-NoTrending.gif"
                alt="Tidak Ada Produk Trending"
                className="w-24 h-24 object-contain"
                onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
              />
              <h2 className="text-lg font-extrabold text-[#24333C] mt-3">
                Belum Ada Produk Trending
              </h2>
              <p className="text-sm text-[#526470] mt-1 max-w-md">
                Cek kembali nanti untuk menemukan produk populer lainnya.
              </p>
            </div>
          )}
        </div>
      </div>
    </HelmetProvider>
  );
};

export default Trending;