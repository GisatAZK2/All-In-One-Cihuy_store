import { useState, useEffect } from 'react';
import { formatSellers } from '../../utils/Seller/listSellerUtils';
import { getSellerList } from '../../api/SellerGet';

export const useListSeller = () => {
  // State for sellers, loading, error, and visible sellers
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // More SELLER lIST
  const [visibleSellers, setVisibleSellers] = useState(5);

  // Fetch seller data
  useEffect(() => {
    const fetchSellers = async () => {
      try {
        setLoading(true);
        const sellerResponses = await getSellerList();
        const formattedSellers = formatSellers(sellerResponses);
        setTimeout(() => {
          setSellers(formattedSellers);
          setLoading(false);
        }, 500);
      } catch (err) {
        setTimeout(() => {
          setError(err.message || 'Gagal memuat daftar seller');
          setLoading(false);
        }, 500);
      }
    };

    fetchSellers();
  }, []);

  // Handle showing more sellers
  const handleShowMore = () => {
    setVisibleSellers((prev) => prev + 10);
  };

  return {
    sellers,
    loading,
    error,
    visibleSellers,
    handleShowMore,
  };
};