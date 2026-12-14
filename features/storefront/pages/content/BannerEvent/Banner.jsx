import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEventList } from '../../../api/EventGet';

function Banner() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const carouselRef = useRef(null);
  const intervalRef = useRef(null);

  // Check mobile/desktop on mount and resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch banners with retry logic
  useEffect(() => {
    const fetchBanners = async (retry = 0) => {
      try {
        setIsLoading(true);
        const response = await getEventList();

        if (!response.data?.length) {
          throw new Error('Tidak ada banner tersedia');
        }

        const formattedBanners = response.data.map(event => ({
          image: isMobile ? event.mobile_banner_url || event.banner_url : event.banner_url,
          alt: event.title,
          description: event.description,
          id: event.id,
          link: event.link_url || '#'
        }));

        setBanners(formattedBanners);
        setError(null);
      } catch (err) {
        if (retry < 2) {
          setTimeout(() => fetchBanners(retry + 1), 1000 * (retry + 1));
        } else {
          setError(err.message);
        }
      } finally {
        setTimeout(() => setIsLoading(false), 500);
      }
    };

    fetchBanners();
    return () => clearInterval(intervalRef.current);
  }, [isMobile]);

  // Auto-advance carousel
  useEffect(() => {
    if (banners.length <= 1) return;

    const startAutoScroll = () => {
      intervalRef.current = setInterval(() => {
        setCurrentIndex(prev => (prev + 1) % banners.length);
      }, 5000);
    };

    startAutoScroll();
    return () => clearInterval(intervalRef.current);
  }, [banners.length]);

  const goToSlide = (index) => {
    setCurrentIndex(index);
    resetAutoScroll();
  };

  const goToPrev = () => {
    setCurrentIndex(prev => (prev === 0 ? banners.length - 1 : prev - 1));
    resetAutoScroll();
  };

  const goToNext = () => {
    setCurrentIndex(prev => (prev + 1) % banners.length);
    resetAutoScroll();
  };

  const resetAutoScroll = () => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(goToNext, 5000);
  };

  // Touch/swipe handlers
  const handleTouchStart = (e) => {
    setIsDragging(true);
    setStartX(e.touches?.[0]?.clientX || e.clientX);
    setDragOffset(0);
    resetAutoScroll();
  };

  const handleTouchMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.touches?.[0]?.clientX || e.clientX;
    setDragOffset(x - startX);
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const threshold = carouselRef.current?.offsetWidth * 0.25;
    if (dragOffset > threshold) {
      goToPrev();
    } else if (dragOffset < -threshold) {
      goToNext();
    }
    setDragOffset(0);
  };

  // Handle banner click to navigate to event detail page
  const handleBannerClick = (eventId) => {
    navigate(`/event/${eventId}`);
  };

  // Loading state with centered spinner
  if (isLoading) {
    return (
      <div className="mx-4 p-4 sm:mx-6 md:mx-8 my-6 rounded-3xl overflow-hidden bg-gradient-to-r from-amber-300 to-yellow-400 p-1">
        <div className={`w-full ${isMobile ? 'aspect-[3/4] h-[250px]' : 'aspect-[3/1] h-[400px]'} bg-gray-100 rounded-2xl flex items-center justify-center`}>
          <div className="flex flex-col items-center">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-gray-600 font-medium">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  // Error/empty state
  if (error || !banners.length) {
    return (
      <div className="mx-4 p-4 sm:mx-6 md:mx-8 my-6 rounded-3xl overflow-hidden bg-gradient-to-r from-amber-300 to-yellow-400 p-1">
        <div className={`w-full ${isMobile ? 'aspect-[3/4] h-[250px]' : 'aspect-[3/1] h-[400px]'} bg-gray-100 rounded-2xl flex flex-col items-center justify-center gap-4 p-6 text-center`}>
          <svg className="w-12 h-12 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-lg font-semibold text-gray-700">{error || 'No banners available'}</h3>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            MUAT ULANG
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`mx-4 sm:mx-6 p-4 md:mx-8 my-6 rounded-3xl overflow-hidden bg-gradient-to-r from-amber-300 to-yellow-400 p-1 group ${isMobile ? 'p-2' : 'p-1.5'}`}>
      {/* Carousel Container */}
      <div
        ref={carouselRef}
        className={`relative w-full ${isMobile ? 'aspect-[3/4] h-[250px]' : 'aspect-[3/1] h-[400px]'} rounded-2xl overflow-hidden`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleTouchStart}
        onMouseMove={handleTouchMove}
        onMouseUp={handleTouchEnd}
        onMouseLeave={handleTouchEnd}
      >
        {/* Slides */}
        <div
          className={`flex h-full transition-transform duration-300 ${isDragging ? 'duration-0' : ''}`}
          style={{
            transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px))`,
          }}
        >
          {banners.map((banner) => (
            <div
              key={banner.id}
              onClick={() => handleBannerClick(banner.id)}
              className="relative w-full h-full flex-shrink-0 cursor-pointer"
              aria-label={banner.alt}
            >
              {/* Responsive banner image */}
              <div className="absolute inset-0">
                <img
                  src={banner.image}
                  alt={banner.alt}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/1200x400?text=Banner+Image';
                    e.target.className = 'w-full h-full object-contain bg-gray-200';
                  }}
                />
              </div>

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

              {/* Banner content */}
              <div className={`absolute bottom-0 left-0 right-0 ${isMobile ? 'p-4' : 'p-6 md:p-8'} text-white`}>
                <h3 className={`${isMobile ? 'text-lg' : 'text-xl sm:text-2xl md:text-3xl'} font-bold mb-1 drop-shadow-lg`}>
                  {banner.alt}
                </h3>
                <p className={`${isMobile ? 'text-xs' : 'text-sm sm:text-base md:text-lg'} opacity-90 max-w-2xl drop-shadow-sm`}>
                  {banner.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        {banners.length > 1 && (
          <>
            <button
              onClick={goToPrev}
              className={`absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full ${isMobile ? 'w-6 h-6' : 'w-8 h-8 sm:w-10 sm:h-10'} flex items-center justify-center shadow-lg transition-all opacity-0 group-hover:opacity-100 backdrop-blur-sm`}
              aria-label="Previous banner"
            >
              <svg className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={goToNext}
              className={`absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 hover:bg-black/50 text-white rounded-full ${isMobile ? 'w-6 h-6' : 'w-8 h-8 sm:w-10 sm:h-10'} flex items-center justify-center shadow-lg transition-all opacity-0 group-hover:opacity-100 backdrop-blur-sm`}
              aria-label="Next banner"
            >
              <svg className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        {/* Indicators */}
        {banners.length > 1 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => goToSlide(index)}
                className={`${isMobile ? 'w-1.5 h-1.5' : 'w-2 h-2 sm:w-3 sm:h-3'} rounded-full transition-all duration-300 ${index === currentIndex
                  ? `bg-white ${isMobile ? 'w-4' : 'w-6 sm:w-8'} scale-110`
                  : 'bg-white/50 hover:bg-white/70'
                  }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Banner;