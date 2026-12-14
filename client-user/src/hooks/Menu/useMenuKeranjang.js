import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { GetMenuKeranjang, getProductById, DeleteCartItem } from '../../api/CartGet';
import { generateRandomCode, retryWithBackoff, withTimeout, parseImageUrls, sanitizeName } from '../../utils/Menu/MenuKeranjangUtils';

export const useMenuKeranjang = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [cartItems, setCartItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [pickupMethods, setPickupMethods] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentImageIndices, setCurrentImageIndices] = useState({});
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);
  const [showStockAlert, setShowStockAlert] = useState(false);
  const [stockAlertMessage, setStockAlertMessage] = useState('');
  const [deletingItemId, setDeletingItemId] = useState(null);
  const productCache = useMemo(() => new Map(), []);

  const userSellerId = localStorage.getItem('seller_id');
  const isSeller = localStorage.getItem('isSeller') === 'true';

  const calculateTotal = useCallback(() => {
    return selectedItems.reduce((total, itemId) => {
      const item = cartItems.find((i) => i.id === itemId);
      return total + (item ? item.finalPrice * item.qty : 0);
    }, 0);
  }, [selectedItems, cartItems]);

  const fetchProduct = useCallback(
    async (id) => {
      if (productCache.has(id)) {
        return productCache.get(id);
      }
      const data = await withTimeout(retryWithBackoff(() => getProductById(id)));
      productCache.set(id, data);
      return data;
    },
    [productCache]
  );

  const fetchCart = useCallback(async () => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    try {
      const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
      if (!isLoggedIn) {
        setError('Silakan login terlebih dahulu untuk melihat keranjang.');
        navigate('/login');
        return;
      }

      const response = await withTimeout(retryWithBackoff(() => GetMenuKeranjang()));
      if (response.cart && Array.isArray(response.cart)) {
        const cartWithDetails = await Promise.all(
          response.cart.map(async (item) => {
            try {
              const productData = await fetchProduct(item.productId);
              const product = productData.product || {};
              let imageUrl = product.product_image_url || null;
              let variantName = item.variantName || null;
              let stock = product.finalStock || product.stock || 0;
              let finalPrice = product.finalPrice || item.finalPrice;
              let sellerId = product.seller?.id || null;

              if (item.variantId && product.variants) {
                const variant = product.variants.find((v) => v.id === item.variantId);
                if (variant) {
                  imageUrl = variant.image || variant.variant_image_url || imageUrl;
                  variantName = variant.name || variant.variant_name || variantName;
                  stock = variant.finalStock || variant.stock || stock;
                  finalPrice = variant.variant_price || finalPrice;
                }
              }

              return {
                ...item,
                id: `${item.productId}-${item.variantId || 'no-variant'}`,
                imageUrl: imageUrl,
                productName: product.product_name || item.name || 'Unnamed Product',
                sellerName: product.seller?.store_name || 'Unknown Seller',
                sellerId: sellerId,
                discountPercentage: product.discountPercentage || item.discountApplied || 0,
                isDiscounted: !!product.discountPercentage || item.isDiscounted || false,
                basePrice: product.product_price || item.basePrice || finalPrice,
                finalPrice: finalPrice,
                variantName: variantName,
                stock: stock,
                isOwnProduct: isSeller && sellerId === userSellerId,
              };
            } catch {
              return {
                ...item,
                id: `${item.productId}-${item.variantId || 'no-variant'}`,
                imageUrl: null,
                productName: item.name || 'Unnamed Product',
                sellerName: 'Unknown Seller',
                sellerId: null,
                discountPercentage: item.discountApplied || 0,
                isDiscounted: item.isDiscounted || false,
                basePrice: item.basePrice || item.finalPrice,
                finalPrice: item.finalPrice,
                variantName: item.variantName || null,
                stock: 0,
                isOwnProduct: false,
              };
            }
          })
        );
        if (isMounted) {
          setCartItems(cartWithDetails);
          setSelectedItems(
            cartWithDetails
              .filter((item) => !item.isOwnProduct)
              .map((item) => item.id)
          );
          setPickupMethods(
            cartWithDetails.reduce((acc, item) => {
              acc[item.id] = 'diantar';
              return acc;
            }, {})
          );
          setCurrentImageIndices(
            cartWithDetails.reduce((acc, item) => {
              acc[item.id] = 0;
              return acc;
            }, {})
          );
        }
      } else {
        throw new Error('Data keranjang tidak valid');
      }
    } catch (err) {
      if (isMounted) {
        setError(err.error || 'Gagal memuat data keranjang. Silakan coba lagi.');
      }
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
    return () => {
      isMounted = false;
    };
  }, [navigate, fetchProduct, isSeller, userSellerId]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart, location]);

  useEffect(() => {
    const timers = {};
    cartItems.forEach((item) => {
      const images = parseImageUrls(item.imageUrl);
      if (images.length > 1) {
        timers[item.id] = setInterval(() => {
          setCurrentImageIndices((prev) => ({
            ...prev,
            [item.id]: ((prev[item.id] || 0) + 1) % images.length,
          }));
        }, 3000);
      }
    });

    return () => {
      Object.values(timers).forEach((timer) => clearInterval(timer));
    };
  }, [cartItems]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedItems(cartItems.filter((item) => !item.isOwnProduct).map((item) => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (itemId) => {
    const item = cartItems.find((i) => i.id === itemId);
    if (item.isOwnProduct) {
      setError('Anda tidak dapat memilih produk dari toko sendiri.');
      return;
    }
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handlePickupMethodChange = (itemId, method) => {
    setPickupMethods((prev) => ({
      ...prev,
      [itemId]: method,
    }));
  };

  const handleQuantityChange = async (itemId, newQty) => {
    if (newQty < 1) return;

    const item = cartItems.find((i) => i.id === itemId);
    if (!item) return;

    if (item.isOwnProduct) {
      setError('Anda tidak dapat mengubah jumlah produk dari toko sendiri.');
      return;
    }

    if (newQty > item.stock) {
      setStockAlertMessage(
        `Stok untuk ${item.productName}${item.variantName ? ` - ${item.variantName}` : ''} hanya tersisa ${item.stock} unit.`
      );
      setShowStockAlert(true);
      return;
    }

    try {
      setCartItems((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, qty: newQty } : i
        )
      );
    } catch (err) {
      setError(err.error || 'Gagal memperbarui jumlah item');
    }
  };

  const handleDeleteItem = async (itemId) => {
    const item = cartItems.find((i) => i.id === itemId);
    if (!item) return;

    setDeletingItemId(itemId);
    try {
      await withTimeout(retryWithBackoff(() => DeleteCartItem({ productId: item.productId, variantId: item.variantId })));
      setCartItems((prev) => prev.filter((i) => i.id !== itemId));
      setSelectedItems((prev) => prev.filter((id) => id !== itemId));
      setPickupMethods((prev) => {
        const newMethods = { ...prev };
        delete newMethods[itemId];
        return newMethods;
      });
      setShowDeleteSuccess(true);
    } catch (err) {
      setError(err.error || 'Gagal menghapus item dari keranjang');
    } finally {
      setDeletingItemId(null);
    }
  };

  const handleProductClick = (productId, productName) => {
    navigate(`/detail/produk/${sanitizeName(productName)}/${productId}`);
  };

  const handleShopNow = () => {
    navigate('/home');
  };

  const handleCheckout = async () => {
    if (selectedItems.length === 0) {
      setError('Pilih setidaknya satu item untuk checkout');
      return;
    }

    const isSeller = localStorage.getItem('isSeller') === 'true';
    const userSellerId = localStorage.getItem('seller_id');
    if (isSeller && userSellerId) {
      const selectedCartItems = cartItems.filter((item) => selectedItems.includes(item.id));
      const isOwnProduct = selectedCartItems.some((item) => item.sellerId === userSellerId);
      if (isOwnProduct) {
        setError('Anda tidak dapat membeli barang sendiri sebagai penjual.');
        return;
      }
    }

    const itemsToCheckout = selectedItems.map((itemId) => {
      const item = cartItems.find((i) => i.id === itemId);
      return {
        productId: item.productId,
        variantId: item.variantId || null,
        qty: item.qty,
        pickupMethod: pickupMethods[item.id] || 'diantar',
        productName: item.productName,
      };
    });

    const randomCode = generateRandomCode();
    if (selectedItems.length === 1) {
      const firstItem = itemsToCheckout[0];
      navigate(`/checkout/${sanitizeName(firstItem.productName)}/${firstItem.productId}/${randomCode}`, {
        state: { itemsToCheckout },
      });
    } else {
      navigate(`/checkout/all-produk/${randomCode}`, {
        state: { itemsToCheckout },
      });
    }
  };

  return {
    cartItems,
    selectedItems,
    pickupMethods,
    loading,
    error,
    currentImageIndices,
    showDeleteSuccess,
    showStockAlert,
    stockAlertMessage,
    deletingItemId,
    setShowDeleteSuccess,
    setShowStockAlert,
    setError,
    handleSelectAll,
    handleSelectItem,
    handlePickupMethodChange,
    handleQuantityChange,
    handleDeleteItem,
    handleProductClick,
    handleShopNow,
    handleCheckout,
    calculateTotal,
  };
};