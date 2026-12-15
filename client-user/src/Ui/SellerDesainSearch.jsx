import React, { useState } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

function SellerDesign({ seller }) {
  const navigate = useNavigate();
  const [imageError, setImageError] = useState(false);
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  if (!seller.store_name || seller.store_name === 'Toko Tidak Diketahui') {
    console.warn('SellerDesign received invalid seller data:', seller);
    return null;
  }

  const handleClick = () => {
    navigate(`/seller/${encodeURIComponent(seller.store_name)}/${seller.id}`);
  };

  const handleImageError = () => {
    setImageError(true);
  };

  const handleImageClick = (e) => {
    e.stopPropagation();
    setIsImageZoomed(true);
  };

  const closeImageZoom = (e) => {
    e.stopPropagation();
    setIsImageZoomed(false);
  };

  const formatFollowers = (followers) => {
    if (!followers) return '0 followers';
    if (followers >= 1000) {
      return `${(followers / 1000).toFixed(1)}k followers`;
    }
    return `${followers} followers`;
  };

  const formatLocation = (text) => {
    if (!text) return '';
    return text
      .toLowerCase()
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-shadow duration-200 w-full">
      {/* Seller Header */}
      <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center border-b border-gray-100">
        <div className="relative mr-0 sm:mr-4 mb-3 sm:mb-0">
          <img
            src={imageError || !seller.store_image_url ? 'https://via.placeholder.com/80' : seller.store_image_url}
            alt={seller.store_name}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-contain border-2 border-white shadow-sm hover:scale-105 transition-transform duration-200 cursor-pointer"
            onError={handleImageError}
            onClick={handleImageClick}
          />
          {seller.is_official && (
            <div className="absolute -bottom-1 -right-1 bg-[#E8F9F2] border border-[#B4D7CD] text-[#059669] text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
          )}
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-poppins font-semibold text-gray-800 text-lg sm:text-xl truncate">
            {seller.store_name}
          </h3>
          <div className="flex items-center mt-2">
            <div className="flex items-center bg-yellow-50 px-2 py-1 rounded">
              <svg className="w-4 h-4 text-yellow-600 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-sm font-medium text-yellow-600">
                {seller.average_rating ? parseFloat(seller.average_rating).toFixed(1) : '0.0'}
              </span>
            </div>
            <span className="mx-2 text-gray-300">|</span>
            <span className="text-sm text-gray-500">
              {formatFollowers(seller.total_followers)}
            </span>
            <span className="mx-2 text-gray-300">|</span>
            <span className="text-sm text-gray-500">
              {seller.total_sold || 0} terjual
            </span>
          </div>
          <div className="mt-2 text-sm text-gray-500">
            {seller.products?.length || 0}+ Produk Pilihan Terbaik
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="bg-yellow-50 text-yellow-600 text-xs px-1.5 py-0.5 rounded">
              {seller.is_delivery_available ? 'Pengiriman Tersedia' : 'Pengiriman Tidak Tersedia'}
            </span>
            {seller.kabupaten && (
              <span className="bg-yellow-50 text-yellow-600 text-xs px-1.5 py-0.5 rounded">
                {formatLocation(seller.kabupaten)}
              </span>
            )}
            {seller.kecamatan && (
              <span className="bg-yellow-50 text-yellow-600 text-xs px-1.5 py-0.5 rounded">
                {formatLocation(seller.kecamatan)}
              </span>
            )}
            {seller.kelurahan && (
              <span className="bg-yellow-50 text-yellow-600 text-xs px-1.5 py-0.5 rounded">
                {formatLocation(seller.kelurahan)}
              </span>
            )}
          </div>
          <button
            className="mt-3 bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold py-2 px-4 rounded-[8px] transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
          >
            Kunjungi Toko
          </button>
        </div>
      </div>

      {/* Image Zoom Modal */}
      {isImageZoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm"
          onClick={closeImageZoom}
        >
          <div className="relative max-w-[70vw] max-h-[70vh]">
            <img
              src={imageError || !seller.store_image_url ? 'https://via.placeholder.com/400' : seller.store_image_url}
              alt={seller.store_name}
              className="max-w-full max-h-[60vh] object-contain rounded-lg"
            />
            <button
              className="absolute top-2 right-2 bg-white text-gray-800 rounded-full p-2 hover:bg-gray-100 focus:outline-none"
              onClick={closeImageZoom}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

SellerDesign.propTypes = {
  seller: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    store_name: PropTypes.string.isRequired,
    store_image_url: PropTypes.string,
    is_official: PropTypes.bool,
    average_rating: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    total_followers: PropTypes.number,
    total_sold: PropTypes.number,
    is_delivery_available: PropTypes.bool,
    kabupaten: PropTypes.string,
    kecamatan: PropTypes.string,
    kelurahan: PropTypes.string,
    products: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
        product_name: PropTypes.string.isRequired,
        finalPrice: PropTypes.number,
        product_price: PropTypes.number,
        total_stock: PropTypes.number,
        sold: PropTypes.number,
        product_image_url: PropTypes.string,
        keywords: PropTypes.arrayOf(PropTypes.string),
      })
    ),
  }).isRequired,
};

export default SellerDesign;