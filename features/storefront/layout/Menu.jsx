import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetMenuKeranjang, getAllOrders } from '../api/CartGet';
import { getFlashSaleCustomerList } from '../api/EventGet';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import SweetAlert from '../Ui/SweetAlert';

const FLASH_SALE_CACHE_KEY = 'flashSaleCache';
const ORDER_COUNT_CACHE_KEY = 'orderCountCache';
const CACHE_DURATION = 5 * 60 * 1000;

function Menu() {
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [ ,setFlashSaleCount] = useState(0);
  const [flashSaleId, setFlashSaleId] = useState(null);
  const [flashSaleLabel, setFlashSaleLabel] = useState(null);
  const [isFlashSaleLoading, setIsFlashSaleLoading] = useState(true);
  const [isOrderLoading, setIsOrderLoading] = useState(true);
  const [showLoginAlert, setShowLoginAlert] = useState(false);
  const [showNoFlashSaleAlert, setShowNoFlashSaleAlert] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isNavButtonsVisible, setIsNavButtonsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const scrollContainerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  const navButtons = [
    { text: 'RiwayatPesanan', icon: '/assets/ic-menu/Ic-DiAntar.gif' },
    { text: 'StatusPesanan', icon: '/assets/ic-menu/Ic-Dikemas.gif', count: orderCount },
    { text: 'Keranjang', icon: '/assets/ic-menu/Ic-Keranjang.gif', count: cartCount },
  ];

  const loadCachedFlashSale = useCallback(() => {
    const cached = localStorage.getItem(FLASH_SALE_CACHE_KEY);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        setFlashSaleCount(data.flashSaleCount);
        setFlashSaleId(data.flashSaleId);
        setFlashSaleLabel(data.flashSaleLabel);
        setIsFlashSaleLoading(false);
        return true;
      }
    }
    return false;
  }, []);

  const saveToCache = useCallback((flashSaleCount, flashSaleId, flashSaleLabel) => {
    localStorage.setItem(
      FLASH_SALE_CACHE_KEY,
      JSON.stringify({
        data: { flashSaleCount, flashSaleId, flashSaleLabel },
        timestamp: Date.now(),
      })
    );
  }, []);

  const loadCachedOrderCount = useCallback(() => {
    const cached = localStorage.getItem(ORDER_COUNT_CACHE_KEY);
    if (cached) {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < CACHE_DURATION) {
        setOrderCount(data.orderCount);
        setIsOrderLoading(false);
        return true;
      }
    }
    return false;
  }, []);

  const saveOrderCountToCache = useCallback((orderCount) => {
    localStorage.setItem(
      ORDER_COUNT_CACHE_KEY,
      JSON.stringify({
        data: { orderCount },
        timestamp: Date.now(),
      })
    );
  }, []);

  const fetchFlashSaleCount = useCallback(async () => {
    if (loadCachedFlashSale()) return;

    setIsFlashSaleLoading(true);
    try {
      const response = await Promise.race([
        getFlashSaleCustomerList(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000)),
      ]);
      const flashSales = response?.sessions?.[response.current_session]?.flash_sales || [];
      const activeEvent = flashSales.find((event) => event.display_status === 'ongoing');
      const flashSaleCount = flashSales.length;
      const selectedId = activeEvent ? activeEvent.id : flashSales[0]?.id || null;
      const sessionLabel = response?.sessions?.[response.current_session]?.label || null;

      setFlashSaleCount(flashSaleCount);
      setFlashSaleId(selectedId);
      setFlashSaleLabel(sessionLabel);
      saveToCache(flashSaleCount, selectedId, sessionLabel);
    } catch (err) {
      console.error('Error fetching flash sale events:', err);
      setFlashSaleCount(0);
      setFlashSaleId(null);
      setFlashSaleLabel(null);
      saveToCache(0, null, null);
    } finally {
      setIsFlashSaleLoading(false);
    }
  }, [loadCachedFlashSale, saveToCache]);

  const fetchCartCount = useCallback(async () => {
    if (!isLoggedIn) {
      setCartCount(0);
      return;
    }
    try {
      const response = await GetMenuKeranjang();
      const totalCount = response.cart && Array.isArray(response.cart)
        ? response.cart.reduce((sum, item) => sum + (item.qty || 0), 0)
        : 0;
      setCartCount(totalCount);
    } catch (err) {
      console.error('Error fetching cart count:', err);
      setCartCount(0);
    }
  }, [isLoggedIn]);

  const fetchOrderCount = useCallback(async () => {
    if (!isLoggedIn) {
      setOrderCount(0);
      setIsOrderLoading(false);
      return;
    }
    if (loadCachedOrderCount()) return;

    setIsOrderLoading(true);
    try {
      const response = await getAllOrders();
      const validOrders = (response.orders || []).filter((order) =>
        ['pending', 'sedang di kemas', 'sedang di antar', 'siap di ambil', 'diterima', 'diterima oleh pembeli'].includes(
          order.status
        )
      );
      const orderCount = validOrders.length;
      setOrderCount(orderCount);
      saveOrderCountToCache(orderCount);
    } catch (err) {
      console.error('Error fetching order count:', err);
      setOrderCount(0);
      saveOrderCountToCache(0);
    } finally {
      setIsOrderLoading(false);
    }
  }, [isLoggedIn, loadCachedOrderCount, saveOrderCountToCache]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        await Promise.all([fetchCartCount(), fetchOrderCount(), fetchFlashSaleCount()]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [fetchCartCount, fetchOrderCount, fetchFlashSaleCount]);

  const handleButtonClick = useCallback(
    (text) => {
      if (text === 'Keranjang' || text === 'StatusPesanan') {
        if (!isLoggedIn) {
          setShowLoginAlert(true);
          return;
        }
        navigate(`/${text.toLowerCase().replace(' ', '-')}`);
      } else if (text === 'Flash Sale') {
        if (flashSaleId) {
          navigate(`/flash-sale/${flashSaleId}`);
        } else {
          setShowNoFlashSaleAlert(true);
        }
      } else {
        navigate(`/${text.toLowerCase().replace(' ', '-')}`);
      }
    },
    [navigate, flashSaleId, isLoggedIn]
  );

  const handleToggleNavButtons = useCallback(() => {
    setIsAnimating(true);
    setIsNavButtonsVisible((prev) => !prev);
    
    // Reset animating state after animation completes
    setTimeout(() => {
      setIsAnimating(false);
    }, 300);
  }, []);

  const handleTouchStart = (e) => {
    setIsDragging(true);
    setStartX(e.touches[0].pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.touches[0].pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const ButtonSkeleton = () => (
    <div className="flex-shrink-0 snap-start">
      <div className="relative flex items-center gap-2 bg-gray-200 text-transparent px-6 py-3 rounded-full w-32 h-12 animate-pulse">
        Loading
      </div>
    </div>
  );

  const FlashSaleSkeleton = () => (
    <div className="flex-shrink-0 snap-start">
      <div className="relative flex items-center justify-between bg-gray-200 text-transparent px-1 py-3 rounded-full w-40 sm:w-55 md:w-55 h-12 animate-pulse">
        <div className="relative overflow-hidden w-full h-6 flex items-center">
          <div className="absolute whitespace-nowrap text-sm">
            Loading Flash Sale...
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div dir="ltr" className="ms-5">
      <div
        ref={scrollContainerRef}
        className="cursor-pointer scroll-container w-full p-2 sm:p-3 md:p-4 mt-20 sm:mt-20 flex flex-nowrap gap-2 sm:gap-3 items-center overflow-x-auto scrollbar-none snap-x snap-mandatory touch-pan-x select-none"
        style={{
          WebkitOverflowScrolling: 'touch',
          overscrollBehaviorX: 'contain',
          scrollSnapType: 'x mandatory',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={(e) => {
          setIsDragging(true);
          setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
          setScrollLeft(scrollContainerRef.current.scrollLeft);
        }}
        onMouseMove={(e) => {
          if (!isDragging) return;
          e.preventDefault();
          const x = e.pageX - scrollContainerRef.current.offsetLeft;
          const walk = (x - startX) * 2;
          scrollContainerRef.current.scrollLeft = scrollLeft - walk;
        }}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        {isLoading || isOrderLoading || isFlashSaleLoading ? (
          <>
            <ButtonSkeleton />
            <FlashSaleSkeleton />
            {isNavButtonsVisible && (
              <>
                <ButtonSkeleton />
                <ButtonSkeleton />
                <ButtonSkeleton />
                <ButtonSkeleton />
              </>
            )}
          </>
        ) : (
          <>
            {/* Trending Button */}
            <div className="flex-shrink-0 snap-start">
              <button
                className="relative flex items-center gap-1 sm:gap-2 text-sm sm:text-base md:text-lg font-poppins font-semibold bg-gradient-to-r from-yellow-400 to-yellow-500 text-white px-6 sm:px-6 py-2 sm:py-3 rounded-full hover:from-yellow-500 hover:to-yellow-600 transition-all duration-300 transform hover:scale-105 border border-gray-800 whitespace-nowrap active:scale-95 cursor-pointer"
                onClick={() => handleButtonClick('Trending')}
                aria-label="Lihat produk trending"
              >
                TRENDING
                <span className="absolute -top-1 sm:-top-2 -right-1 sm:-right-2 bg-white rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center border-2 border-yellow-500">
                  <img
                    src="/assets/ic-menu/Ic-Trending.gif"
                    alt="Trending Indicator"
                    className="w-6 h-6 sm:w-8 sm:h-8 -translate-y-0.5 sm:-translate-y-1"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/24';
                    }}
                  />
                </span>
              </button>
            </div>

            {/* Flash Sale Button */}
            <div className="flex-shrink-0 snap-start">
              <button
                className={`relative flex items-center justify-between text-sm sm:text-base md:text-lg font-poppins font-semibold ${
                  isFlashSaleLoading || !flashSaleId
                    ? 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600'
                    : 'bg-gradient-to-r from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600'
                } text-white px-1 py-2 sm:py-3 rounded-full transition-all duration-300 transform hover:scale-105 border border-gray-800 whitespace-nowrap w-40 sm:w-55 md:w-55 active:scale-100 ${
                  !isFlashSaleLoading && flashSaleId ? 'cursor-pointer' : 'cursor-not-allowed'
                }`}
                onClick={() => handleButtonClick('Flash Sale')}
                aria-label="Lihat produk flash sale"
                disabled={isFlashSaleLoading || !flashSaleId}
              >
                <div className="relative overflow-hidden w-100 sm:w-100 md:w-100 h-5 sm:h-6 flex items-center">
                  <div
                    className="absolute whitespace-nowrap animate-marquee text-xs sm:text-sm md:text-base"
                    style={{
                      animation: 'marquee 10s linear infinite',
                      left: 0,
                      right: 0,
                    }}
                  >
                    {isFlashSaleLoading
                      ? 'MEMUAT FLASH SALE...'
                      : flashSaleId
                      ? `FLASH SALE TERSEDIA!! (${flashSaleLabel || 'Waktu Tidak Tersedia'})`
                      : 'FLASH SALE BELUM DIMULAI'}
                  </div>
                </div>
                {!isFlashSaleLoading && flashSaleId && (
                  <span className="absolute -top-1 sm:-top-2 -right-1 sm:-right-2 flex items-center justify-center">
                    <img
                      src="/assets/ic-menu/Ic-FlashSale.gif"
                      alt="Flash Sale Indicator"
                      className="w-6 h-6 sm:w-8 sm:h-8 -translate-y-0.5 sm:-translate-y-1"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/24';
                      }}
                    />
                  </span>
                )}
              </button>
            </div>

            {/* Navigation Buttons Container with Animation */}
            <div className={`flex flex-nowrap gap-2 sm:gap-3 items-center transition-all duration-300 ease-in-out ${
              isNavButtonsVisible 
                ? 'max-w-full opacity-100 translate-x-0' 
                : 'max-w-0 opacity-0 -translate-x-4 overflow-hidden'
            } ${isAnimating ? 'pointer-events-none' : ''}`}>
              {/* Navigation Buttons (RiwayatPesanan, StatusPesanan, Keranjang) */}
              {navButtons.map((button) => (
                <div key={button.text} className="flex-shrink-0 snap-start">
                  <button
                    className="relative flex items-center gap-1 sm:gap-2 text-xs sm:text-sm md:text-base font-inter font-medium bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-full transition-all duration-300 transform hover:scale-105 border border-gray-800 min-w-fit focus:ring-2 focus:ring-yellow-500 focus:outline-none active:scale-95 cursor-pointer"
                    aria-label={`Lihat ${button.text.toLowerCase()} (${button.count || 0} item)`}
                    onClick={() => handleButtonClick(button.text)}
                  >
                    <img
                      src={button.icon}
                      alt={`${button.text} Icon`}
                      className="w-4 h-4 sm:w-5 sm:h-5"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/24';
                      }}
                    />
                    {button.text}
                    {button.count > 0 && (
                      <span className="absolute -top-1 sm:-top-1.5 -right-1 sm:-right-1.5 bg-red-500 text-white rounded-full w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center text-xs font-inter font-semibold border-2 border-white">
                        {button.count}
                      </span>
                    )}
                  </button>
                </div>
              ))}
            </div>

            {/* Toggle Button */}
            <div className="flex-shrink-0 snap-start">
              <button
                className="flex items-center justify-center p-2 sm:p-3 transition-all duration-300 transform hover:scale-110 active:scale-95 cursor-pointer"
                onClick={handleToggleNavButtons}
                aria-label={isNavButtonsVisible ? "Sembunyikan menu navigasi" : "Tampilkan menu navigasi"}
              >
                {isNavButtonsVisible ? (
                  <ChevronLeft className="w-8 h-8 text-black transition-transform duration-300" />
                ) : (
                  <ChevronRight className="w-8 h-8 text-black transition-transform duration-300" />
                )}
              </button>
            </div>
          </>
        )}
      </div>
      {showLoginAlert && (
        <SweetAlert
          icon="warning"
          title="ANDA PERLU LOGIN"
          text="Silakan login terlebih dahulu untuk mengakses halaman ini."
          confirmButtonText="SIAP"
          cancelButtonText="Batal"
          showCancelButton={true}
          onConfirm={() => {
            setShowLoginAlert(false);
            navigate('/login');
          }}
          onClose={() => setShowLoginAlert(false)}
        />
      )}
      {showNoFlashSaleAlert && (
        <SweetAlert
          icon="info"
          title="Tidak Ada Flash Sale"
          text="Saat ini tidak ada flash sale yang tersedia. Cek kembali nanti!"
          confirmButtonText="OK"
          onClose={() => setShowNoFlashSaleAlert(false)}
          onConfirm={() => {
            setShowNoFlashSaleAlert(false);
            navigate('/flash-sale');
          }}
        />
      )}
    </div>
  );
}

export default Menu;