import { useCallback, useRef, useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { getSearchSuggestions, searchProducts, searchSellers } from '../api/SearchGet';
import { getTrendingProducts } from '../api/ProductGet';
import PropTypes from 'prop-types';
import { SearchIcon, Store, Package, Tag } from 'lucide-react';

const getSuggestionKey = (suggestion, index) => {
  if (suggestion.type === 'keyword') {
    return `keyword-${suggestion.keyword}-${index}`;
  } else if (suggestion.type === 'product') {
    return `product-${suggestion.id || suggestion.product_name}-${index}`;
  } else if (suggestion.type === 'seller') {
    return `seller-${suggestion.id || suggestion.store_name}-${index}`;
  }
  return `suggestion-${index}`;
};

export const useHandleInputChange = (setQuery, onSuggest, setShowSuggestions, onClearSuggestions, onEmptySuggestions) => {
  const debounceTimeout = useRef(null);

  return (e) => {
    const value = e.target.value;
    setQuery(value);

    if (value.length >= 1) {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
      onClearSuggestions();
      setShowSuggestions(true);
      debounceTimeout.current = setTimeout(() => {
        onSuggest(value);
      }, 300);
    } else {
      onClearSuggestions();
      if (onEmptySuggestions) {
        setShowSuggestions(true);
        onEmptySuggestions();
      } else {
        setShowSuggestions(false);
      }
    }
  };
};

export const useHandleSuggestionClick = (setQuery, setShowSuggestions, navigate, suggestions) => {
  return (suggestion) => {
    const queryValue = suggestion.keyword || suggestion.product_name || suggestion.store_name || '';
    if (!queryValue) {
      setShowSuggestions(true);
      return;
    }
    setQuery(queryValue);
    setShowSuggestions(false);

    navigate(`/hasil-search/all/${encodeURIComponent(queryValue)}`, {
      state: { selectedItem: suggestion, searchResults: suggestions, suggestionType: suggestion.type },
    });
  };
};

export const useHandleKeyDown = (query, navigate) => {
  return (e) => {
    if (e.key === 'Enter' && query.trim()) {
      navigate(`/hasil-search/all/${encodeURIComponent(query)}`);
    }
  };
};

export const useHandleSuggest = (setSuggestions) => {
  return useCallback(
    async (query) => {
      try {
        const data = await getSearchSuggestions({ query });
        const keywordSuggestions = Array.isArray(data.keywords)
          ? data.keywords
            .map((kw, index) => {
              if (typeof kw === 'object' && kw.seller && Array.isArray(kw.seller) && kw.seller[0]) {
                return {
                  type: 'seller',
                  store_name: kw.seller[0],
                  id: kw.id || `seller-${index}`,
                };
              } else if (typeof kw === 'string' && kw) {
                return { type: 'keyword', keyword: kw };
              }
              return null;
            })
            .filter((suggestion) => suggestion !== null)
          : [];
        const productSuggestions = Array.isArray(data.products)
          ? data.products
            .filter((prod) => prod.id && prod.product_name)
            .map((prod) => ({
              type: 'product',
              id: prod.id,
              product_name: prod.product_name,
              variants: prod.variants || [],
              total_stock: prod.stock || 0,
              product_price: prod.product_price || 0,
              product_description: prod.product_description || '',
              image: prod.product_image_url || '',
            }))
          : [];
        const sellerSuggestions = Array.isArray(data.sellers)
          ? data.sellers
            .filter((seller) => seller.id && (seller.store_name || seller.business_name))
            .map((seller) => ({
              type: 'seller',
              id: seller.id,
              store_name: seller.store_name || seller.business_name || '',
              seller_description: seller.seller_description || '',
              store_image_url: seller.store_image_url || '',
              is_delivery_available: seller.is_delivery_available,
              delivery_fee: seller.delivery_fee,
              business_name: seller.business_name,
              kabupaten: seller.kabupaten,
              kecamatan: seller.kecamatan,
              kelurahan: seller.kelurahan,
              average_rating: seller.average_rating || '0.0',
              total_followers: seller.total_followers || 0,
              total_sold: seller.total_sold || 0,
            }))
          : [];
        setSuggestions([...keywordSuggestions, ...productSuggestions, ...sellerSuggestions]);
      } catch (error) {
        setSuggestions([]);
      }
    },
    [setSuggestions]
  );
};

export const useHandleSearch = (
  setCurrentQuery,
  setSearchResults,
  setIsResultsVisible,
  setPagination,
  setHasMore,
  paginationLimit = 20
) => {
  const offsetRef = useRef(0);

  return useCallback(
    async (query, targetName = '', searchType = 'all', append = false) => {
      try {
        if (!append) {
          offsetRef.current = 0;
        }
        const currentOffset = offsetRef.current;
        if (setCurrentQuery) setCurrentQuery(query);
        let products = [];
        let sellers = [];

        if (searchType === 'all' || searchType === 'product') {
          const productData = await searchProducts({
            query,
            limit: paginationLimit,
            offset: currentOffset,
          });
          products = Array.isArray(productData.products)
            ? productData.products
              .filter((prod) => prod.id && prod.product_name)
              .map((prod) => {
                const productImages = (() => {
                  try {
                    if (typeof prod.product_image_url === 'string') {
                      if (prod.product_image_url.trim().startsWith('[')) {
                        const parsed = JSON.parse(prod.product_image_url);
                        return Array.isArray(parsed) ? parsed : [];
                      }
                      return [prod.product_image_url.trim()];
                    }
                    return [];
                  } catch {
                    return [];
                  }
                })();

                const variants = Array.isArray(prod.variants)
                  ? prod.variants.map((variant) => ({
                    id: variant.id,
                    name: variant.name || variant.variant_name || '',
                    stock: variant.variant_stock || 0,
                    final_price: variant.variant_price || prod.product_price || 0,
                    image: variant.variant_image_url || '',
                    variant_image_url: variant.variant_image_url || prod.product_image_url || '',
                  }))
                  : [];

                return {
                  type: 'product',
                  id: prod.id,
                  name: prod.name || prod.product_name,
                  product_name: prod.product_name,
                  product_description: prod.product_description || '',
                  product_price: prod.product_price || 0,
                  finalPrice: prod.finalPrice || prod.product_price || 0,
                  discountPercentage: prod.discountPercentage || 0,
                  avg_rating: prod.avg_rating || 0,
                  terjual: prod.terjual || 0,
                  stock: prod.stock || prod.total_stock || 0,
                  seller_name: prod.seller_name || '',
                  images: productImages,
                  variants,
                  distanceInKm: prod.distanceInKm ? parseFloat(prod.distanceInKm.toFixed(1)) : null,
                };
              })
            : [];
        }

        if (searchType === 'all' || searchType === 'seller') {
          const sellerData = await searchSellers({
            query,
            limit: paginationLimit,
            offset: currentOffset,
          });
          sellers = Array.isArray(sellerData.sellers)
            ? sellerData.sellers
              .filter((seller) => seller.id && (seller.store_name || seller.business_name))
              .map((seller) => ({
                type: 'seller',
                id: seller.id,
                store_name: seller.store_name || seller.business_name || '',
                seller_description: seller.seller_description || '',
                store_image_url: seller.store_image_url || '',
                is_delivery_available: seller.is_delivery_available,
                delivery_fee: seller.delivery_fee,
                business_name: seller.business_name,
                kabupaten: seller.kabupaten,
                kecamatan: seller.kecamatan,
                kelurahan: seller.kelurahan,
                average_rating: seller.average_rating || '0.0',
                total_followers: seller.total_followers || 0,
                total_sold: seller.total_sold || 0,
                products: Array.isArray(seller.products)
                  ? seller.products
                    .filter((prod) => prod.id && prod.product_name)
                    .map((prod) => {
                      const productImages = (() => {
                        try {
                          if (typeof prod.product_image_url === 'string') {
                            if (prod.product_image_url.trim().startsWith('[')) {
                              const parsed = JSON.parse(prod.product_image_url);
                              return Array.isArray(parsed) ? parsed : [];
                            }
                            return [prod.product_image_url.trim()];
                          }
                          return [];
                        } catch {
                          return [];
                        }
                      })();

                      const variants = Array.isArray(prod.variants)
                        ? prod.variants.map((variant) => ({
                          id: variant.id,
                          name: variant.name || variant.variant_name || '',
                          stock: variant.variant_stock || 0,
                          final_price: variant.variant_price || prod.product_price || 0,
                          image: variant.variant_image_url || '',
                          variant_image_url: variant.variant_image_url || prod.product_image_url || '',
                        }))
                        : [];

                      return {
                        id: prod.id,
                        name: prod.name || prod.product_name,
                        product_name: prod.product_name,
                        product_description: prod.product_description || '',
                        product_price: prod.product_price || 0,
                        finalPrice: prod.finalPrice || prod.product_price || 0,
                        discountPercentage: prod.discountPercentage || 0,
                        avg_rating: prod.avg_rating || 0,
                        terjual: prod.terjual || 0,
                        stock: prod.stock || prod.total_stock || 0,
                        seller_name: seller.store_name || seller.business_name || '',
                        images: productImages,
                        variants,
                        distanceInKm: prod.distanceInKm ? parseFloat(prod.distanceInKm.toFixed(1)) : null,
                      };
                    })
                  : [],
              }))
            : [];
        }

        const combinedResults = [...products, ...sellers].filter(
          (item) => item.product_name || item.store_name
        );
        const nextOffset = currentOffset + combinedResults.length;
        offsetRef.current = nextOffset;

        if (setSearchResults) {
          setSearchResults((prev) => (append ? [...prev, ...combinedResults] : combinedResults));
        }
        if (setIsResultsVisible) setIsResultsVisible(true);
        if (setPagination) {
          setPagination({
            limit: paginationLimit,
            offset: nextOffset,
          });
        }
        if (setHasMore) {
          setHasMore(combinedResults.length >= paginationLimit);
        }
        return combinedResults;
      } catch (error) {
        if (!append && setSearchResults) {
          setSearchResults([]);
        }
        if (setIsResultsVisible) setIsResultsVisible(true);
        if (setHasMore) setHasMore(false);
        return [];
      }
    },
    [paginationLimit, setCurrentQuery, setSearchResults, setIsResultsVisible, setPagination, setHasMore]
  );
};

export const useHandleLoadMore = (hasMore, currentQuery, handleSearch) => {
  return () => {
    if (hasMore && currentQuery) {
      handleSearch(currentQuery, '', 'all', true);
    }
  };
};

export const useHandleClearSuggestions = (
  setSuggestions,
  setSearchResults,
  setIsResultsVisible,
  setPagination,
  setHasMore,
  setCurrentQuery
) => {
  return () => {
    setSuggestions([]);
    setSearchResults([]);
    setIsResultsVisible(false);
    setPagination({ limit: 20, offset: 0 });
    setHasMore(true);
    setCurrentQuery('');
  };
};

export const useHandleSelect = (navigate, searchResults) => {
  return (item) => {
    if (item.type === 'product') {
      navigate(`/hasil-search/${encodeURIComponent(item.product_name || 'all')}/${encodeURIComponent(item.product_name || '')}`, {
        state: { selectedItem: item, searchResults },
      });
    } else if (item.type === 'seller') {
      if (!item.store_name || !item.id) {
        return;
      }
      navigate(`/seller/${encodeURIComponent(item.store_name)}/${item.id}`, {
        state: { selectedItem: item, searchResults },
      });
    }
  };
};

export function SearchInputKomponen({ onSearch, onSuggest, onLoadEmptySuggestions, onMobileOpen, suggestions, onClearSuggestions, isLoading, isSuggestionsLoading, query, setQuery, pageMode = false }) {
  const [showSuggestions, setShowSuggestions] = useState(pageMode);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const navigate = useNavigate();

  const handleInputChange = useHandleInputChange(
    setQuery,
    onSuggest,
    setShowSuggestions,
    onClearSuggestions,
    pageMode ? onLoadEmptySuggestions : undefined
  );
  const handleSuggestionClick = useHandleSuggestionClick(setQuery, setShowSuggestions, navigate, suggestions);
  const handleKeyDown = useHandleKeyDown(query, navigate);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        inputRef.current &&
        !inputRef.current.contains(event.target) &&
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
        onClearSuggestions();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClearSuggestions]);

  const memoizedSuggestions = useMemo(() => {
    return suggestions.filter((suggestion) => suggestion.keyword || suggestion.product_name || suggestion.store_name);
  }, [suggestions]);

  const openMobileSearch = () => {
    if (!pageMode && window.matchMedia('(max-width: 1023px)').matches && onMobileOpen) {
      onMobileOpen(query);
      return true;
    }
    return false;
  };

  const openSuggestions = () => {
    setShowSuggestions(true);
    if (query.trim()) onSuggest(query.trim());
    else onLoadEmptySuggestions();
  };

  const renderSuggestion = (suggestion, idx) => {
    const displayName = suggestion.keyword || suggestion.product_name || suggestion.store_name || '';
    if (!displayName) return null;

    let Icon;
    switch (suggestion.type) {
      case 'keyword':
        Icon = Tag;
        break;
      case 'product':
        Icon = Package;
        break;
      case 'seller':
        Icon = Store;
        break;
      default:
        Icon = null;
    }

    return (
      <button
        type="button"
        key={getSuggestionKey(suggestion, idx)}
        className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-[#24333C] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
        onClick={() => handleSuggestionClick(suggestion)}
        role="option"
        aria-selected={false}
      >
        {suggestion.image ? (
          <img src={suggestion.image} alt="" className="h-10 w-10 shrink-0 rounded-md bg-[#F1F4F6] object-cover" />
        ) : (
          Icon && <Icon className="h-4 w-4 shrink-0 text-[#526470]" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1 truncate" title={displayName}>{displayName}</span>
        {suggestion.product_price ? (
          <span className="shrink-0 text-xs font-semibold text-[#526470]">
            Rp{new Intl.NumberFormat('id-ID').format(Number(suggestion.product_price) || 0)}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <div
      className="relative w-full"
      data-name="Search-Input-komponen"
      role="search"
    >
      <div className="flex min-h-11 items-center rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] p-1 transition-colors hover:border-[#24333C] focus-within:border-[#24333C] focus-within:bg-white">
        <input
          type="text"
          className="w-full min-w-0 bg-transparent px-2.5 py-2 text-base text-[#24333C] outline-none placeholder-[#526470] md:px-3 md:text-sm"
          placeholder="Cari produk UMKM, kopi, batik..."
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          autoFocus={pageMode}
          onFocus={() => {
            if (!openMobileSearch()) openSuggestions();
          }}
          disabled={isLoading}
          ref={inputRef}
          aria-label="Cari makanan atau toko"
          aria-autocomplete="list"
          aria-controls="suggestions-list"
          aria-expanded={showSuggestions}
        />
        <button
          type="button"
          onClick={() => {
            if (openMobileSearch()) return;
            if (query.trim()) onSearch(query.trim());
            else openSuggestions();
          }}
          disabled={isLoading}
          className="inline-flex min-h-9 items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F47321] hover:bg-[#D96218] text-white text-sm font-bold transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white md:px-4"
        >
          <SearchIcon className="h-4 w-4" aria-hidden="true" />
          {isLoading ? '...' : 'Cari'}
        </button>
      </div>
      {showSuggestions && (
        <div
          id="suggestions-list"
          ref={suggestionsRef}
          className={`${pageMode ? 'relative mt-3 max-h-[calc(100dvh-11rem)]' : 'absolute left-0 top-full z-40 mt-2 max-h-80'} w-full overflow-y-auto rounded-xl border border-[#DDE5EA] bg-white ${pageMode ? '' : 'shadow-lg'}`}
          role="listbox"
        >
          {isSuggestionsLoading ? (
            <div className="px-4 py-3 text-sm text-[#526470]" role="status">
              Memuat saran...
            </div>
          ) : memoizedSuggestions.length ? (
            <div className="divide-y divide-[#E8EDF0]">
              {memoizedSuggestions.map((suggestion, idx) => renderSuggestion(suggestion, idx))}
            </div>
          ) : (
            <div className="px-4 py-3 text-sm text-[#526470]" role="status">
              Belum ada saran. Coba kata kunci lain.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

SearchInputKomponen.propTypes = {
  onSearch: PropTypes.func.isRequired,
  onSuggest: PropTypes.func.isRequired,
  onLoadEmptySuggestions: PropTypes.func.isRequired,
  onMobileOpen: PropTypes.func,
  suggestions: PropTypes.array.isRequired,
  onClearSuggestions: PropTypes.func.isRequired,
  isLoading: PropTypes.bool.isRequired,
  isSuggestionsLoading: PropTypes.bool.isRequired,
  query: PropTypes.string.isRequired,
  setQuery: PropTypes.func.isRequired,
  pageMode: PropTypes.bool,
};

export function SearchComponent({ pageMode = false, initialQuery = '' }) {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [searchResults, setSearchResults] = useState([]);
  const [isResultsVisible, setIsResultsVisible] = useState(true);
  const [pagination, setPagination] = useState({ limit: 20, offset: 0 });
  const [hasMore, setHasMore] = useState(true);
  const [currentQuery, setCurrentQuery] = useState('');
  const searchRef = useRef(null);
  const trendingRequestRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { query: urlQuery } = useParams();

  const handleSuggest = useHandleSuggest(setSuggestions);
  const handleClearSuggestions = useHandleClearSuggestions(
    setSuggestions,
    setSearchResults,
    setIsResultsVisible,
    setPagination,
    setHasMore,
    setCurrentQuery
  );
  const handleSearch = useHandleSearch(
    setCurrentQuery,
    setSearchResults,
    setIsResultsVisible,
    setPagination,
    setHasMore,
    20
  );

  const loadSuggestions = async (searchText) => {
    setIsSuggestionsLoading(true);
    await handleSuggest(searchText);
    setIsSuggestionsLoading(false);
  };

  const loadTrendingSuggestions = async () => {
    if (trendingRequestRef.current) return;
    trendingRequestRef.current = true;
    setIsSuggestionsLoading(true);
    try {
      const data = await getTrendingProducts({ limit: 8 });
      const products = Array.isArray(data?.products) ? data.products : [];
      setSuggestions(products.map((product) => ({
        type: 'product',
        id: product.id,
        product_name: product.product_name || product.name || '',
        product_price: product.product_price || product.price || 0,
        image: product.product_image_url || product.image || '',
      })));
    } catch {
      setSuggestions([]);
    } finally {
      trendingRequestRef.current = false;
      setIsSuggestionsLoading(false);
    }
  };

  const openMobileSearch = (initialQuery = '') => {
    navigate('/search', { state: { query: initialQuery } });
  };

  useEffect(() => {
    if (location.pathname.startsWith('/hasil-search') && urlQuery) {
      setQuery(decodeURIComponent(urlQuery));
    }
  }, [urlQuery, location.pathname]);

  useEffect(() => {
    if (!location.pathname.startsWith('/hasil-search') && !location.pathname.startsWith('/seller') && location.pathname !== '/search') {
      setQuery('');
      setSuggestions([]);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!pageMode) return;
    if (!initialQuery.trim()) loadTrendingSuggestions();
  }, []);

  const onSearch = async (searchText, targetName = '', searchType = 'all') => {
    setIsLoading(true);
    const results = await handleSearch(searchText, targetName, searchType);
    navigate(`/hasil-search/all/${encodeURIComponent(searchText)}`, {
      state: { searchResults: results, suggestionType: searchType },
    });
    setIsLoading(false);
  };

  return (
    <div ref={searchRef} className={`relative w-full ${pageMode ? 'pt-1' : ''}`} data-name="Search Component">
      <SearchInputKomponen
        onSearch={onSearch}
        onSuggest={loadSuggestions}
        onLoadEmptySuggestions={loadTrendingSuggestions}
        onMobileOpen={openMobileSearch}
        suggestions={suggestions}
        onClearSuggestions={handleClearSuggestions}
        isLoading={isLoading}
        isSuggestionsLoading={isSuggestionsLoading}
        query={query}
        setQuery={setQuery}
        pageMode={pageMode}
      />
    </div>
  );
}

SearchComponent.propTypes = {
  pageMode: PropTypes.bool,
  initialQuery: PropTypes.string,
};

export function SearchPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialQuery = typeof location.state?.query === 'string' ? location.state.query : '';

  return (
    <section className="min-h-[100dvh] bg-[#FFFDF7] px-4 pb-8 pt-3 sm:px-6" aria-labelledby="mobile-search-heading">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Kembali"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#DDE5EA] bg-white text-[#24333C] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
          >
            <span aria-hidden="true" className="text-xl leading-none">‹</span>
          </button>
          <h1 id="mobile-search-heading" className="text-lg font-bold text-[#24333C]">Cari produk dan toko</h1>
        </header>
        <SearchComponent pageMode initialQuery={initialQuery} />
      </div>
    </section>
  );
}
