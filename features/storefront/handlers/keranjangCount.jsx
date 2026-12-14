import { createContext, useContext, useState, useEffect } from 'react';
import { GetMenuKeranjang } from '../api/CartGet';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cartCount, setCartCount] = useState(0);

  const calculateCartCount = (cart) => {
    if (!cart || !Array.isArray(cart)) return 0;
    return cart.reduce((sum, item) => {
      if (item.variants && Array.isArray(item.variants) && item.variants.length > 0) {
        return sum + item.variants.reduce((variantSum, variant) => {
          return variantSum + (variant.qty || 0);
        }, 0);
      }
      return sum + (item.qty || 0);
    }, 0);
  };

  useEffect(() => {
    const fetchCartCount = async () => {
      try {
        const response = await GetMenuKeranjang();
        const totalCount = calculateCartCount(response.cart);
        setCartCount(totalCount);
      } catch (err) {
        console.error('Error fetching cart count:', err);
        setCartCount(0);
      }
    };

    if (localStorage.getItem('isLoggedIn') === 'true') {
      fetchCartCount();
    }
  }, []);

  // Function to refresh cart count
  const refreshCartCount = async () => {
    try {
      const response = await GetMenuKeranjang();
      const totalCount = calculateCartCount(response.cart);
      setCartCount(totalCount);
    } catch (err) {
      console.error('Error refreshing cart count:', err);
      setCartCount(0);
    }
  };

  return (
    <CartContext.Provider value={{ cartCount, refreshCartCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}