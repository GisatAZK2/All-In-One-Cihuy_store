import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag, ImageOff } from 'lucide-react';
import { getWishlist, toggleWishlist } from '../../api/WishlistGet';

const slugify = (s = '') =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const wishlistItems = await getWishlist();
      setItems(wishlistItems);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Wishlist gagal dimuat. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (productId) => {
    try {
      const result = await toggleWishlist(productId);
      if (result.wishlisted === false) {
        setItems((prev) => prev.filter((item) => item.product_id !== productId));
      }
      setError('');
    } catch (removeError) {
      setError(removeError.message || 'Produk gagal dihapus dari wishlist. Silakan coba lagi.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-[#DDE5EA] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FFEEB3] border border-[#24333C]/20 text-[#24333C] uppercase mb-1">
              FAVORIT PEMBELI
            </span>
            <h1 className="text-2xl font-extrabold text-[#24333C] flex items-center gap-2 tracking-tight">
              <Heart className="w-5 h-5 text-[#F47321] fill-[#F47321]" /> Wishlist Produk UMKM Saya
            </h1>
            <p className="text-xs text-[#526470] mt-1">Simpan produk favorit Anda dan checkout kapan saja.</p>
          </div>
          <span className="px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] text-xs font-bold text-[#24333C]">
            {items.length} Produk Tersimpan
          </span>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-72 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse" />
            ))}
          </div>
        ) : !items.length ? (
          <div className="bg-white p-12 rounded-2xl border border-[#DDE5EA] text-center space-y-3">
            <div className="h-14 w-14 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center mx-auto">
              <Heart className="w-6 h-6 text-[#F47321]" />
            </div>
            <h2 className="text-base font-extrabold text-[#24333C]">Wishlist Anda Masih Kosong</h2>
            <p className="text-xs text-[#526470] max-w-sm mx-auto">
              Tandai produk lokal favorit Anda untuk membandingkan harga dan membelinya nanti.
            </p>
            <Link
              to="/home"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors"
            >
              <ShoppingBag className="w-4 h-4" /> Jelajahi Produk UMKM
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => {
              const p = item.product;
              const img = Array.isArray(p?.product_image_url)
                ? p.product_image_url[0]
                : typeof p?.product_image_url === 'string'
                  ? p.product_image_url.split(',')[0]
                  : '';
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#DDE5EA] overflow-hidden flex flex-col justify-between hover:border-[#24333C] transition-colors"
                >
                  <div className="aspect-[4/3] bg-[#F8FAFC] border-b border-[#DDE5EA] flex items-center justify-center overflow-hidden">
                    {img ? (
                      <img src={img} alt={p?.product_name || 'Produk'} className="w-full h-full object-contain" />
                    ) : (
                      <ImageOff className="w-8 h-8 text-[#8EA8C3]" />
                    )}
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-sm text-[#24333C] line-clamp-2 min-h-[40px]">
                        {p?.product_name || 'Produk UMKM'}
                      </h3>
                      <p className="text-base font-extrabold text-[#F47321] mt-1 tabular-nums">
                        Rp {Number(p?.product_price || 0).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-[#DDE5EA]">
                      <Link
                        to={`/detail/produk/${slugify(p?.product_name || 'produk')}/${item.product_id}`}
                        className="flex-1 text-center py-2 rounded-xl bg-[#24333C] hover:bg-[#1B272E] text-white text-xs font-bold transition-colors"
                      >
                        Lihat Produk
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleRemove(item.product_id)}
                        className="h-8 w-8 rounded-xl border border-[#DDE5EA] hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                        aria-label="Hapus dari wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
