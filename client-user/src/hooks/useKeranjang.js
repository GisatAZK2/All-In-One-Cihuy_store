
import { useEffect, useState } from 'react';
import { getCartItems, removeCartItem } from '../services/cartService';

export const useKeranjang = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCartItems().then((data) => {
      setItems(data);
      setLoading(false);
    });
  }, []);

  const removeItem = (id) => {
    removeCartItem(id).then(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    });
  };

  return {
    items,
    loading,
    removeItem,
  };
};
