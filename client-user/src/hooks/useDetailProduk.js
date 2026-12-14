
import { useState, useEffect } from 'react';
import { getDetailProduk } from '../services/produkService';

export const useDetailProduk = (produkId) => {
  const [produk, setProduk] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!produkId) return;
    setLoading(true);
    getDetailProduk(produkId)
      .then((res) => {
        setProduk(res);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [produkId]);

  return {
    produk,
    loading,
  };
};
