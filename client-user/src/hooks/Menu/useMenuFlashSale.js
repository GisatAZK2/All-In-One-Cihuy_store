import { useEffect, useState } from 'react';
import { getFlashSaleCustomerList } from '../../api/EventGet';
import { parseImageUrls } from '../../utils/productUtils';

// Fungsi mapping flash sale ke format produk, handle array kosong juga
const mapToProductFormat = (flashSales, sessionLabel) => {
  const products = flashSales.reduce((acc, flashSale) => {
    const flashSaleData = {
      id: flashSale.id,
      name: flashSale.name,
      start_time: flashSale.start_time,
      end_time: flashSale.end_time,
      status: flashSale.status,
      display_status: flashSale.display_status,
      label: sessionLabel,
    };

    const flashSaleProducts = Array.isArray(flashSale.products)
      ? flashSale.products.map((product) => ({
          id: product.id || `${product.product_id}-no-variant`,
          product_name: product.product_name || 'Unnamed Product',
          seller_name: product.seller_name || 'Unknown Seller',
          product_image_url: parseImageUrls(product.product_image_url || ''), // Fallback kosong
          product_price: product.product_price || product.finalPrice || 0,
          finalPrice: product.finalPrice || product.product_price || 0,
          discountPercentage: product.discountPercentage || 0,
          stock: Math.max(0, product.finalStock || product.stock || 0),
          variants: [], // Kosongin kalo ga ada
        }))
      : []; // Kalo bukan array, skip

    return { products: [...acc.products, ...flashSaleProducts], flashSale: acc.flashSale || flashSaleData };
  }, { products: [], flashSale: null });

  return products;
};

// Hitung waktu tersisa, return obj sederhana
const calculateTimeLeft = (flashSale) => {
  if (!flashSale?.start_time || !flashSale?.end_time) {
    return { hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  const now = new Date();
  const targetTime = flashSale.display_status === 'ongoing' ? new Date(flashSale.end_time) : new Date(flashSale.start_time);
  const difference = targetTime - now;

  if (difference <= 0) {
    return { hours: 0, minutes: 0, seconds: 0, expired: true };
  }

  return {
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
    expired: false,
  };
};

// Hook utama
export const useMenuFlashSale = () => {
  const [flashSale, setFlashSale] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showErrorAlert, setShowErrorAlert] = useState(false);
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0, expired: true });
  const [requestVersion, setRequestVersion] = useState(0);

  // Fetch data flash sale sekali pas mount
  useEffect(() => {
    let active = true;
    const fetchFlashSaleList = async () => {
      if (active) {
        setLoading(true);
        setError(null);
      }
      try {
        const response = await getFlashSaleCustomerList({ cacheBust: Date.now() });
        if (response?.sessions?.[response.current_session]?.flash_sales) {
          const sessionLabel = response.sessions[response.current_session]?.label || 'Waktu Tidak Tersedia';
          const { products: mappedProducts, flashSale: flashSaleData } = mapToProductFormat(
            response.sessions[response.current_session].flash_sales,
            sessionLabel
          );
          if (active) {
            setProducts(mappedProducts);
            setFlashSale(flashSaleData);
          }
        } else {
          throw new Error('Data flash sale tidak valid');
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Gagal memuat data flash sale');
          setShowErrorAlert(true);
          setProducts([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchFlashSaleList();
    return () => {
      active = false;
    };
  }, [requestVersion]);

  // Effect buat timer, update tiap detik kalo ga expired
  useEffect(() => {
    if (loading || !flashSale) return;

    let timer;
    const updateTimer = () => {
      const newTimeLeft = calculateTimeLeft(flashSale);
      setTimeLeft(newTimeLeft);
      if (newTimeLeft.expired && timer) clearInterval(timer);
    };

    updateTimer(); // Initial call

    if (!calculateTimeLeft(flashSale).expired) {
      timer = setInterval(updateTimer, 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [flashSale, loading]);

  return {
    flashSale,
    products,
    loading,
    error,
    showErrorAlert,
    setShowErrorAlert,
    timeLeft, // Export timer ke component
    retryFetch: () => {
      setShowErrorAlert(false);
      setRequestVersion((version) => version + 1);
    },
  };
};
