import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Helmet, HelmetProvider } from '@/components/legacy-head';
import {
  CircleHelp,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { getAllCategories } from '../../../api/ProductGet';
import { searchProducts, searchSellers } from '../../../api/SearchGet';
import Pagination from '../../../components/shared/Pagination';
import ProductDesign from '../../../Ui/ProductDesign';
import SkeletonProductCard from '../../../Ui/SkeletonProductCard';

const SellerDesign = lazy(() => import('../../../Ui/SellerDesainSearch'));
const PAGE_SIZE = 20;
const DEFAULT_FILTERS = {
  categoryId: '',
  stockOnly: false,
  discountOnly: false,
  deliveryOnly: false,
  ratingFourPlus: false,
  distanceMax: '',
};

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Paling sesuai' },
  { value: 'reviews', label: 'Ulasan terbanyak' },
  { value: 'newest', label: 'Terbaru' },
  { value: 'price-desc', label: 'Harga tertinggi' },
  { value: 'price-asc', label: 'Harga terendah' },
];

const parseImages = (value) => {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value !== 'string' || !value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [value];
  } catch {
    return [value];
  }
};

const normalizeProduct = (product) => ({
  ...product,
  images: parseImages(product.product_image_url || product.images || product.image),
  name: product.name || product.product_name,
  finalPrice: Number(product.finalPrice || product.final_price || product.product_price || product.price || 0),
  originalPrice: Number(product.originalPrice || product.original_price || product.product_price || product.price || 0),
  discountPercentage: Number(product.discountPercentage || product.applied_discount || 0),
  avg_rating: Number(product.avg_rating || product.average_rating || 0),
  rating: Number(product.rating || product.avg_rating || product.average_rating || 0),
  sold: Number(product.sold || product.terjual || 0),
  terjual: Number(product.terjual || product.sold || 0),
  total_reviews: Number(product.total_reviews || 0),
  stock: Number(product.stock || product.total_stock || 0),
  variants: Array.isArray(product.variants)
    ? product.variants.map((variant) => ({
        ...variant,
        final_price: Number(variant.final_price || variant.finalPrice || variant.variant_price || variant.price || 0),
        variant_price: Number(variant.variant_price || variant.price || 0),
        stock: Number(variant.stock || variant.variant_stock || 0),
      }))
    : [],
  seller_name: product.seller_name || product.seller?.store_name || product.seller?.name || 'UMKM Lokal',
});

const productStock = (product) => {
  if (Number(product.stock) > 0) return Number(product.stock);
  if (Array.isArray(product.variants)) {
    return product.variants.reduce((total, variant) => total + Number(variant.variant_stock || variant.stock || 0), 0);
  }
  return 0;
};

function FilterCheckbox({ checked, onChange, children }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#526470]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 accent-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
      />
      <span>{children}</span>
    </label>
  );
}

FilterCheckbox.propTypes = {
  checked: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired,
};

function FilterControls({ categories, filters, onChange, hasDistance }) {
  const setFilter = (name, value) => onChange({ ...filters, [name]: value });

  return (
    <div className="space-y-5">
      {categories.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-[#24333C]">Kategori</legend>
          <div className="max-h-44 space-y-0.5 overflow-y-auto pr-1">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#526470]">
              <input type="radio" name="search-category" checked={!filters.categoryId} onChange={() => setFilter('categoryId', '')} className="h-3.5 w-3.5 accent-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]" />
              <span>Semua kategori</span>
            </label>
            {categories.map((category) => (
              <label key={category.id} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#526470]">
                <input type="radio" name="search-category" checked={filters.categoryId === String(category.id)} onChange={() => setFilter('categoryId', String(category.id))} className="h-3.5 w-3.5 accent-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]" />
                <span className="truncate">{category.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="border-t border-[#E8EDF0] pt-4">
        <legend className="mb-2 text-sm font-bold text-[#24333C]">Ketersediaan & promo</legend>
        <FilterCheckbox checked={filters.stockOnly} onChange={(event) => setFilter('stockOnly', event.target.checked)}>Stok tersedia</FilterCheckbox>
        <FilterCheckbox checked={filters.discountOnly} onChange={(event) => setFilter('discountOnly', event.target.checked)}>Sedang promo</FilterCheckbox>
        <FilterCheckbox checked={filters.deliveryOnly} onChange={(event) => setFilter('deliveryOnly', event.target.checked)}>Bisa dikirim</FilterCheckbox>
        <FilterCheckbox checked={filters.ratingFourPlus} onChange={(event) => setFilter('ratingFourPlus', event.target.checked)}>Rating 4 ke atas</FilterCheckbox>
      </fieldset>

      {hasDistance && (
        <fieldset className="border-t border-[#E8EDF0] pt-4">
          <legend className="mb-2 text-sm font-bold text-[#24333C]">Jarak dari Anda</legend>
          {[
            { value: '', label: 'Semua jarak' },
            { value: '3', label: 'Hingga 3 km' },
            { value: '5', label: 'Hingga 5 km' },
          ].map((option) => (
            <label key={option.value || 'all'} className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-[#526470]">
              <input type="radio" name="search-distance" checked={filters.distanceMax === option.value} onChange={() => setFilter('distanceMax', option.value)} className="h-3.5 w-3.5 accent-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]" />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

FilterControls.propTypes = {
  categories: PropTypes.array.isRequired,
  filters: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  hasDistance: PropTypes.bool,
};

function FilterSheet({
  type,
  onClose,
  sort,
  setSort,
  filters,
  setFilters,
  categories,
  hasDistance,
  onReset,
  onApply,
}) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab') {
        const dialog = event.currentTarget.querySelector('[role="dialog"]');
        const focusable = dialog?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]');
        if (!focusable?.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[70] flex items-end bg-[#24333C]/60 md:hidden" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="search-sheet-title" className="max-h-[86dvh] w-full overscroll-contain overflow-hidden rounded-t-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#E8EDF0] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Tutup panel" className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 id="search-sheet-title" className="text-base font-bold text-[#24333C]">{type === 'sort' ? 'Urutkan' : 'Filter Produk'}</h2>
          </div>
          <button type="button" onClick={onReset} className="min-h-11 cursor-pointer px-2 text-sm font-bold text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">Reset</button>
        </header>

        <div className="max-h-[calc(86dvh-126px)] overscroll-contain overflow-y-auto px-4 py-3">
          {type === 'sort' ? (
            <fieldset>
              <legend className="sr-only">Pilih urutan hasil</legend>
              {SORT_OPTIONS.map((option) => (
                <label key={option.value} className="flex min-h-[52px] cursor-pointer items-center justify-between border-b border-[#EEF1F3] text-sm text-[#24333C]">
                  <span>{option.label}</span>
                  <input type="radio" name="search-sort-sheet" checked={sort === option.value} onChange={() => setSort(option.value)} className="h-5 w-5 accent-[#F47321] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]" />
                </label>
              ))}
            </fieldset>
          ) : (
            <FilterControls categories={categories} filters={filters} onChange={setFilters} hasDistance={hasDistance} />
          )}
        </div>

        <footer className="border-t border-[#E8EDF0] bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <button type="button" onClick={onApply} className="min-h-11 w-full cursor-pointer rounded-lg bg-[#24333C] px-4 text-sm font-bold text-white hover:bg-[#344955] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
            {type === 'sort' ? 'Terapkan urutan' : 'Tampilkan hasil'}
          </button>
        </footer>
      </section>
    </div>
  );
}

FilterSheet.propTypes = {
  type: PropTypes.oneOf(['sort', 'filter']).isRequired,
  onClose: PropTypes.func.isRequired,
  sort: PropTypes.string.isRequired,
  setSort: PropTypes.func.isRequired,
  filters: PropTypes.object.isRequired,
  setFilters: PropTypes.func.isRequired,
  categories: PropTypes.array.isRequired,
  hasDistance: PropTypes.bool,
  onReset: PropTypes.func.isRequired,
  onApply: PropTypes.func.isRequired,
};

function ProductSkeletonGrid() {
  return (
    <div className="home-product-grid -mx-3 grid grid-cols-2 auto-rows-fr gap-2 px-1 pt-3 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 md:pt-0 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <SkeletonProductCard key={index} />
      ))}
    </div>
  );
}

function HasilSearch() {
  const location = useLocation();
  const { productName, query } = useParams();
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 767px)').matches);
  const initialType = location.state?.suggestionType === 'seller' ? 'seller' : 'product';
  const [resultType, setResultType] = useState(initialType);
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const [reloadKey, setReloadKey] = useState(0);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [draftFilters, setDraftFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('relevance');
  const [draftSort, setDraftSort] = useState('relevance');
  const [sheetType, setSheetType] = useState('');
  const sheetTriggerRef = useRef(null);
  const loadMoreSentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const searchKeyRef = useRef('');
  const resultsHeadingRef = useRef(null);
  const routeStateType = location.state?.suggestionType;
  const previousRouteRef = useRef({
    pathname: location.pathname,
    productName,
    query,
    routeStateType,
  });

  const decodedQuery = useMemo(() => {
    try {
      return decodeURIComponent(query || '');
    } catch {
      return query || '';
    }
  }, [query]);
  const searchQuery = productName && productName !== 'all' ? productName : decodedQuery;
  searchKeyRef.current = `${resultType}:${searchQuery}`;

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const updateViewport = (event) => setIsMobile(event.matches);
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  useEffect(() => {
    if (!isMobile || !searchParams.has('page')) return;
    setSearchParams((current) => {
      current.delete('page');
      return current;
    }, { replace: true });
  }, [isMobile, searchParams, setSearchParams]);

  useEffect(() => {
    let active = true;
    getAllCategories()
      .then((response) => {
        if (!active) return;
        setCategories(Array.isArray(response?.categories) ? response.categories.filter((item) => item?.id && item?.name) : []);
      })
      .catch(() => {
        if (active) setCategories([]);
      })
      .finally(() => {
        if (active) setCategoriesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadResults = async () => {
      setLoading(true);
      setError('');
      try {
        const offset = (isMobile ? 0 : currentPage - 1) * PAGE_SIZE;
        if (resultType === 'seller') {
          const response = await searchSellers({ query: searchQuery, limit: PAGE_SIZE + 1, offset });
          if (!active) return;
          const rows = Array.isArray(response.sellers)
            ? response.sellers
                .filter((seller) => seller?.id && (seller?.store_name || seller?.business_name || seller?.name))
                .map((seller) => ({ ...seller, store_name: seller.store_name || seller.business_name || seller.name }))
            : [];
          setSellers(rows.slice(0, PAGE_SIZE));
          setProducts([]);
          setHasNextPage(rows.length > PAGE_SIZE);
        } else {
          const response = await searchProducts({ query: searchQuery, limit: PAGE_SIZE + 1, offset });
          if (!active) return;
          const rows = Array.isArray(response.products) ? response.products.filter((product) => product?.id && product?.product_name).map(normalizeProduct) : [];
          setProducts(rows.slice(0, PAGE_SIZE));
          setSellers([]);
          setHasNextPage(rows.length > PAGE_SIZE);
        }
      } catch (loadError) {
        if (!active) return;
        setProducts([]);
        setSellers([]);
        setHasNextPage(false);
        setError(loadError?.error || loadError?.message || 'Hasil pencarian belum dapat dimuat. Coba lagi.');
      } finally {
        if (active) setLoading(false);
      }
    };

    if (searchQuery.trim()) loadResults();
    else {
      setProducts([]);
      setSellers([]);
      setHasNextPage(false);
      setLoading(false);
    }
    return () => {
      active = false;
    };
  }, [searchQuery, resultType, currentPage, reloadKey, isMobile]);

  useEffect(() => {
    const nextRoute = { pathname: location.pathname, productName, query, routeStateType };
    const previousRoute = previousRouteRef.current;
    const routeChanged = Object.keys(nextRoute).some((key) => nextRoute[key] !== previousRoute[key]);
    if (!routeChanged) return;
    previousRouteRef.current = nextRoute;

    setResultType(routeStateType === 'seller' ? 'seller' : 'product');
    setSearchParams((current) => {
      if (current.has('page')) current.delete('page');
      return current;
    }, { replace: true });
    setFilters(DEFAULT_FILTERS);
    setDraftFilters(DEFAULT_FILTERS);
  }, [location.pathname, productName, query, routeStateType, setSearchParams]);

  const loadMoreResults = useCallback(async () => {
    if (!hasNextPage || loading || loadingMoreRef.current || !searchQuery.trim()) return;
    const requestKey = `${resultType}:${searchQuery}`;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const response = resultType === 'seller'
        ? await searchSellers({ query: searchQuery, limit: PAGE_SIZE + 1, offset: sellers.length })
        : await searchProducts({ query: searchQuery, limit: PAGE_SIZE + 1, offset: products.length });
      const rows = resultType === 'seller'
        ? (Array.isArray(response.sellers) ? response.sellers : [])
            .filter((seller) => seller?.id && (seller?.store_name || seller?.business_name || seller?.name))
            .map((seller) => ({ ...seller, store_name: seller.store_name || seller.business_name || seller.name }))
        : (Array.isArray(response.products) ? response.products : [])
            .filter((product) => product?.id && product?.product_name)
            .map(normalizeProduct);
      if (searchKeyRef.current !== requestKey) return;
      const nextRows = rows.slice(0, PAGE_SIZE);
      const setRows = resultType === 'seller' ? setSellers : setProducts;
      setRows((current) => {
        const knownIds = new Set(current.map((item) => String(item.id)));
        return [...current, ...nextRows.filter((item) => !knownIds.has(String(item.id)))];
      });
      setHasNextPage(rows.length > PAGE_SIZE);
    } catch {
      if (searchKeyRef.current === requestKey) setHasNextPage(false);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [resultType, hasNextPage, loading, searchQuery, products.length, sellers.length]);

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined' || !hasNextPage || loading) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMoreResults();
    }, { rootMargin: '500px 0px' });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMoreResults, resultType, hasNextPage, loading]);
  const hasDistance = (resultType === 'product' ? products : sellers).some((item) => Number.isFinite(Number(item.distanceInKm)) && item.distanceInKm !== null);
  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      if (filters.categoryId && String(product.category_id) !== filters.categoryId) return false;
      if (filters.stockOnly && productStock(product) <= 0) return false;
      if (filters.discountOnly && !(Number(product.discountPercentage) > 0)) return false;
      if (filters.deliveryOnly && !product.is_delivery_available) return false;
      if (filters.ratingFourPlus && Number(product.avg_rating || 0) < 4) return false;
      if (filters.distanceMax && (product.distanceInKm == null || Number(product.distanceInKm) > Number(filters.distanceMax))) return false;
      return true;
    });

    const sorted = [...filtered];
    if (sort === 'price-asc') sorted.sort((a, b) => Number(a.finalPrice) - Number(b.finalPrice));
    if (sort === 'price-desc') sorted.sort((a, b) => Number(b.finalPrice) - Number(a.finalPrice));
    if (sort === 'reviews') sorted.sort((a, b) => Number(b.total_reviews || 0) - Number(a.total_reviews || 0));
    if (sort === 'newest') sorted.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return sorted;
  }, [products, filters, sort]);

  const openSheet = (type, event) => {
    sheetTriggerRef.current = event.currentTarget;
    setDraftFilters(filters);
    setDraftSort(sort);
    setSheetType(type);
  };
  const closeSheet = useCallback(() => {
    setDraftFilters(filters);
    setDraftSort(sort);
    setSheetType('');
    requestAnimationFrame(() => sheetTriggerRef.current?.focus());
  }, [filters, sort]);
  const applySheet = useCallback(() => {
    setFilters(draftFilters);
    setSort(draftSort);
    setSheetType('');
    requestAnimationFrame(() => sheetTriggerRef.current?.focus());
  }, [draftFilters, draftSort]);
  const resetFilters = () => {
    setDraftFilters(DEFAULT_FILTERS);
    setDraftSort('relevance');
    if (!sheetType) {
      setFilters(DEFAULT_FILTERS);
      setSort('relevance');
    }
  };
  const changePage = (nextPage) => {
    if (nextPage < 1 || (nextPage > currentPage && !hasNextPage)) return;
    setSearchParams((current) => {
      if (nextPage === 1) current.delete('page');
      else current.set('page', String(nextPage));
      return current;
    });
    requestAnimationFrame(() => resultsHeadingRef.current?.focus());
  };
  const retrySearch = () => setReloadKey((value) => value + 1);
  const changeResultType = (nextType) => {
    if (nextType === resultType) return;
    setResultType(nextType);
    setSearchParams((current) => {
      current.delete('page');
      return current;
    }, { replace: true });
    setFilters(DEFAULT_FILTERS);
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <HelmetProvider>
      <Helmet>
        <title>Hasil Pencarian: {decodedQuery || 'Produk UMKM'} | CIHUY STORE</title>
        <meta name="description" content={`Temukan produk dan toko UMKM untuk ${decodedQuery || 'kebutuhan Anda'} di CIHUY STORE.`} />
      </Helmet>
      <main className="min-h-screen bg-[#FFFDF7] px-3 pt-4 pb-24 text-[#24333C] md:px-6 md:py-6 md:pb-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-3 flex items-center justify-between gap-3 md:mb-5">
            <h1 ref={resultsHeadingRef} tabIndex={-1} className="min-w-0 text-sm font-extrabold text-[#24333C] focus:outline-none sm:text-lg">
              {resultType === 'seller' ? 'Toko' : 'Hasil pencarian'}
              {decodedQuery && <span className="font-semibold">: {decodedQuery}</span>}
              {!loading && <span className="ml-1 font-semibold text-[#647681]">({resultType === 'seller' ? sellers.length : filteredProducts.length} ditampilkan)</span>}
            </h1>
            {resultType === 'product' && (
              <label className="hidden shrink-0 items-center gap-2 text-sm text-[#526470] md:flex">
                Urutkan:
                <select value={sort} onChange={(event) => setSort(event.target.value)} className="min-h-9 cursor-pointer rounded-lg border border-[#DDE5EA] bg-white px-2 font-semibold text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
                  {SORT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
            )}
          </div>

          <div className="mb-3 flex border-b border-[#DDE5EA] md:hidden" role="group" aria-label="Jenis hasil pencarian">
            {[
              { id: 'product', label: 'Produk' },
              { id: 'seller', label: 'Toko' },
            ].map((tab) => (
              <button key={tab.id} type="button" aria-pressed={resultType === tab.id} onClick={() => changeResultType(tab.id)} className={`min-h-11 flex-1 cursor-pointer border-b-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321] ${resultType === tab.id ? 'border-[#F47321] text-[#24333C]' : 'border-transparent text-[#647681]'}`}>
                {tab.label}
              </button>
            ))}
          </div>

          <div className="sticky top-[108px] z-30 -mx-3 mb-4 flex items-center gap-2 overflow-x-auto border-y border-[#E8EDF0] bg-[#FFFDF7] px-3 py-2 shadow-sm md:hidden">
            {resultType === 'product' && (
              <>
                <button type="button" aria-pressed={filters.discountOnly} onClick={() => setFilters((current) => ({ ...current, discountOnly: !current.discountOnly }))} className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${filters.discountOnly ? 'border-[#24333C] bg-[#FFEEB3]' : 'border-[#DDE5EA] bg-white'}`}>Promo</button>
                <button type="button" aria-pressed={filters.stockOnly} onClick={() => setFilters((current) => ({ ...current, stockOnly: !current.stockOnly }))} className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${filters.stockOnly ? 'border-[#24333C] bg-[#FFEEB3]' : 'border-[#DDE5EA] bg-white'}`}>Stok tersedia</button>
                <button type="button" aria-pressed={filters.ratingFourPlus} onClick={() => setFilters((current) => ({ ...current, ratingFourPlus: !current.ratingFourPlus }))} className={`min-h-11 shrink-0 cursor-pointer rounded-full border px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${filters.ratingFourPlus ? 'border-[#24333C] bg-[#FFEEB3]' : 'border-[#DDE5EA] bg-white'}`}>Rating 4+</button>
              </>
            )}
            {resultType === 'product' && (
              <>
                <button type="button" onClick={(event) => openSheet('sort', event)} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DDE5EA] bg-white px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Urutkan
                </button>
                <button type="button" onClick={(event) => openSheet('filter', event)} className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DDE5EA] bg-white px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
                  <Filter className="h-3.5 w-3.5" aria-hidden="true" /> Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </button>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-5">
            {resultType === 'product' && (
              <aside className="hidden self-start rounded-xl border border-[#DDE5EA] bg-white p-3 md:block">
                <div className="mb-4 flex items-center justify-between border-b border-[#E8EDF0] pb-3">
                  <h2 className="text-sm font-extrabold">Filter Produk</h2>
                  <button type="button" onClick={resetFilters} className="cursor-pointer text-sm font-bold text-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">Reset</button>
                </div>
                {categoriesLoading ? (
                  <div className="space-y-2" aria-label="Memuat kategori">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-4 animate-pulse rounded bg-[#F8FAFC] motion-reduce:animate-none" />)}</div>
                ) : categories.length > 0 ? (
                  <FilterControls categories={categories} filters={filters} onChange={setFilters} hasDistance={hasDistance} />
                ) : (
                  <div className="flex items-start gap-2 text-sm text-[#647681]"><CircleHelp className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />Filter kategori belum tersedia.</div>
                )}
              </aside>
            )}

            <section aria-label="Hasil pencarian" aria-busy={loading || loadingMore} className="min-w-0">
              {loading ? (
                resultType === 'product' ? <ProductSkeletonGrid /> : <div className="grid gap-4">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-36 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />)}</div>
              ) : !searchQuery.trim() ? (
                <div className="rounded-xl border border-[#DDE5EA] bg-white px-5 py-12 text-center">
                  <Search className="mx-auto h-7 w-7 text-[#8EA8C3]" aria-hidden="true" />
                  <h2 className="mt-3 font-bold">Cari produk dan toko lokal</h2>
                  <p className="mt-1 text-sm text-[#647681]">Masukkan nama produk, kategori, atau toko pada kolom pencarian.</p>
                </div>
              ) : error ? (
                <div role="alert" className="rounded-xl border border-[#F47321] bg-white px-5 py-10 text-center">
                  <h2 className="font-bold text-[#24333C]">Hasil belum bisa dimuat</h2>
                  <p className="mt-1 text-sm text-[#647681]">{error}</p>
                  <button type="button" onClick={retrySearch} className="mt-4 min-h-11 cursor-pointer rounded-lg bg-[#24333C] px-4 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">Coba lagi</button>
                </div>
              ) : resultType === 'seller' ? (
                sellers.length > 0 ? (
                  <div className="space-y-3">
                    {sellers.map((seller) => <Suspense key={seller.id} fallback={<div className="h-36 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />}><SellerDesign seller={seller} /></Suspense>)}
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#DDE5EA] bg-white px-5 py-12 text-center">
                    <Search className="mx-auto h-7 w-7 text-[#8EA8C3]" aria-hidden="true" />
                    <h2 className="mt-3 font-bold">Toko belum ditemukan</h2>
                    <p className="mt-1 text-sm text-[#647681]">Coba kata pencarian lain untuk menemukan penjual lokal.</p>
                  </div>
                )
              ) : filteredProducts.length > 0 ? (
                <div className="home-product-grid -mx-3 grid grid-cols-2 auto-rows-fr gap-2 px-1 pt-3 md:mx-0 md:grid-cols-3 md:gap-4 md:px-0 md:pt-0 xl:grid-cols-4">
                  {filteredProducts.map((product) => <ProductDesign key={product.id} product={product} />)}
                </div>
              ) : products.length > 0 ? (
                <div className="rounded-xl border border-[#DDE5EA] bg-white px-5 py-12 text-center">
                  <Filter className="mx-auto h-7 w-7 text-[#8EA8C3]" aria-hidden="true" />
                  <h2 className="mt-3 font-bold">Tidak ada produk yang cocok dengan filter ini</h2>
                  <p className="mt-1 text-sm text-[#647681]">Hapus atau ubah filter untuk melihat produk lainnya.</p>
                  <button type="button" onClick={resetFilters} className="mt-4 min-h-11 cursor-pointer rounded-lg border border-[#DDE5EA] px-4 text-sm font-bold hover:border-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">Hapus filter</button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#DDE5EA] bg-white px-5 py-12 text-center">
                  <Search className="mx-auto h-7 w-7 text-[#8EA8C3]" aria-hidden="true" />
                  <h2 className="mt-3 font-bold">Produk belum ditemukan</h2>
                  <p className="mt-1 text-sm text-[#647681]">Periksa ejaan atau coba kata pencarian yang lebih umum.</p>
                </div>
              )}

              {!loading && !error && (
                <div className="mt-4 md:hidden">
                  {hasNextPage && <div ref={loadMoreSentinelRef} aria-hidden="true" className="h-2" />}
                  {loadingMore && <p role="status" className="py-3 text-center text-sm text-[#647681]">Memuat {resultType === 'seller' ? 'toko' : 'produk'} lainnya...</p>}
                </div>
              )}
              {!loading && !error && resultType === 'product' && filteredProducts.length > 0 && !hasNextPage && (
                <p role="status" className="py-4 text-center text-xs font-medium text-[#526470]">
                  Tidak ada lagi produk yang ingin ditampilkan.
                </p>
              )}
              {!loading && !error && (currentPage > 1 || hasNextPage) && (
                <div className="hidden md:block">
                  <Pagination currentPage={currentPage} hasNextPage={hasNextPage} onPageChange={changePage} className="mt-4" />
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {sheetType && (
        <FilterSheet
          type={sheetType}
          onClose={closeSheet}
          onApply={applySheet}
          sort={draftSort}
          setSort={setDraftSort}
          filters={draftFilters}
          setFilters={setDraftFilters}
          categories={categories}
          hasDistance={hasDistance}
          onReset={resetFilters}
        />
      )}
    </HelmetProvider>
  );
}

HasilSearch.propTypes = {};

export { HasilSearch };
