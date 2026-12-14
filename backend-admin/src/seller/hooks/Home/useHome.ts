import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboardData } from '../../utils/DashboardUtils';

const useDashboard = (translations) => {
  const [stats, setStats] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const [selectedRange, setSelectedRange] = useState('7days');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [currentTheme, setCurrentTheme] = useState(() => {
    const theme = localStorage.getItem('theme') || 'light';
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    return theme;
  });
  const [currentLanguage, setCurrentLanguage] = useState(() => localStorage.getItem('language') || 'id');
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData(
      selectedRange,
      currentLanguage,
      setStats,
      setRecentOrders,
      setAllOrders,
      setTopProducts,
      setAllProducts,
      setLoading,
      setError
    );
  }, [selectedRange, currentLanguage]);

  const handleProductClick = (productId) => {
    navigate(`/product/${productId}`);
  };

  const handleImageClick = (e, image, name) => {
    e.stopPropagation();
    setSelectedImage({ url: image || 'https://via.placeholder.com/100', title: name });
  };

  return {
    stats,
    recentOrders,
    allOrders,
    topProducts,
    allProducts,
    loading,
    error,
    selectedRange,
    setSelectedRange,
    isDropdownOpen,
    setIsDropdownOpen,
    showAllOrders,
    setShowAllOrders,
    showAllProducts,
    setShowAllProducts,
    selectedImage,
    setSelectedImage,
    currentTheme,
    currentLanguage,
    handleProductClick,
    handleImageClick,
  };
};

export default useDashboard;