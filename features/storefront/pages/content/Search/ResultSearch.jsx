import React, { Suspense, lazy, useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import { HelmetProvider, Helmet } from '@/components/legacy-head';
import PropTypes from 'prop-types';

import { useHandleSearch, useHandleLoadMore } from '../../../handlers/searchHandlers';
import SkeletonProductCard from '../../../Ui/SkeletonProductCard';
import SkeletonSellerCard from '../../../Ui/SkeletonSellerCard';

const ProductDesign = lazy(() => import('../../../Ui/ProductDesign'));
const SellerDesign = lazy(() => import('../../../Ui/SellerDesainSearch'));

// Error Boundary Component
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="text-center text-red-500 font-poppins py-4">
          Terjadi kesalahan saat merender item. Silakan coba lagi.
        </div>
      );
    }
    return this.props.children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
};

// Loading Indicator Component
function LoadingIndicator() {
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <svg
        className="w-8 h-8 text-yellow-400 animate-spin"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M4 12a8 8 0 018-8v8h8a8 8 0 11-16 0z"
        />
      </svg>
      <span className="mt-2 text-yellow-600 text-sm font-poppins">
        SEDANG DIMUAT
      </span>
    </div>
  );
}

// Utility function to chunk array into groups of n
const chunkArray = (array, size, isMobile = false) => {
  if (isMobile && size > 2) {
    size = 2;
  }
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
};

// Utility function to capitalize first letter
const capitalizeFirstLetter = (string) => {
  if (!string) return 'Semua';
  return string.charAt(0).toUpperCase() + string.slice(1);
};

// Function to parse image URLs
const parseImageUrls = (imageUrl) => {
  const defaultImage = 'https://placehold.co/300x200?text=Product';

  if (!imageUrl) {
    return [defaultImage];
  }

  try {
    // Handle array of URLs (e.g., images field from API)
    if (Array.isArray(imageUrl)) {
      const validUrls = imageUrl.filter(url => url && typeof url === 'string' && url.startsWith('http'));
      return validUrls.length > 0 ? validUrls : [defaultImage];
    }
    // Handle single HTTP URL
    if (typeof imageUrl === 'string' && imageUrl.startsWith('http')) {
      return [imageUrl];
    }
    // Handle JSON string array
    if (typeof imageUrl === 'string' && imageUrl.startsWith('[')) {
      const parsed = JSON.parse(imageUrl);
      if (Array.isArray(parsed)) {
        const validUrls = parsed.filter(url => url && typeof url === 'string' && url.startsWith('http'));
        return validUrls.length > 0 ? validUrls : [defaultImage];
      }
    }
    // Handle unexpected cases
    return [defaultImage];
  } catch (e) {
    return [defaultImage];
  }
};

// Function to map and normalize product data
const mapProducts = (products, seller = null) => {
  return products.map((product) => {
    const productImageSource = product.images || product.product_image_url || product.image ||
      (Array.isArray(product.variants) && product.variants.length > 0 && product.variants[0].variant_image_url
        ? product.variants[0].variant_image_url
        : null);
    const productImages = parseImageUrls(productImageSource);

    return {
      ...product,
      id: product.id,
      product_name: product.product_name || product.name || 'Unnamed Product',
      price: product.finalPrice || product.product_price || 0,
      originalPrice: product.product_price || 0,
      discountPercentage: product.discountPercentage || product.applied_discount || 0,
      stock: product.finalStock || product.stock || product.total_stock || 0,
      sold: product.terjual || product.sold || 0,
      average_rating: product.avg_rating || product.average_rating || null,
      total_reviews: product.total_reviews || 0,
      images: productImages,
      keywords: product.keywords || [],
      variants: Array.isArray(product.variants)
        ? product.variants.map((variant) => {
          const variantImages = parseImageUrls(
            variant.variant_image_url ||
            variant.image ||
            productImages[0] ||
            'https://placehold.co/300x200?text=Product'
          );
          return {
            ...variant,
            id: variant.id,
            variant_name: variant.variant_name || variant.name || 'Varian Tanpa Nama',
            variant_price: variant.final_price || variant.variant_price || product.product_price || 0,
            original_price: variant.original_price || variant.variant_price || product.product_price || 0,
            variant_stock: variant.variant_stock || variant.stock || 0,
            images: variantImages,
          };
        })
        : [],
      distanceInKm: seller ? seller.distanceInKm : product.distanceInKm ? parseFloat(product.distanceInKm.toFixed(1)) : null,
      seller_name: seller ? seller.store_name : product.seller_name || 'Toko Tidak Diketahui',
    };
  });
};

// Function to flatten products from search results
const flattenProducts = (results) => {
  const allProducts = [];
  results.forEach((item) => {
    if (item.type === 'seller' && item.products && item.products.length > 0) {
      allProducts.push(...mapProducts(item.products, item));
    } else if (item.type === 'product') {
      allProducts.push(mapProducts([item])[0]);
    }
  });
  const uniqueProducts = Array.from(
    new Map(allProducts.map((product) => [product.id, product])).values()
  );
  return uniqueProducts;
};

// Seller Results Component
function SellerResults({ sellers, isLoading, hasMore, lastResultElementRef, filterType }) {
  const isMobile = window.innerWidth < 640;

  if (filterType !== 'seller') return null;

  return (
    <div className="mt-8 mb-8">
      {isLoading && !sellers.length ? (
        <div className="grid grid-cols-1 gap-6 sm:gap-8">
          {Array.from({ length: 4 }).map((_, index) => (
            <SkeletonSellerCard key={`seller-skeleton-${index}`} />
          ))}
        </div>
      ) : sellers.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:gap-8">
          {sellers.map((seller, index) => {
            if (!seller.store_name || seller.store_name === 'Toko Tidak Diketahui') {
              return null;
            }
            const isLastElement = sellers.length === index + 1;
            return (
              <div
                key={`seller-${seller.id}`}
                ref={isLastElement && hasMore ? lastResultElementRef : null}
                className="w-full"
              >
                <ErrorBoundary>
                  <Suspense fallback={<SkeletonSellerCard />}>
                    <SellerDesign
                      seller={{
                        ...seller,
                        average_rating: seller.average_rating || null,
                        total_reviews: seller.total_reviews || 0,
                        total_followers: seller.total_followers || 0,
                        total_sold: seller.total_sold || 0,
                      }}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center text-gray-500 font-poppins py-4">
          Tidak ada toko ditemukan
        </div>
      )}
    </div>
  );
}

SellerResults.propTypes = {
  sellers: PropTypes.array.isRequired,
  isLoading: PropTypes.bool.isRequired,
  hasMore: PropTypes.bool.isRequired,
  lastResultElementRef: PropTypes.func,
  filterType: PropTypes.oneOf(['product', 'seller', 'all']).isRequired,
};

// Product Results Component
function ProductResults({ products, isLoading, hasMore, lastResultElementRef, filterType }) {
  const isMobile = window.innerWidth < 640;
  const productChunks = chunkArray(products, isMobile ? 2 : 5, isMobile);

  if (filterType !== 'product') return null;

  return (
    <div>
      {isLoading && !products.length ? (
        <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: isMobile ? 2 : 5 }).map((_, index) => (
            <div key={`product-skeleton-${index}`} className="w-full min-w-0">
              <SkeletonProductCard />
            </div>
          ))}
        </div>
      ) : products.length > 0 ? (
        <div className="flex flex-col gap-6">
          {productChunks.map((chunk, chunkIndex) => (
            <div
              key={`product-chunk-${chunkIndex}`}
              className="mt-8 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {chunk.map((product, index) => {
                const isLastElement = chunkIndex === productChunks.length - 1 && index === chunk.length - 1;
                return (
                  <div
                    key={`product-${product.id}`}
                    ref={isLastElement && hasMore ? lastResultElementRef : null}
                    className="w-full min-w-0"
                  >
                    <ErrorBoundary>
                      <Suspense fallback={<SkeletonProductCard />}>
                        <ProductDesign product={product} isUnderSeller={false} />
                      </Suspense>
                    </ErrorBoundary>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center text-gray-500 font-poppins py-4">
          Tidak ada produk ditemukan
        </div>
      )}
    </div>
  );
}

ProductResults.propTypes = {
  products: PropTypes.array.isRequired,
  isLoading: PropTypes.bool.isRequired,
  hasMore: PropTypes.bool.isRequired,
  lastResultElementRef: PropTypes.func,
  filterType: PropTypes.oneOf(['product', 'seller', 'all']).isRequired,
};

// Combined Results Component for "Semua" filter
function CombinedResults({ sellers, isLoading, hasMore, lastResultElementRef, allProducts }) {
  const isMobile = window.innerWidth < 640;

  return (
    <div className="mt-8">
      {isLoading && !sellers.length && !allProducts.length ? (
        <div className="space-y-8">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={`seller-skeleton-group-${index}`}>
              <SkeletonSellerCard />
              <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {Array.from({ length: isMobile ? 2 : 5 }).map((_, idx) => (
                  <div key={`product-skeleton-${idx}`} className="w-full min-w-0">
                    <SkeletonProductCard />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : sellers.length > 0 || allProducts.length > 0 ? (
        <div className="space-y-8">
          {sellers.map((seller, index) => {
            if (!seller.store_name || seller.store_name === 'Toko Tidak Diketahui') {
              return null;
            }
            const sellerProducts = allProducts.filter(
              (product) => product.seller_name === seller.store_name
            );
            const productChunks = chunkArray(sellerProducts, isMobile ? 2 : 5, isMobile);
            const isLastSeller = sellers.length === index + 1;
            const isLastElement = isLastSeller && (!sellerProducts.length || productChunks.length === 0);

            return (
              <div key={`seller-group-${seller.id}`} className="space-y-4">
                <div
                  ref={isLastElement && hasMore ? lastResultElementRef : null}
                  className="w-full"
                >
                  <ErrorBoundary>
                    <Suspense fallback={<SkeletonSellerCard />}>
                      <SellerDesign
                        seller={{
                          ...seller,
                          average_rating: seller.average_rating || null,
                          total_reviews: seller.total_reviews || 0,
                          total_followers: seller.total_followers || 0,
                          total_sold: seller.total_sold || 0,
                        }}
                      />
                    </Suspense>
                  </ErrorBoundary>
                </div>
                {sellerProducts.length > 0 ? (
                  <div className="flex flex-col gap-6">
                    {productChunks.map((chunk, chunkIndex) => (
                      <div
                        key={`product-chunk-${seller.id}-${chunkIndex}`}
                        className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                      >
                        {chunk.map((product, idx) => {
                          const isLastProduct = isLastSeller && chunkIndex === productChunks.length - 1 && idx === chunk.length - 1;
                          return (
                            <div
                              key={`product-${product.id}`}
                              ref={isLastProduct && hasMore ? lastResultElementRef : null}
                              className="w-full min-w-0"
                            >
                              <ErrorBoundary>
                                <Suspense fallback={<SkeletonProductCard />}>
                                  <ProductDesign product={product} isUnderSeller={true} />
                                </Suspense>
                              </ErrorBoundary>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 font-poppins py-4">
                    Tidak ada produk untuk toko ini
                  </div>
                )}
              </div>
            );
          })}
          {allProducts
            .filter((product) => !sellers.some((seller) => seller.store_name === product.seller_name))
            .length > 0 && (
              <div className="space-y-4">
                {chunkArray(
                  allProducts.filter(
                    (product) => !sellers.some((seller) => seller.store_name === product.seller_name)
                  ),
                  isMobile ? 2 : 5,
                  isMobile
                ).map((chunk, chunkIndex) => (
                  <div
                    key={`product-chunk-standalone-${chunkIndex}`}
                    className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                  >
                    {chunk.map((product, idx) => {
                      const isLastProduct = chunkIndex === chunk.length - 1 && idx === chunk.length - 1;
                      return (
                        <div
                          key={`product-${product.id}`}
                          ref={isLastProduct && hasMore ? lastResultElementRef : null}
                          className="w-full min-w-0"
                        >
                          <ErrorBoundary>
                            <Suspense fallback={<SkeletonProductCard />}>
                              <ProductDesign product={product} isUnderSeller={false} />
                            </Suspense>
                          </ErrorBoundary>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
        </div>
      ) : (
        <div className="text-center text-gray-500 font-poppins py-4">
          Tidak ada toko atau produk ditemukan
        </div>
      )}
    </div>
  );
}

CombinedResults.propTypes = {
  sellers: PropTypes.array.isRequired,
  isLoading: PropTypes.bool.isRequired,
  hasMore: PropTypes.bool.isRequired,
  lastResultElementRef: PropTypes.func,
  allProducts: PropTypes.array.isRequired,
};


function FilterBar({ filterType, setFilterType }) {
  return (
    <div className="sticky top-16 mb-10 left-0 backdrop-blur py-4 z-10">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 md:px-8 flex flex-row gap-4">
        <button
          className={`px-4 py-2 font-poppins text-sm rounded-md ${filterType === 'all' ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-700'
            } hover:bg-yellow-500 hover:text-white transition-colors duration-200`}
          onClick={() => setFilterType('all')}
        >
          Semua
        </button>
        <button
          className={`px-4 py-2 font-poppins text-sm rounded-md ${filterType === 'seller' ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-700'
            } hover:bg-yellow-500 hover:text-white transition-colors duration-200`}
          onClick={() => setFilterType('seller')}
        >
          Toko
        </button>
        <button
          className={`px-4 py-2 font-poppins text-sm rounded-md ${filterType === 'product' ? 'bg-yellow-400 text-white' : 'bg-gray-200 text-gray-700'
            } hover:bg-yellow-500 hover:text-white transition-colors duration-200`}
          onClick={() => setFilterType('product')}
        >
          Produk
        </button>
      </div>
    </div>
  );
}

FilterBar.propTypes = {
  filterType: PropTypes.oneOf(['product', 'seller', 'all']).isRequired,
  setFilterType: PropTypes.func.isRequired,
};

// Helper to normalize search items
const mapSearchItem = (item) => {
  if (item.type === 'seller') {
    return {
      ...item,
      products: mapProducts(item.products || [], item),
      is_delivery_available: item.is_delivery_available,
      delivery_fee: item.delivery_fee,
      business_name: item.business_name,
      kabupaten: item.kabupaten,
      kecamatan: item.kecamatan,
      kelurahan: item.kelurahan,
      average_rating: item.average_rating || null,
      total_reviews: item.total_reviews || 0,
      total_followers: item.total_followers || 0,
      total_sold: item.total_sold || 0,
    };
  }
  return mapProducts([item])[0];
};

// Hasil Search Component
function HasilSearch() {
  const [searchResults, setSearchResults] = useState([]);
  const [isResultsVisible, setIsResultsVisible] = useState(true);
  const [, setPagination] = useState({ limit: 20, offset: 0 });
  const [hasMore, setHasMore] = useState(false);
  const [, setCurrentQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [decodedQuery, setDecodedQuery] = useState('');
  const [, setIsMobile] = useState(window.innerWidth < 640);
  const observer = useRef();
  const isLoadingMoreRef = useRef(false);
  const location = useLocation();
  const { productName, query } = useParams();

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 640);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSearch = useHandleSearch(
    setCurrentQuery,
    setSearchResults,
    setIsResultsVisible,
    setPagination,
    setHasMore,
    20
  );

  useEffect(() => {
    const newDecodedQuery = query ? decodeURIComponent(query) : '';
    setDecodedQuery(newDecodedQuery);

    if (!query) {
      setSearchResults([]);
      setIsResultsVisible(true);
      setHasMore(false);
      setLoading(false);
      return;
    }

        setLoading(true);
        let isCancelled = false;

        // Use pre-loaded selectedItem or searchResults from location.state if available
        if (location.state?.selectedItem) {
          const { selectedItem, searchResults: initialResults } = location.state;
          if (selectedItem.type === 'seller' && selectedItem.id && selectedItem.id !== 'search' && selectedItem.store_name) {
            setSearchResults([mapSearchItem(selectedItem)]);
            setIsResultsVisible(true);
            setHasMore(false);
            setLoading(false);
            return;
          } else if (selectedItem.type === 'product' && selectedItem.id && selectedItem.product_name) {
            setSearchResults([mapSearchItem(selectedItem)]);
            setIsResultsVisible(true);
            setHasMore(false);
            setLoading(false);
            return;
          } else if (Array.isArray(initialResults) && initialResults.length > 0) {
            const mapped = initialResults
              .filter((item) => (item.type === 'seller' ? item.id && item.store_name : item.id && item.product_name))
              .map(mapSearchItem);
            setSearchResults(mapped);
            setIsResultsVisible(true);
            setHasMore(initialResults.length >= 20);
            setLoading(false);
            return;
          }
            }

            const performSearch = async () => {
              try {
                let type = 'all';
                if (location.pathname.startsWith('/seller')) {
                  type = 'seller';
                } else if (productName && productName !== 'all') {
                  type = 'product';
                }

            const searchQuery = type === 'product' ? productName : newDecodedQuery;
            const response = await handleSearch(searchQuery, '', type, false);

            if (isCancelled) return;

            if (response && response.length > 0) {
              const mappedResults = response
                .filter((item) => {
                  if (item.type === 'seller') return item.id && item.store_name;
                  return item.type === 'product' && item.id && item.product_name;
                })
            .map(mapSearchItem);

              setSearchResults(mappedResults);
            } else {
              setSearchResults([]);
            }
          } catch (err) {
            if (!isCancelled) {
              setSearchResults([]);
            }
          } finally {
            if (!isCancelled) {
              setLoading(false);
            }
          }
        };

        performSearch();

        return () => {
          isCancelled = true;
        };
      }, [location.pathname, productName, query, handleSearch]);

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || isLoadingMoreRef.current || loading || loadingMore || !decodedQuery) {
      return;
    }
    isLoadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      let type = 'all';
      if (location.pathname.startsWith('/seller')) {
        type = 'seller';
      } else if (productName && productName !== 'all') {
        type = 'product';
      }
      const searchQuery = type === 'product' ? productName : decodedQuery;
      const moreResults = await handleSearch(searchQuery, '', type, true);

      if (moreResults && moreResults.length > 0) {
        const mappedMore = moreResults
          .filter((item) => {
            if (item.type === 'seller') return item.id && item.store_name;
            return item.type === 'product' && item.id && item.product_name;
          })
          .map(mapSearchItem);

  setSearchResults((prev) => {
    const existingIds = new Set(prev.map((p) => `${p.type}-${p.id}`));
    const uniqueMore = mappedMore.filter((p) => !existingIds.has(`${p.type}-${p.id}`));
    return [...prev, ...uniqueMore];
  });
}
} catch (err) {
  console.error('Error loading more search results:', err);
} finally {
  isLoadingMoreRef.current = false;
  setLoadingMore(false);
}
  }, [hasMore, loading, loadingMore, decodedQuery, location.pathname, productName, handleSearch]);

const lastResultElementRef = useCallback(
  (node) => {
    if (loading || loadingMore || !hasMore) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMoreRef.current) {
          handleLoadMore();
        }
      });
    if (node) observer.current.observe(node);
  },
  [loading, loadingMore, hasMore, handleLoadMore]
);

const sellers = searchResults.filter((item) => item.type === 'seller');
const allProducts = flattenProducts(searchResults);

return (
  <HelmetProvider>
    <Helmet>
      <title>Hasil Pencarian: {capitalizeFirstLetter(decodedQuery || 'Semua')} - CIHUY STORE</title>
      <meta name="description" content={`Temukan hasil pencarian untuk ${decodedQuery || 'semua'} di CIHUY STORE.`} />
    </Helmet>
    <div className="min-h-screen px-4 sm:px-6 md:px-8 py-6">
      <FilterBar filterType={filterType} setFilterType={setFilterType} />
      {decodedQuery && (
        <h1 className="text-xl sm:text-2xl font-poppins font-semibold text-gray-900">
          Hasil Pencarian: <span className="text-yellow-500">{capitalizeFirstLetter(decodedQuery)}</span>
        </h1>
      )}
      {isResultsVisible ? (
        <>
          {filterType === 'all' && (
            <CombinedResults
              sellers={sellers}
              isLoading={loading}
              hasMore={hasMore}
              lastResultElementRef={lastResultElementRef}
              allProducts={allProducts}
            />
          )}
          {filterType === 'seller' && (
            <SellerResults
              sellers={sellers}
              isLoading={loading}
              hasMore={hasMore}
              lastResultElementRef={lastResultElementRef}
              filterType={filterType}
            />
          )}
          {filterType === 'product' && (
            <ProductResults
              products={allProducts}
              isLoading={loading}
              hasMore={hasMore}
              lastResultElementRef={lastResultElementRef}
              filterType={filterType}
            />
          )}
            { loadingMore && <LoadingIndicator />}
          {!loading && sellers.length === 0 && allProducts.length === 0 && (
            <div className="text-center text-gray-500 font-poppins py-10">
              Tidak ada hasil pencarian
            </div>
          )}
        </>
      ) : (
        <div className="text-center text-gray-500 font-poppins py-10">
          Tidak ada hasil pencarian
        </div>
      )}
    </div>
  </HelmetProvider>
);
}

HasilSearch.propTypes = {};

export { HasilSearch };