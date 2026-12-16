import { useCallback, useRef, useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { getSearchSuggestions, searchProducts, searchSellers } from '../api/SearchGet';
import PropTypes from 'prop-types';
import { SearchIcon, Loader2, Store, Package, Tag } from 'lucide-react';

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

export const useHandleInputChange = (setQuery, onSuggest, setShowSuggestions, onClearSuggestions) => {
  const debounceTimeout = useRef(null);

  return (e) => {
    const value = e.target.value;
    setQuery(value);

    if (value.length >= 1) {
      if (debounceTimeout.current) {
        clearTimeout(debounceTimeout.current);
      }
      debounceTimeout.current = setTimeout(() => {
        onSuggest(value);
        setShowSuggestions(true);
      }, 300);
    } else {
      setShowSuggestions(false);
      onClearSuggestions();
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

export function SearchInputKomponen({ onSearch, onSuggest, suggestions, onClearSuggestions, isLoading, query, setQuery }) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const suggestionTimeout = useRef(null);
  const navigate = useNavigate();

  const handleInputChange = useHandleInputChange(setQuery, onSuggest, setShowSuggestions, onClearSuggestions);
  const handleSuggestionClick = useHandleSuggestionClick(setQuery, setShowSuggestions, navigate, suggestions);
  const handleKeyDown = useHandleKeyDown(query, navigate);

  useEffect(() => {
    if (showSuggestions && suggestions.length === 0) {
      suggestionTimeout.current = setTimeout(() => {
        setShowSuggestions(false);
      }, 2000);
    }
    return () => {
      if (suggestionTimeout.current) {
        clearTimeout(suggestionTimeout.current);
      }
    };
  }, [showSuggestions, suggestions]);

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

  const SpinnerIcon = ({ className }) => (
    <Loader2 className={`${className} animate-spin`} />
  );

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
      <div
        key={getSuggestionKey(suggestion, idx)}
        className="flex items-center px-4 py-2.5 text-sm font-inter text-gray-900 hover:bg-orange-100 hover:shadow-md hover:scale-[1.02] cursor-pointer transition-all duration-200 ease-in-out focus:bg-orange-100 focus:shadow-md focus:outline-none"
        onClick={() => handleSuggestionClick(suggestion)}
        role="option"
        tabIndex={0}
        aria-selected={false}
      >
        {Icon && <Icon className="w-4 h-4 mr-2 text-gray-500" />}
        <span className="block truncate" title={displayName}>
          {displayName}
        </span>
      </div>
    );
  };

  return (
    <div
      className="relative w-full"
      data-name="Search-Input-komponen"
      role="search"
    >
      <div className="flex items-center bg-[#F8FAFC] rounded-xl border border-[#DDE5EA] hover:border-[#24333C] focus-within:bg-white focus-within:border-[#24333C] transition-colors p-0.5 md:p-1">
        <input
          type="text"
          className="w-full min-w-0 bg-transparent text-xs text-[#24333C] px-2 py-1.5 outline-none placeholder-[#526470] md:text-sm md:px-3 md:py-2"
          placeholder="Cari produk UMKM, kopi, batik..."
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          ref={inputRef}
          aria-label="Cari makanan atau toko"
          aria-autocomplete="list"
          aria-controls="suggestions-list"
          aria-expanded={showSuggestions}
        />
        <button
          type="button"
          onClick={() => (query.trim() ? onSearch(query.trim()) : inputRef.current?.focus())}
          disabled={isLoading}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white md:gap-1.5 md:py-2 md:px-4 md:text-sm"
        >
          <SearchIcon className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />
          {isLoading ? '...' : 'Cari'}
        </button>
      </div>
      {showSuggestions && (
        <div
          id="suggestions-list"
          ref={suggestionsRef}
          className="absolute top-full left-0 mt-2 w-full bg-white border border-[#DDE5EA] rounded-2xl shadow-xl z-40 max-h-80 overflow-y-auto"
          role="listbox"
        >
          {isLoading ? (
            <div className="px-4 py-2.5 text-xs text-[#526470]">
              Memuat saran...
            </div>
          ) : (
            <div>
              {memoizedSuggestions.map((suggestion, idx) => renderSuggestion(suggestion, idx))}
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
  suggestions: PropTypes.array.isRequired,
  onClearSuggestions: PropTypes.func.isRequired,
  isLoading: PropTypes.bool.isRequired,
  query: PropTypes.string.isRequired,
  setQuery: PropTypes.func.isRequired,
};

export function SearchComponent() {
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isResultsVisible, setIsResultsVisible] = useState(true);
  const [pagination, setPagination] = useState({ limit: 20, offset: 0 });
  const [hasMore, setHasMore] = useState(true);
  const [currentQuery, setCurrentQuery] = useState('');
  const searchRef = useRef(null);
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

  useEffect(() => {
    if (location.pathname.startsWith('/hasil-search') && urlQuery) {
      setQuery(decodeURIComponent(urlQuery));
    }
  }, [urlQuery, location.pathname]);

  useEffect(() => {
    if (!location.pathname.startsWith('/hasil-search') && !location.pathname.startsWith('/seller')) {
      setQuery('');
      setSuggestions([]);
    }
  }, [location.pathname]);

  const onSearch = async (searchText, targetName = '', searchType = 'all') => {
    setIsLoading(true);
    const results = await handleSearch(searchText, targetName, searchType);
    navigate(`/hasil-search/all/${encodeURIComponent(searchText)}`, {
      state: { searchResults: results, suggestionType: searchType },
    });
    setIsLoading(false);
  };

  return (
    <div ref={searchRef} className="w-full relative" data-name="Search Component">
      <SearchInputKomponen
        onSearch={onSearch}
        onSuggest={handleSuggest}
        suggestions={suggestions}
        onClearSuggestions={handleClearSuggestions}
        isLoading={isLoading}
        query={query}
        setQuery={setQuery}
      />
    </div>
  );
}
