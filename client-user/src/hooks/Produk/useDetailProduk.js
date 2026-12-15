import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../handlers/keranjangCount';
import {
  formatProduct,
  fetchProductAndRatings,
  fetchRatings,
  fetchSuggestions,
  fetchSeller,
  addToCart,
  generateRandomCode,
  sanitizeName,
  formatPrice,
  formatDate,
} from '../../utils/Produk/ProdukDetailUtils';

// Custom hook to manage product detail state and logic
export const useProductDetail = ({ initialProduct }) => {
  const { refreshCartCount } = useCart();
  const navigate = useNavigate();

  // State for product data
  const [product, setProduct] = useState(initialProduct ? formatProduct({ product: initialProduct }) : null);
  const [suggestions, setSuggestions] = useState([]);
  const [ratings, setRatings] = useState({ average_rating: 0, total_reviews: 0, ratings: [] });
  const [sellerInfo, setSellerInfo] = useState({ rating: 0, followers: 0 });
  const [loading, setLoading] = useState(!initialProduct);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [loadingRatings, setLoadingRatings] = useState(true);
  const [loadingSeller, setLoadingSeller] = useState(true);
  const [error, setError] = useState(null);
  const [errorSuggestions, setErrorSuggestions] = useState(null);
  const [errorRatings, setErrorRatings] = useState(null);
  const [errorSeller, setErrorSeller] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [currentVariantIndex, setCurrentVariantIndex] = useState(0);
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomTransform, setZoomTransform] = useState({ scale: 1, x: 0, y: 0 });
  const [quantity, setQuantity] = useState(1);
  const [addToCartLoading, setAddToCartLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [addToCartError, setAddToCartError] = useState(null);
  const [addToCartSuccess, setAddToCartSuccess] = useState(false);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [showStockAlert, setShowStockAlert] = useState(false);
  const [showOwnStoreAlert, setShowOwnStoreAlert] = useState(false);
  const [zoomImageSrc, setZoomImageSrc] = useState('');
  const [displayedReviews, setDisplayedReviews] = useState(5);
  const zoomImageRef = useRef(null);

  // Check if this is the user's own store
  const isOwnStore = localStorage.getItem('seller_id') === String(product?.seller?.id);

  // Check if product has variants
  const hasVariants = product?.variants && product.variants.length > 0;

  // Calculate product price
  const calculatePrice = useCallback(() => {
    if (!product) return { original: 0, discounted: 0, discountPercentage: 0 };

    const activeVariant = hasVariants ? product.variants[currentVariantIndex] : null;
    const original = Number(
      activeVariant?.original_price ??
        activeVariant?.price ??
        product.originalPrice ??
        product.price ??
        0
    );
    const discount = Number(
      activeVariant?.applied_discount ||
        activeVariant?.discountPercentage ||
        product.discount ||
        0
    );
    const reportedFinalPrice = Number(
      activeVariant?.final_price ??
        activeVariant?.finalPrice ??
        (!hasVariants ? product.finalPrice ?? product.final_price : undefined)
    );
    const discounted = Number.isFinite(reportedFinalPrice) && reportedFinalPrice < original
      ? reportedFinalPrice
      : discount > 0
        ? original * (1 - discount / 100)
        : Number.isFinite(reportedFinalPrice)
          ? reportedFinalPrice
          : original;

    return {
      original,
      discounted,
      discountPercentage: original > discounted
        ? Math.round(((original - discounted) / original) * 100)
        : 0,
    };
  }, [product, hasVariants, currentVariantIndex]);

  const price = calculatePrice();

  // Determine current image
  const currentImage = hasVariants && product.variants[currentVariantIndex]?.image
    ? product.variants[currentVariantIndex].image
    : product?.images?.[currentImageIndex] || 'https://placehold.co/300x200?text=Product';

  // Check stock availability
  const isStockAvailable = hasVariants
    ? (product.variants[currentVariantIndex]?.stock || 0) > 0
    : (product?.stock || 0) > 0;

  // Fetch product and ratings data
  useEffect(() => {
    if (!initialProduct) {
      const id = window.location.pathname.split('/').pop();
      fetchProductAndRatings(id, setProduct, setRatings, setLoading, setLoadingRatings, setError, setErrorRatings, formatProduct);
    } else {
      const id = initialProduct.id;
      fetchRatings(id, setRatings, setLoadingRatings, setErrorRatings);
    }
  }, [initialProduct]);

  // Fetch suggestions
  useEffect(() => {
    const id = window.location.pathname.split('/').pop();
    fetchSuggestions(id, setSuggestions, setLoadingSuggestions, setErrorSuggestions);
  }, []);

  // Fetch seller information
  useEffect(() => {
    if (product?.seller?.id) {
      fetchSeller(product.seller.id, setSellerInfo, setLoadingSeller, setErrorSeller);
    }
  }, [product?.seller?.id]);

  // Handle quantity change
  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value > 0) {
      const maxStock = hasVariants
        ? product.variants[currentVariantIndex]?.stock || product.stock
        : product.stock;
      setQuantity(Math.min(value, maxStock));
    }
  };

  // Increment quantity
  const incrementQuantity = () => {
    const maxStock = hasVariants
      ? product.variants[currentVariantIndex]?.stock || product.stock
      : product.stock;
    setQuantity((prev) => Math.min(prev + 1, maxStock));
  };

  // Decrement quantity
  const decrementQuantity = () => {
    setQuantity((prev) => Math.max(prev - 1, 1));
  };

  // Handle add to cart
  const handleAddToCart = async () => {
    if (isOwnStore) {
      setShowOwnStoreAlert(true);
      return;
    }
    if (!isStockAvailable) {
      setShowStockAlert(true);
      return;
    }
    if (localStorage.getItem('isLoggedIn') !== 'true') {
      setShowLoginAlert(true);
      return;
    }
    setAddToCartLoading(true);
    setAddToCartError(null);
    try {
      const payload = {
        productId: product.id,
        qty: quantity,
        variantId: hasVariants ? product.variants[currentVariantIndex]?.id : null,
        variantName: hasVariants ? product.variants[currentVariantIndex]?.name : null,
      };
      await addToCart(payload, refreshCartCount, setAddToCartSuccess);
    } catch (err) {
      console.error('Error in handleAddToCart:', err.message);
      if (err.message.includes('Autentikasi gagal')) {
        setShowLoginAlert(true);
      } else {
        setAddToCartError(err.message || 'Gagal menambahkan ke keranjang');
      }
    } finally {
      setAddToCartLoading(false);
    }
  };

  // Handle checkout
  const handleCheckout = async () => {
    if (isOwnStore) {
      setShowOwnStoreAlert(true);
      return;
    }
    if (!isStockAvailable) {
      setShowStockAlert(true);
      return;
    }
    if (localStorage.getItem('isLoggedIn') !== 'true') {
      setShowLoginAlert(true);
      return;
    }
    setCheckoutLoading(true);
    setAddToCartError(null);
    try {
      const payload = {
        productId: product.id,
        qty: quantity,
        variantId: hasVariants ? product.variants[currentVariantIndex]?.id : null,
        variantName: hasVariants ? product.variants[currentVariantIndex]?.name : null,
        pickupMethod: 'diantar',
        productName: product.name,
      };
      const randomCode = generateRandomCode();
      localStorage.setItem('checkoutRandomCode', randomCode);
      navigate(`/checkout/${sanitizeName(product.name)}/${product.id}/${randomCode}`, {
        state: { itemsToCheckout: [payload] },
      });
    } catch (err) {
      console.error('Error in handleCheckout:', err.message);
      setAddToCartError(err.message || 'Gagal memproses checkout');
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Handle visit store
  const handleVisitStore = () => {
    if (product?.seller?.id && product?.seller?.store_name) {
      const sellerName = sanitizeName(product.seller.store_name);
      navigate(`/seller/${sellerName}/${product.seller.id}`);
    }
  };

  // Handle variant click
  const handleVariantClick = (index) => {
    if (product.variants[index].stock <= 0) {
      setShowStockAlert(true);
      return;
    }
    setCurrentVariantIndex(index);
    setCurrentImageIndex(0);
    setQuantity(1);
  };

  // Handle image zoom open
  const handleZoomOpen = (imageSrc) => {
    setZoomImageSrc(imageSrc);
    setIsZoomOpen(true);
    setZoomTransform({ scale: 1, x: 0, y: 0 });
  };

  // Handle image zoom close
  const handleZoomClose = () => {
    setIsZoomOpen(false);
    setZoomImageSrc('');
  };

  // Handle zoom wheel
  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY * -0.01;
    setZoomTransform((prev) => ({
      ...prev,
      scale: Math.min(Math.max(prev.scale + delta, 1), 4),
    }));
  };

  // Handle touch start for pinch zoom
  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const initialDistance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      zoomImageRef.current.initialDistance = initialDistance;
    }
  };

  // Handle touch move for pinch zoom
  const handleTouchMove = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      const initialDistance = zoomImageRef.current.initialDistance;
      const scale = (currentDistance / initialDistance) * zoomTransform.scale;
      setZoomTransform((prev) => ({
        ...prev,
        scale: Math.min(Math.max(scale, 1), 4),
      }));
    }
  };

  // Handle previous image
  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + (product?.images?.length || 1)) % (product?.images?.length || 1));
  };

  // Handle next image
  const handleNextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % (product?.images?.length || 1));
  };

  return {
    product,
    suggestions,
    ratings,
    sellerInfo,
    loading,
    loadingSuggestions,
    loadingRatings,
    loadingSeller,
    error,
    errorSuggestions,
    errorRatings,
    errorSeller,
    currentImageIndex,
    currentVariantIndex,
    isZoomOpen,
    zoomTransform,
    quantity,
    addToCartLoading,
    checkoutLoading,
    addToCartError,
    addToCartSuccess,
    showLoginAlert,
    showStockAlert,
    showOwnStoreAlert,
    zoomImageSrc,
    displayedReviews,
    zoomImageRef,
    isOwnStore,
    price,
    currentImage,
    isStockAvailable,
    setProduct,
    setSuggestions,
    setRatings,
    setSellerInfo,
    setLoading,
    setLoadingSuggestions,
    setLoadingRatings,
    setLoadingSeller,
    setError,
    setErrorSuggestions,
    setErrorRatings,
    setErrorSeller,
    setCurrentImageIndex,
    setCurrentVariantIndex,
    setIsZoomOpen,
    setZoomTransform,
    setQuantity,
    setAddToCartLoading,
    setCheckoutLoading,
    setAddToCartError,
    setAddToCartSuccess,
    setShowLoginAlert,
    setShowStockAlert,
    setShowOwnStoreAlert,
    setZoomImageSrc,
    setDisplayedReviews,
    handleQuantityChange,
    incrementQuantity,
    decrementQuantity,
    handleAddToCart,
    handleCheckout,
    handleVisitStore,
    handleVariantClick,
    handleZoomOpen,
    handleZoomClose,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handlePrevImage,
    handleNextImage,
    formatPrice,
    formatDate,
  };
};
