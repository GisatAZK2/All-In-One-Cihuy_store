import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEvent } from '../../../api/EventGet';
import { Calendar, Clock, AlertCircle, Star, ShoppingCart, Award, Info } from 'lucide-react';

const BannerEventDetail = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [eventDetails, setEventDetails] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Check mobile/desktop on mount and resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch event details
  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setIsLoading(true);
        const response = await getEvent(eventId);
        console.log('Fetched event details:', response.event);
        setEventDetails(response.event);
        setError(null);
      } catch (err) {
        console.error('Error fetching event details:', err.message);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEventDetails();
  }, [eventId]);

  // Utility functions for products
  const formatPrice = (price) => {
    return Number.isFinite(price) && price >= 0 ? price.toLocaleString('id-ID') : 'N/A';
  };

  const parseImageUrls = (imageUrl) => {
    if (!imageUrl) return [];
    try {
      if (typeof imageUrl === 'string' && imageUrl.startsWith('[')) {
        const parsed = JSON.parse(imageUrl);
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [imageUrl].filter(Boolean);
      }
      return [imageUrl].filter(Boolean);
    } catch {
      return [imageUrl].filter(Boolean);
    }
  };

  // Get effective final price for product (handle both product-level and variant-level)
  const getFinalPrice = (product) => {
    if (product.finalPrice !== undefined) {
      return product.finalPrice;
    }
    if (product.variants && product.variants.length > 0 && product.variants[0].final_price !== undefined) {
      return product.variants[0].final_price;
    }
    return product.product_price || 0;
  };

  // Get effective stock for product
  const getStock = (product) => {
    if (product.finalStock !== undefined) {
      return product.finalStock;
    }
    if (product.variants && product.variants.length > 0 && product.variants[0].variant_stock !== undefined) {
      return product.variants[0].variant_stock;
    }
    return product.stock || 0;
  };

  // Get effective event stock
  const getEventStock = (product) => {
    return product.event_stock || 0;
  };

  // Get discount percentage
  const getDiscountPercentage = (product) => {
    if (product.discountPercentage !== undefined) {
      return product.discountPercentage;
    }
    const finalPrice = getFinalPrice(product);
    const originalPrice = product.product_price || 0;
    return originalPrice > 0 ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100) : 0;
  };

  // Get avg rating
  const getAvgRating = (product) => {
    return product.avg_rating || 0;
  };

  // Get total ratings
  const getTotalRatings = (product) => {
    return product.total_ratings || 0;
  };

  // Get product image
  const getProductImage = (product) => {
    return product.product_image_url || product.variants?.[0]?.variant_image_url;
  };

  // Get product ID for navigation (use first variant if present)
  const getProductId = (product) => {
    if (product.variants && product.variants.length > 0) {
      return product.variants[0].id;
    }
    return product.id;
  };

  // Get product variant name if available
  const getVariantName = (product) => {
    if (product.variants && product.variants.length > 0) {
      return product.variants[0].variant_name || '';
    }
    return '';
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center p-8">
          <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-gray-700 text-lg font-medium">Memuat event...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-6 p-8 bg-white rounded-2xl shadow-md text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-yellow-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-800">{error}</h3>
          <button
            onClick={() => navigate('/home')}
            className="px-6 py-3 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium transition-colors duration-300 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  // Event details
  return (
    <div className="mt-10 min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} lg:grid-cols-2 gap-8 p-6 md:p-8`}>
            {/* Event Details Section */}
            <div className="flex flex-col order-2 lg:order-1">
              <div className="mb-6 pb-6">
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                  {eventDetails.title}
                </h2>
                <p className="text-gray-600 leading-relaxed">
                  {eventDetails.description}
                </p>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-start">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center mr-4">
                    <Calendar className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Waktu Mulai</h3>
                    <p className="text-gray-600">
                      {new Date(eventDetails.start_time).toLocaleString('id-ID', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center mr-4">
                    <Clock className="w-5 h-5 text-yellow-500" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Waktu Selesai</h3>
                    <p className="text-gray-600">
                      {new Date(eventDetails.end_time).toLocaleString('id-ID', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>

                {eventDetails.rules && (
                  <div className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-yellow-50 flex items-center justify-center mr-4">
                      <Info className="w-5 h-5 text-yellow-500" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">Aturan Event</h3>
                      <p className="text-gray-600">{eventDetails.rules}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Products List */}
              {eventDetails.products?.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-100">Produk Terkait</h3>
                  <div className={`grid ${isMobile ? 'grid-cols-2 gap-3' : 'grid-cols-1 md:grid-cols-2 gap-4'}`}>
                    {eventDetails.products.map((product) => {
                      const allImages = parseImageUrls(getProductImage(product));
                      const finalPrice = getFinalPrice(product);
                      const originalPrice = product.product_price || 0;
                      const discountPercentage = getDiscountPercentage(product);

                      return (
                        <div
                          key={product.id}
                          className={`bg-white rounded-xl shadow-sm overflow-hidden transition-transform duration-200 hover:shadow-md hover:scale-105 border border-gray-200 flex flex-col ${isMobile ? 'p-2' : 'p-4'}`}
                        >
                          <div
                            className={`relative ${isMobile ? 'h-20' : 'h-48'} overflow-hidden cursor-pointer`}
                            onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                          >
                            {allImages[0] ? (
                              <img
                                loading="lazy"
                                src={allImages[0]}
                                alt={`Gambar produk ${product.product_name}`}
                                className="w-full h-full object-cover"
                                onError={(e) => (e.target.src = 'https://placehold.co/300x200?text=Product')}
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center">
                                <div className={`w-${isMobile ? '6' : '12'} h-${isMobile ? '6' : '12'} text-gray-400 mb-2`}>
                                  <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth="2"
                                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                  </svg>
                                </div>
                                <span className={`text-gray-500 ${isMobile ? 'text-xs' : 'text-xs'}`}>Gambar Tidak Tersedia</span>
                              </div>
                            )}

                            {discountPercentage > 0 && (
                              <div className={`absolute top-1 right-1 bg-yellow-500 text-white ${isMobile ? 'text-xs px-1 py-0.5' : 'text-xs font-medium px-2 py-1'} rounded-full`}>
                                {discountPercentage}% OFF
                              </div>
                            )}
                          </div>

                          <div className={`flex flex-col flex-1 ${isMobile ? 'space-y-1' : 'space-y-2'}`}>
                            <div
                              onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                              className="cursor-pointer space-y-1 flex-1"
                            >
                              <h3 className={`font-medium text-gray-900 ${isMobile ? 'text-xs line-clamp-1' : 'text-sm line-clamp-2'}`}>
                                {product.product_name}
                              </h3>

                              {isMobile && getVariantName(product) && (
                                <p className="text-gray-500 text-xs">{getVariantName(product)}</p>
                              )}

                              <div className="flex items-center justify-between">
                                <span className={`text-yellow-600 font-medium ${isMobile ? 'text-sm' : ''}`}>Rp {formatPrice(finalPrice)}</span>
                                {discountPercentage > 0 && (
                                  <span className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-xs'} line-through`}>Rp {formatPrice(originalPrice)}</span>
                                )}
                              </div>

                              <div className={`flex items-center justify-between text-xs text-gray-600 ${isMobile ? 'mt-1' : ''}`}>
                                <span>Stok: {getEventStock(product)}</span>
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-${isMobile ? '2' : '3'} h-${isMobile ? '2' : '3'} ${i < getAvgRating(product) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                                    />
                                  ))}
                                  {getTotalRatings(product) > 0 && (
                                    <span className="ml-1">({getTotalRatings(product)})</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                              className={`w-full mt-${isMobile ? '1' : '3'} py-${isMobile ? '1.5' : '2'} bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg font-medium transition-colors duration-300 flex items-center justify-center ${isMobile ? 'text-xs' : ''}`}
                            >
                              <ShoppingCart className={`w-${isMobile ? '3' : '4'} h-${isMobile ? '3' : '4'} mr-${isMobile ? '1' : '2'}`} />
                              Lihat Detail
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(!eventDetails.products || eventDetails.products.length === 0) && (
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 text-center">
                  <div className="w-12 h-12 text-gray-300 mx-auto mb-3">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-16"
                      />
                    </svg>
                  </div>
                  <p className="text-gray-500">Tidak ada produk terkait untuk event ini.</p>
                </div>
              )}
            </div>

            {/* Banner Image Section */}
            <div className="order-1 lg:order-2">
              <div className="sticky top-6">
                <div className="rounded-xl overflow-hidden shadow-lg">
                  <img
                    src={eventDetails.banner_url}
                    alt={eventDetails.title}
                    className="w-full h-auto object-cover"
                  />
                </div>

                {/* Event Status Badge */}
                <div className="mt-4 flex justify-center">
                  <div className="inline-flex items-center px-6 py-3 bg-yellow-500 text-white rounded-full text-base font-semibold">
                    <Award className="w-5 h-5 mr-2" />
                    {new Date(eventDetails.end_time) < new Date() ? 'TELAH SELESAI' : 'Event Aktif'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BannerEventDetail;