import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAllProducts } from '../api/ProductGet';
import Menu from './Menu';
import Banner from '../pages/content/BannerEvent/Banner';
import MenuKategori from './MenuKategori';
import Produk from '../pages/content/produk/ListProdukRekomndasi';
import HasilShort from '../pages/content/produk/ProdukShort';
import ListSeller from '../pages/content/Selller/ListSeller';
import DirectionsArrow from '../Ui/DirectionsArrow';

const banners = [];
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
  if (!imageData) return ['https://via.placeholder.com/300/200?text=No+Image'];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return ['https://via.placeholder.com/300/200?text=No+Image'];
};

export default function Beranda() {
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);
  const [products, setProducts] = useState([]);
  const [displayedProducts, setDisplayedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [notificationPermission, setNotificationPermission] = useState('default');

  useEffect(() => {
    const handleNotificationPermission = async () => {
      if (!('Notification' in window)) return;

      if (Notification.permission !== 'granted') {
        setTimeout(async () => {
          const permission = await Notification.requestPermission();
          setNotificationPermission(permission);
        }, 3000);
      } else {
        setNotificationPermission('granted');
      }
    };

    handleNotificationPermission();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getAllProducts();
        const formattedProducts = data.products.map((product) => ({
          id: String(product.id), // Ensure string
          name: String(product.product_name || 'Unnamed Product'), // Ensure string
          product_name: String(product.product_name || 'Unnamed Product'),
          price: Number(product.product_price ?? product.finalPrice ?? 0),
          finalPrice: Number(product.finalPrice ?? product.product_price ?? 0),
          product_price: Number(product.product_price ?? 0),
          originalPrice: Number(product.product_price ?? 0),
          discountPercentage: Number(product.discountPercentage ?? 0),
          avg_rating: Number(product.avg_rating ?? 0),
          rating: Number(product.avg_rating ?? 0), // Map for ProductDesign
          terjual: Number(product.terjual ?? product.total_sold ?? 0),
          sold: Number(product.terjual ?? product.total_sold ?? 0), // Map for ProductDesign
          stock: Number(Math.max(product.stock ?? product.finalStock ?? 0, 0)),
          finalStock: Number(Math.max(product.finalStock ?? product.stock ?? 0, 0)),
          seller_name: String(product.seller_name || product.seller || 'Toko Tidak Diketahui'),
          seller: String(product.seller_name || product.seller || 'Toko Tidak Diketahui'), // Map for ProductDesign
          images: parseImageUrls(product.product_image_url), // Use parseImageUrls
          product_image_url: parseImageUrls(product.product_image_url)[0] || undefined, // Single string for ProductDesign
          image: parseImageUrls(product.product_image_url)[0] || undefined, // Single string for ProductDesign
          distanceInKm: product.distanceInKm !== null ? Number(product.distanceInKm) : null,
          variants: (product.variants || []).map((variant) => ({
            id: String(variant.id), // Ensure string
            name: String(variant.variant_name || 'Unnamed Variant'), // Ensure string
            variant_name: String(variant.variant_name || 'Unnamed Variant'),
            price: Number(variant.variant_price ?? 0),
            final_price: Number(variant.final_price ?? variant.variant_price ?? 0),
            variant_price: Number(variant.variant_price ?? 0),
            original_price: Number(variant.original_price ?? variant.variant_price ?? 0),
            discountPercentage: Number(variant.applied_discount ?? variant.discountPercentage ?? 0),
            applied_discount: Number(variant.applied_discount ?? 0),
            image: parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined, // Single string
            variant_image_url: parseImageUrls(variant.variant_image_url || product.product_image_url)[0] || undefined,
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
          setError(err.error || 'Gagal memuat produk');
          setLoading(false);
        }, 500);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    if (banners.length > 0) {
      const interval = setInterval(() => {
        setCurrentBannerIndex((prev) => (prev + 1) % banners.length);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, []);

  const handleLoadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
      const nextPage = page + 1;
      const startIndex = page * productsPerPage;
      const endIndex = Math.min(startIndex + productsPerPage, products.length);
      const newProducts = products.slice(0, endIndex);
      setDisplayedProducts(newProducts);
      setPage(nextPage);
      setLoadingMore(false);
    }, 500);
  };

  if (error) {
    return (
      <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen flex items-center justify-center">
        <div className="h-6 w-64 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  const recommendedProducts = products.slice(0, 6);

  return (
    <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen text-gray-800 font-inter">
      <Menu />
      <Banner
        banners={banners}
        currentBannerIndex={currentBannerIndex}
        handlePrev={() => setCurrentBannerIndex((prev) => (prev - 1 + banners.length) % banners.length)}
        handleNext={() => setCurrentBannerIndex((prev) => (prev + 1) % banners.length)}
        setCurrentBannerIndex={setCurrentBannerIndex}
      />
      <MenuKategori loading={false} />
      <hr className="border-t-4 border-yellow-200 mx-4 sm:mx-6 md:mx-8 my-10" />
      <HasilShort />
      <hr className="border-t-4 border-yellow-200 mx-4 sm:mx-6 md:mx-8 my-10" />
      <Produk title="REKOMENDASI UNTUK KAMU" products={recommendedProducts} loading={loading} />
      <hr className="border-t-4 border-yellow-200 mx-4 sm:mx-6 md:mx-8 my-10" />
      <Produk title="All" products={displayedProducts} loading={loading} />
      {products.length > displayedProducts.length && (
        <div className="px-4 sm:mx-6 md:px-8 py-6 text-center">
          {loadingMore ? (
            <Produk.SkeletonSectionProduk
              title="Loading More"
              count={Math.min(products.length - displayedProducts.length, productsPerPage)}
            />
          ) : (
            <motion.button
              onClick={handleLoadMore}
              className="bg-gradient-to-r from-yellow-400 to-yellow-500 text-white font-poppins font-semibold px-6 py-3 rounded-full hover:from-yellow-500 hover:to-yellow-600 transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-yellow-500"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Lihat lebih banyak produk"
            >
              Lihat Yang Lain...
            </motion.button>
          )}
        </div>
      )}
      <hr className="border-t-4 border-yellow-200 mx-4 sm:mx-6 md:mx-8 my-10" />
      <DirectionsArrow />
      <ListSeller title="DAFTAR TOKO BARU" />
    </div>
  );
}