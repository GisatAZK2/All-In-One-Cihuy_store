import { useEffect, useState } from 'react';
import { getTrendingProducts } from '../../api/ProductGet';
import { parseImageUrls } from '../../utils/productUtils';

const mapToProductFormat = (trendingProducts) => {
  if (!trendingProducts || !Array.isArray(trendingProducts.products)) return [];
  return trendingProducts.products.map((product, index) => {
    const price = Number(product.product_price) || Number(product.price) || 0;
    const finalPrice = Number(product.finalPrice) || Number(product.final_price) || price;
    const discountPercentage = price > 0 ? Math.round(((price - finalPrice) / price) * 100) : 0;
    return {
      id: product.id || `product-${index}-no-variant`,
      product_name: product.product_name || 'Unnamed Product',
      seller_name: product.seller_name || 'Unknown Seller',
      product_image_url: parseImageUrls(product.product_image_url || product.image_url),
      product_price: price,
      finalPrice: finalPrice,
      discountPercentage: discountPercentage,
      flashSale: Boolean(product.flash_sale) || false,
      stock: Math.max(0, Number(product.stock) || Number(product.final_stock) || 0),
      ranking: Number(product.ranking) || index + 1,
      totalSold: Number(product.total_sold) || Number(product.sold_quantity) || 0,
      avg_rating: Number(product.avg_rating) || 0,
      total_ratings: Number(product.total_ratings) || 0,
    };
  });
};

export const useTrending = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [personalizationInfo, setPersonalizationInfo] = useState({
    main_category: '',
    search_keywords_used: [],
    personalized: false,
    date: '',
  });

  useEffect(() => {
    const fetchTrendingProducts = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await getTrendingProducts({ cacheBust: Date.now() });
        if (response?.products) {
          setProducts(mapToProductFormat(response));
          setPersonalizationInfo({
            main_category: response.main_category || 'Umum',
            search_keywords_used: Array.isArray(response.search_keywords_used) ? response.search_keywords_used : [],
            personalized: Boolean(response.personalized) || false,
            date: response.date || new Date().toISOString().split('T')[0],
          });
        } else {
          throw new Error('Data produk trending tidak valid');
        }
      } catch (err) {
        setError(err.message || 'Gagal memuat data produk trending');
        setShowErrorAlert(true);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTrendingProducts();
  }, []);

  return {
    products,
    loading,
    error,
    showErrorAlert,
    setShowErrorAlert,
    personalizationInfo,
  };
};