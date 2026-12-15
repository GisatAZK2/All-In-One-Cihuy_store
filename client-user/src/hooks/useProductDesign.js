
import { useEffect, useState } from 'react';
import { getProdukList } from '../services/produkService';

export const useProductDesign = () => {
  const [produkList, setProdukList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getProdukList().then((data) => {
      setProdukList(data || []);
      setLoading(false);
    });
  }, []);

  return { produkList, loading };
};
