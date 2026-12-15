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
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7]">
        <div className="flex flex-col items-center p-8">
          <div className="w-12 h-12 border-4 border-[#F47321] border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-[#526470] text-sm font-semibold">Memuat detail event...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7] px-4">
        <div className="flex flex-col items-center gap-4 p-8 bg-white border border-[#DCE3E9] rounded-2xl text-center max-w-md">
          <div className="w-14 h-14 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
            <AlertCircle className="w-7 h-7 text-[#F47321]" />
          </div>
          <h3 className="text-lg font-bold text-[#24333C]">{error}</h3>
          <button
            type="button"
            onClick={() => navigate('/home?sort=Terdekat')}
            className="px-5 py-2.5 bg-[#F47321] hover:bg-[#D96218] text-white rounded-[8px] text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  // Event details
  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#24333C] py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white border border-[#DCE3E9] rounded-2xl overflow-hidden">
          <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} lg:grid-cols-2 gap-8 p-6 md:p-8`}>
            {/* Event Details Section */}
            <div className="flex flex-col order-2 lg:order-1">
              <div className="mb-6 pb-5 border-b border-[#DCE3E9]">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-2">
                  Event Ekosistem UMKM
                </span>
                <h2 className="text-2xl md:text-3xl font-extrabold text-[#24333C] mb-3">
                  {eventDetails.title}
                </h2>
                <p className="text-sm text-[#526470] leading-relaxed">
                  {eventDetails.description}
                </p>
              </div>

              <div className="space-y-3 mb-8">
                <div className="flex items-start p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center mr-3">
                    <Calendar className="w-4 h-4 text-[#24333C]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Waktu Mulai</h3>
                    <p className="text-sm font-semibold text-[#24333C] mt-0.5">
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

                <div className="flex items-start p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center mr-3">
                    <Clock className="w-4 h-4 text-[#24333C]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Waktu Selesai</h3>
                    <p className="text-sm font-semibold text-[#24333C] mt-0.5">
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
                  <div className="flex items-start p-3 rounded-xl bg-[#F8FAFC] border border-[#DCE3E9]">
                    <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-[#E8F9F2] border border-[#B4D7CD] flex items-center justify-center mr-3">
                      <Info className="w-4 h-4 text-[#059669]" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#526470]">Aturan Event</h3>
                      <p className="text-sm text-[#24333C] mt-0.5">{eventDetails.rules}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Products List */}
              {eventDetails.products?.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-lg font-extrabold text-[#24333C] mb-4 pb-2 border-b border-[#DCE3E9]">
                    Produk Terkait
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    {eventDetails.products.map((product) => {
                      const allImages = parseImageUrls(getProductImage(product));
                      const finalPrice = getFinalPrice(product);
                      const originalPrice = product.product_price || 0;
                      const discountPercentage = getDiscountPercentage(product);

                      return (
                        <div
                          key={product.id}
                          className="bg-white rounded-xl overflow-hidden border border-[#DCE3E9] hover:border-[#24333C] transition-colors flex flex-col p-3"
                        >
                          <div
                            className="relative h-36 rounded-lg overflow-hidden cursor-pointer bg-[#F8FAFC] border border-[#DCE3E9] mb-2.5"
                            onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                          >
                            {allImages[0] ? (
                              <img
                                loading="lazy"
                                src={allImages[0]}
                                alt={`Gambar produk ${product.product_name}`}
                                className="w-full h-full object-contain"
                                onError={(e) => (e.target.src = '/Logo-Aplikasi.svg')}
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-[#526470]">
                                Gambar Tidak Tersedia
                              </div>
                            )}

                            {discountPercentage > 0 && (
                              <div className="absolute top-2 right-2 bg-[#FFEEB3] border border-[#24333C]/15 text-[#24333C] text-[10px] font-bold px-2 py-0.5 rounded-[6px]">
                                -{discountPercentage}%
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col flex-1 space-y-1.5">
                            <div
                              onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                              className="cursor-pointer flex-1 space-y-1"
                            >
                              <h3 className="font-bold text-[#24333C] text-xs sm:text-sm line-clamp-2">
                                {product.product_name}
                              </h3>

                              {getVariantName(product) && (
                                <p className="text-[#526470] text-xs">{getVariantName(product)}</p>
                              )}

                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#F47321] font-extrabold text-sm">Rp {formatPrice(finalPrice)}</span>
                                {discountPercentage > 0 && (
                                  <span className="text-[#526470] text-[11px] line-through">Rp {formatPrice(originalPrice)}</span>
                                )}
                              </div>

                              <div className="flex items-center justify-between text-[11px] text-[#526470]">
                                <span>Stok: {getEventStock(product)}</span>
                                <div className="flex items-center">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3 h-3 ${i < getAvgRating(product) ? 'text-[#F47321] fill-[#F47321]' : 'text-[#DCE3E9]'}`}
                                    />
                                  ))}
                                  {getTotalRatings(product) > 0 && (
                                    <span className="ml-1">({getTotalRatings(product)})</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => navigate(`/detail/produk/${product.product_name}/${getProductId(product)}`)}
                              className="w-full mt-2 py-2 bg-[#F47321] hover:bg-[#D96218] text-white rounded-[8px] font-bold transition-colors flex items-center justify-center text-xs cursor-pointer"
                            >
                              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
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
                <div className="p-6 bg-[#F8FAFC] rounded-xl border border-[#DCE3E9] text-center">
                  <p className="text-sm text-[#526470] font-medium">Tidak ada produk terkait untuk event ini.</p>
                </div>
              )}
            </div>

            {/* Banner Image Section */}
            <div className="order-1 lg:order-2">
              <div className="sticky top-24">
                <div className="rounded-2xl overflow-hidden border border-[#DCE3E9]">
                  <img
                    src={eventDetails.banner_url}
                    alt={eventDetails.title}
                    className="w-full h-auto object-contain"
                  />
                </div>

                {/* Event Status Badge */}
                <div className="mt-4 flex justify-center">
                  <div className={`inline-flex items-center px-5 py-2.5 rounded-[8px] border text-xs font-bold ${
                    new Date(eventDetails.end_time) < new Date()
                      ? 'bg-[#F8FAFC] border-[#DCE3E9] text-[#526470]'
                      : 'bg-[#E8F9F2] border-[#B4D7CD] text-[#059669]'
                  }`}>
                    <Award className="w-4 h-4 mr-2" />
                    {new Date(eventDetails.end_time) < new Date() ? 'TELAH SELESAI' : 'Event Sedang Aktif'}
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