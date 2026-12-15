import { useState, useEffect } from 'react';
import { getAllProducts } from '../api/ProductGet';
import Banner from '../pages/content/BannerEvent/Banner';
import MenuKategori from './MenuKategori';
import Produk from '../pages/content/produk/ListProdukRekomndasi';
import HasilShort from '../pages/content/produk/ProdukShort';
import ListSeller from '../pages/content/Selller/ListSeller';

const productsPerPage = 40;

const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const parseImageUrls = (imageData) => {
  if (!imageData) return [];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return [];
};

export default function Beranda() {
  const [products, setProducts] = useState([]);
  const [displayedProducts, setDisplayedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getAllProducts();
        const formattedProducts = (data.products || []).map((product) => ({
          id: String(product.id),
          name: String(product.product_name || 'Produk UMKM'),
          product_name: String(product.product_name || 'Produk UMKM'),
          price: Number(product.product_price ?? product.finalPrice ?? 0),
          finalPrice: Number(product.finalPrice ?? product.product_price ?? 0),
          product_price: Number(product.product_price ?? 0),
          originalPrice: Number(product.product_price ?? 0),
          discountPercentage: Number(product.discountPercentage ?? 0),
          avg_rating: Number(product.avg_rating ?? 0),
          rating: Number(product.avg_rating ?? 0),
          terjual: Number(product.terjual ?? product.total_sold ?? 0),
          sold: Number(product.terjual ?? product.total_sold ?? 0),
          stock: Number(Math.max(product.stock ?? product.finalStock ?? 0, 0)),
          finalStock: Number(Math.max(product.finalStock ?? product.stock ?? 0, 0)),
          seller_name: String(product.seller_name || product.seller || 'UMKM Lokal'),
          seller: String(product.seller_name || product.seller || 'UMKM Lokal'),
          images: parseImageUrls(product.product_image_url),
          product_image_url: parseImageUrls(product.product_image_url)[0] || undefined,
          image: parseImageUrls(product.product_image_url)[0] || undefined,
          distanceInKm: product.distanceInKm != null && Number.isFinite(Number(product.distanceInKm)) ? Number(product.distanceInKm) : null,
          variants: (product.variants || []).map((variant) => ({
            id: String(variant.id),
            name: String(variant.variant_name || 'Varian'),
            variant_name: String(variant.variant_name || 'Varian'),
            price: Number(variant.variant_price ?? 0),
            final_price: Number(variant.final_price ?? variant.variant_price ?? 0),
            variant_price: Number(variant.variant_price ?? 0),
            original_price: Number(variant.original_price ?? variant.variant_price ?? 0),
            discountPercentage: Number(variant.applied_discount ?? variant.discountPercentage ?? 0),
            applied_discount: Number(variant.applied_discount ?? 0),
            image:
              parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined,
            variant_image_url:
              parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined,
            stock: Number(Math.max(variant.variant_stock ?? 0, 0)),
            variant_stock: Number(Math.max(variant.variant_stock ?? 0, 0)),
          })),
        }));

        const shuffledProducts = shuffleArray(formattedProducts);
        setProducts(shuffledProducts);
        setDisplayedProducts(shuffledProducts.slice(0, productsPerPage));
        setLoading(false);
      } catch (err) {
        setTimeout(() => {
          setError(err?.error || 'Gagal memuat produk');
          setLoading(false);
        }, 400);
      }
    };

    fetchProducts();
  }, []);

  const handleLoadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
      const nextPage = page + 1;
      const endIndex = Math.min(page * productsPerPage, products.length);
      setDisplayedProducts(products.slice(0, endIndex));
      setPage(nextPage);
      setLoadingMore(false);
    }, 300);
  };

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#FECACA] rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-bold text-[#C82828]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-[#F47321] text-white text-xs font-bold cursor-pointer"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </div>
    );
  }

  const recommendedProducts = products.slice(0, 8);

  return (
    <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] pb-12">
      <Banner />
      <MenuKategori loading={false} />

      <div id="katalog-utama" className="pt-2">
        <HasilShort />
      </div>

      <Produk
        title="Rekomendasi Pilihan UMKM"
        badge="Terlaris & Terverifikasi"
        products={recommendedProducts}
        loading={loading}
        seeAllHref="/Trending"
      />

      <Produk
        title="Jelajahi Semua Produk"
        badge={`${displayedProducts.length} Produk`}
        products={displayedProducts}
        loading={loading}
      />

      {products.length > displayedProducts.length ? (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6 text-center">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="px-6 py-3 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs sm:text-sm font-bold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loadingMore ? 'Memuat Produk...' : 'Muat Lebih Banyak Produk'}
          </button>
        </div>
      ) : null}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ListSeller title="Daftar Toko UMKM Pilihan" />
      </div>
    </div>
  );
}
