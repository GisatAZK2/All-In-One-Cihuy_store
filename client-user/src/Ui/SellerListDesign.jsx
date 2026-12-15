import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { CheckCircle, MapPin, Star, Truck, Users } from 'lucide-react';

export const SellerSkeleton = () => (
  <div className="bg-white rounded-2xl border border-[#DCE3E9] p-4 w-[280px] flex-shrink-0 animate-pulse space-y-3">
    <div className="w-14 h-14 bg-[#F8FAFC] rounded-full border border-[#DCE3E9]" />
    <div className="h-4 w-3/4 bg-[#F8FAFC] rounded" />
    <div className="h-3 w-full bg-[#F8FAFC] rounded" />
    <div className="h-8 w-full bg-[#F8FAFC] rounded-lg" />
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
      className="bg-white rounded-2xl overflow-hidden border border-[#DCE3E9] hover:border-[#24333C] transition-colors cursor-pointer w-[280px] flex-shrink-0 h-full flex flex-col justify-between"
      whileHover={{ y: -2 }}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
      aria-label={`Visit ${seller.store_name} store`}
    >
      <div className="p-4 relative">
        {isImageZoomed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#24333C]/85 flex items-center justify-center z-10 p-4"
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
                src={imageError || !seller.store_image_url ? '/Logo-Aplikasi.svg' : seller.store_image_url}
                alt={`Zoomed ${seller.store_name} logo`}
                className="w-full h-full object-contain"
                style={{
                  transform: `scale(${zoomTransform.scale}) translate(${zoomTransform.x}px, ${zoomTransform.y}px)`,
                  transition: 'transform 0.1s',
                }}
                onError={handleImageError}
              />
              <button
                type="button"
                onClick={handleImageZoomClose}
                className="absolute top-2 right-2 bg-[#F47321] text-white rounded-full w-7 h-7 flex items-center justify-center text-sm font-bold hover:bg-[#D96218] transition-colors"
                aria-label="Close zoom"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
        <div className="flex items-center gap-3.5">
          <div className="relative flex-shrink-0">
            <img
              src={imageError || !seller.store_image_url ? '/Logo-Aplikasi.svg' : seller.store_image_url}
              alt={`${seller.store_name} logo`}
              className="w-14 h-14 rounded-full object-contain border border-[#DCE3E9] hover:border-[#24333C] transition-colors cursor-pointer bg-[#FFFDF7]"
              onError={handleImageError}
              onClick={handleImageClick}
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleImageClick(e)}
              aria-label={`Zoom ${seller.store_name} logo`}
            />
            {seller.is_official && (
              <div className="absolute -bottom-1 -right-1 bg-[#E8F9F2] border border-[#B4D7CD] text-[#059669] text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center">
                <CheckCircle className="w-2.5 h-2.5 mr-0.5" aria-hidden="true" />
                Resmi
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-sm text-[#24333C] truncate">{seller.store_name}</h3>
            <div className="flex items-center gap-2 mt-1 text-xs text-[#526470]">
              <div className="flex items-center font-semibold text-[#24333C]">
                <Star className="w-3.5 h-3.5 text-[#F47321] fill-[#F47321] mr-1" aria-hidden="true" />
                <span>{parseFloat(seller.average_rating || 0).toFixed(1)}</span>
              </div>
              <span className="text-[#DCE3E9]">|</span>
              <span>{formatNumber(seller.total_sold)} terjual</span>
              <span className="text-[#DCE3E9]">|</span>
              <div className="flex items-center">
                <Users className="w-3 h-3 text-[#526470] mr-1" aria-hidden="true" />
                <span>{formatNumber(seller.total_followers)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {seller.store_address && (
        <div className="px-4 py-3 border-t border-[#DCE3E9] space-y-2">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#F47321] mt-0.5 flex-shrink-0" aria-hidden="true" />
            <div className="text-xs text-[#526470] min-w-0">
              {showFullAddress ? (
                <p className="break-words">{seller.store_address}</p>
              ) : (
                <p className="truncate">{seller.store_address.substring(0, 38)}{seller.store_address.length > 38 ? '...' : ''}</p>
              )}
              {seller.store_address.length > 38 && (
                <button
                  type="button"
                  onClick={toggleAddress}
                  className="text-[#F47321] text-[11px] font-semibold hover:underline"
                  aria-label={showFullAddress ? 'Hide full address' : 'Show full address'}
                >
                  {showFullAddress ? 'Sembunyikan' : 'Selengkapnya'}
                </button>
              )}
            </div>
          </div>
          {(seller.is_delivery_available || seller.distanceInKm) && (
            <div className="flex flex-wrap gap-1.5">
              {seller.is_delivery_available && (
                <span className="bg-[#E8F9F2] border border-[#B4D7CD] text-[#0D7A52] text-[10px] px-2 py-0.5 rounded-[6px] font-semibold inline-flex items-center">
                  <Truck className="w-3 h-3 mr-1" aria-hidden="true" />
                  Kirim Lokal
                </span>
              )}
              {seller.distanceInKm && (
                <span className="bg-[#F8FAFC] border border-[#DCE3E9] text-[#24333C] text-[10px] px-2 py-0.5 rounded-[6px] font-medium">
                  {seller.distanceInKm.toFixed(1)} km
                </span>
              )}
            </div>
          )}
        </div>
      )}

      <div className="p-4 pt-2 mt-auto">
        <button
          type="button"
          className="w-full bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold py-2.5 rounded-[8px] transition-colors cursor-pointer"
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