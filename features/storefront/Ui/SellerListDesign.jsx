import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { CheckCircle, MapPin, Star, Truck, Users } from 'lucide-react';

export const SellerSkeleton = () => (
  <div className="bg-white rounded-xl shadow-md p-4 w-[280px] flex-shrink-0 animate-pulse">
    <div className="w-16 h-16 bg-gray-200 rounded-full mb-3"></div>
    <div className="h-5 w-3/4 bg-gray-200 rounded mb-2"></div>
    <div className="h-4 w-full bg-gray-200 rounded mb-2"></div>
    <div className="h-4 w-1/2 bg-gray-200 rounded"></div>
  </div>
);

const SellerDesign = ({ seller }) => {
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [showFullAddress, setShowFullAddress] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [zoomTransform, setZoomTransform] = useState({ scale: 1, x: 0, y: 0 });
  const zoomImageRef = useRef(null);
  const lastTouchDistance = useRef(null);

  if (!seller.store_name || !seller.id) {
    return null;
  }

  const handleClick = () => {
    navigate(`/seller/${encodeURIComponent(seller.store_name)}/${seller.id}`);
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const toggleAddress = (e) => {
    e.stopPropagation();
    setShowFullAddress((prev) => !prev);
  };

  const handleImageClick = (e) => {
    e.stopPropagation();
    setIsImageZoomed(true);
    setZoomTransform({ scale: 1, x: 0, y: 0 });
  };

  const handleImageZoomClose = (e) => {
    e.stopPropagation();
    setIsImageZoomed(false);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    setZoomTransform((prev) => ({
      ...prev,
      scale: Math.min(Math.max(prev.scale + e.deltaY * -0.01, 1), 4),
    }));
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      lastTouchDistance.current = distance;
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const currentDistance = Math.hypot(touch1.clientX - touch2.clientX, touch1.clientY - touch2.clientY);
      const scale = (currentDistance / lastTouchDistance.current) * zoomTransform.scale;
      setZoomTransform((prev) => ({
        ...prev,
        scale: Math.min(Math.max(scale, 1), 4),
      }));
      lastTouchDistance.current = currentDistance;
    }
  };

  const handleMouseDown = (e) => {
    if (isImageZoomed && zoomTransform.scale > 1) {
      e.preventDefault();
      const startX = e.clientX;
      const startY = e.clientY;
      const startTransform = { ...zoomTransform };

      const handleMouseMove = (moveEvent) => {
        setZoomTransform({
          ...startTransform,
          x: startTransform.x + (moveEvent.clientX - startX) / zoomTransform.scale,
          y: startTransform.y + (moveEvent.clientY - startY) / zoomTransform.scale,
        });
      };

      const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
  };

  const formatNumber = (num) => {
    if (num == null || isNaN(num)) {
      return '0';
    }
    return num >= 1000 ? `${(num / 1000).toFixed(1)}k` : num.toString();
  };

  return (
    <motion.div
      className=" rounded-xl shadow-md overflow-hidden border border-black hover:shadow-lg transition-all duration-200 cursor-pointer w-[280px] flex-shrink-0 h-full flex flex-col"
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      aria-label={`Visit ${seller.store_name} store`}
    >
      <div className="p-5 relative">
        {isImageZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black bg-opacity-80 flex items-center justify-center z-10 p-4"
            onClick={handleImageZoomClose}
            role="dialog"
            aria-label="Image zoom modal"
          >
            <div
              className="relative w-full h-full overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              onWheel={handleWheel}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onMouseDown={handleMouseDown}
              ref={zoomImageRef}
            >
              <img
                src={imageError || !seller.store_image_url ? 'https://placehold.co/80x80?text=Store' : seller.store_image_url}
                alt={`Zoomed ${seller.store_name} logo`}
                className="w-full h-full object-contain"
                style={{
                  transform: `scale(${zoomTransform.scale}) translate(${zoomTransform.x}px, ${zoomTransform.y}px)`,
                  transition: 'transform 0.1s',
                }}
                onError={handleImageError}
              />
              <button
                onClick={handleImageZoomClose}
                className="absolute top-2 right-2 bg-yellow-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg shadow-md hover:bg-yellow-600 transition-colors"
                aria-label="Close zoom"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
        <div className="flex items-center gap-4">
          <div className="relative flex-shrink-0">
            <img
              src={imageError || !seller.store_image_url ? 'https://placehold.co/80x80?text=Store' : seller.store_image_url}
              alt={`${seller.store_name} logo`}
              className="w-16 h-16 rounded-full object-cover border border-yellow-300 hover:scale-105 transition-transform duration-200 cursor-pointer"
              onError={handleImageError}
              onClick={handleImageClick}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleImageClick(e)}
              aria-label={`Zoom ${seller.store_name} logo`}
            />
            {seller.is_official && (
              <div className="absolute -bottom-1 -right-1 bg-yellow-500 text-white text-xs px-2 py-1 rounded-full flex items-center shadow-sm">
                <CheckCircle className="w-3 h-3 mr-1" aria-hidden="true" />
                Official
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-inter font-bold text-lg text-gray-900 truncate">{seller.store_name}</h3>
            <div className="flex items-center gap-2 mt-1 text-sm text-gray-700">
              <div className="flex items-center">
                <Star className="w-4 h-4 text-yellow-500 fill-yellow-500 mr-1" aria-hidden="true" />
                <span>{parseFloat(seller.average_rating || 0).toFixed(1)}</span>
              </div>
              <span className="text-gray-400">|</span>
              <span>{formatNumber(seller.total_sold)}</span>
              <span className="text-gray-400">|</span>
              <div className="flex items-center">
                <Users className="w-4 h-4 text-gray-500 mr-1" aria-hidden="true" />
                <span>{formatNumber(seller.total_followers)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {seller.store_address && (
        <div className="px-5 py-4 border-t border-yellow-200">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div className="text-sm text-gray-600">
              {showFullAddress ? (
                <p className="break-words">{seller.store_address}</p>
              ) : (
                <p className="truncate">{seller.store_address.substring(0, 40)}{seller.store_address.length > 40 ? '...' : ''}</p>
              )}
              {seller.store_address.length > 40 && (
                <button
                  onClick={toggleAddress}
                  className="text-yellow-600 text-sm font-medium hover:underline focus:outline-none focus:ring-2 focus:ring-yellow-500"
                  aria-label={showFullAddress ? 'Hide full address' : 'Show full address'}
                >
                  {showFullAddress ? 'Sembunyikan' : 'Selengkapnya'}
                </button>
              )}
            </div>
          </div>
          {(seller.is_delivery_available || seller.distanceInKm) && (
            <div className="flex flex-wrap gap-2">
              {seller.is_delivery_available && (
                <span className="bg-yellow-100 text-yellow-700 text-xs px-3 py-1 rounded-full font-medium flex items-center">
                  <Truck className="w-4 h-4 mr-1" aria-hidden="true" />
                  Pengiriman Tersedia
                </span>
              )}
              {seller.distanceInKm && (
                <span className="bg-gray-100 text-gray-700 text-xs px-3 py-1 rounded-full font-medium">
                  {seller.distanceInKm.toFixed(1)} km
                </span>
              )}
            </div>
          )}
        </div>
      )}
      <div className="p-5">
        <button
          className="w-full bg-gradient-to-r from-yellow-400 to-yellow-500 text-white text-sm font-semibold py-3 rounded-lg hover:from-yellow-500 hover:to-yellow-600 transition-all duration-200 shadow-sm hover:shadow-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
          onClick={(e) => {
            e.stopPropagation();
            handleClick();
          }}
          aria-label={`Visit ${seller.store_name} store`}
        >
          Kunjungi Toko
        </button>
      </div>
    </motion.div>
  );
};

SellerDesign.propTypes = {
  seller: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    store_name: PropTypes.string.isRequired,
    store_address: PropTypes.string,
    store_image_url: PropTypes.string,
    is_official: PropTypes.bool,
    average_rating: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    total_sold: PropTypes.number,
    total_followers: PropTypes.number,
    is_delivery_available: PropTypes.bool,
    distanceInKm: PropTypes.number,
  }).isRequired,
};

export default SellerDesign;