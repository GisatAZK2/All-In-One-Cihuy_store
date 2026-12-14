import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getDetailSeller, getSellerRatings } from '../../api/SellerGet';
import { formatSellerData, formatDate, formatProducts, sortProducts, getFollowStatus, handleFollowToggle } from '../../utils/Seller/DetailSellerUtils';

// Custom hook to manage DetailSeller component state and logic
export const useDetailSeller = () => {
  const navigate = useNavigate();
  const { sellerName, id } = useParams(); // Extract sellerName and id from URL parameters

  // State for seller data, products, ratings, and UI controls
  const [sellerData, setSellerData] = useState(null);
  const [products, setProducts] = useState([]);
  const [ratings, setRatings] = useState({ average_rating: 0, total_reviews: 0, ratings: [] });
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingFollow, setLoadingFollow] = useState(false);
  const [error, setError] = useState(null);
  const [followError, setFollowError] = useState(null);
  const [followSuccess, setFollowSuccess] = useState(null);
  const [activeTab, setActiveTab] = useState('produk');
  const [sortBy, setSortBy] = useState('popular');
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false);
  const [zoomTransform, setZoomTransform] = useState({ scale: 1, x: 0, y: 0 });
  const zoomImageRef = useRef(null);
  const [visibleReviews, setVisibleReviews] = useState(10);

  // Check if this is the user's own store
  const isOwnStore = localStorage.getItem('seller_id') === id;

  // Fetch seller data and ratings
  useEffect(() => {
    const fetchSeller = async () => {
      try {
        // Log parameters for debugging
        console.log('URL Parameters:', { sellerName, id });

        // Validate seller ID
        if (!id || id.trim() === '') {
          throw new Error('ID seller tidak valid atau tidak ditemukan di URL');
        }

        const [sellerResponse, ratingsResponse] = await Promise.all([
          getDetailSeller(id),
          getSellerRatings(id),
        ]);

        const formattedSeller = formatSellerData(sellerResponse, ratingsResponse);
        const formattedProducts = formatProducts(sellerResponse.products);

        setIsFollowing(sellerResponse.is_followed || false);
        setSellerData(formattedSeller);
        setProducts(formattedProducts);
        setRatings(ratingsResponse);
        setLoading(false);
      } catch (err) {
        console.error('Fetch error:', err);
        const errorMessage = err.error || err.message || `Gagal memuat detail seller: ${err.message}`;
        if (err.status === 401) {
          navigate('/login');
          setError('Sesi Anda telah berakhir. Silakan login kembali.');
        } else {
          setError(err.status === 404 ? `Seller dengan ID "${id}" tidak ditemukan` : errorMessage);
        }
        setLoading(false);
      }
    };
    fetchSeller();
  }, [id, sellerName, navigate]);

  // Sort products
  const sortedProducts = sortProducts(products, sortBy);

  // Handle product click
  const handleProductClick = (productId, productName) => {
    const sanitizedName = productName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    window.location.href = `/detail/produk/${sanitizedName}/${productId}`;
  };

  // Handle image zoom
  const handleImageZoomOpen = () => {
    if (sellerData.store_image_url) {
      setIsImageZoomOpen(true);
      setZoomTransform({ scale: 1, x: 0, y: 0 });
    }
  };

  const handleImageZoomClose = () => {
    setIsImageZoomOpen(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY * -0.01;
    setZoomTransform((prev) => ({
      ...prev,
      scale: Math.min(Math.max(prev.scale + delta, 1), 4),
    }));
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const initialDistance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      zoomImageRef.current.initialDistance = initialDistance;
    }
  };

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

  // Handle access store button
  const handleAccessStore = () => {
    window.location.href = 'https://sellercihuy.sytes.net';
  };

  // Handle load more reviews
  const handleLoadMore = () => {
    setVisibleReviews((prev) => prev + 10);
  };

  // Log follow status for debugging
  console.log('DetailSeller Follow Status:', getFollowStatus(isFollowing));

  return {
    sellerData,
    products,
    formatDate,
    ratings,
    isFollowing,
    loading,
    loadingFollow,
    error,
    followError,
    followSuccess,
    activeTab,
    sortBy,
    isImageZoomOpen,
    zoomTransform,
    zoomImageRef,
    visibleReviews,
    setActiveTab,
    setSortBy,
    setFollowError,
    setFollowSuccess,
    handleFollowToggle: () =>
      handleFollowToggle(
        id,
        sellerData,
        isFollowing,
        setIsFollowing,
        setSellerData,
        setLoadingFollow,
        setFollowError,
        setFollowSuccess,
        setProducts,
        setRatings,
        navigate
      ),
    handleAccessStore,
    handleProductClick,
    handleImageZoomOpen,
    handleImageZoomClose,
    handleWheel,
    handleTouchStart,
    handleTouchMove,
    handleLoadMore,
    sortedProducts,
    isOwnStore,
  };
};