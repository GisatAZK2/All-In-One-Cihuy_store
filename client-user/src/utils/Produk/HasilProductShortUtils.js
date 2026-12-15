import {
  getAllProducts,
  getNearbyProducts,
  getCheapestProducts,
  getBestSellingProducts,
} from '../../api/ProductGet';

const normalizeDiscountSources = (sources) => {
  if (Array.isArray(sources)) return sources.map(String);
  return sources ? [String(sources)] : [];
};

const hasFlashSale = (product) =>
  product.flashSale ||
  normalizeDiscountSources(product.discountSource).includes('flash_sale') ||
  product.variants?.some(
    (variant) =>
      variant.flashSale || normalizeDiscountSources(variant.discount_source).includes('flash_sale')
  );

const hasStoreDiscount = (product) =>
  normalizeDiscountSources(product.discountSource).includes('store_discount') ||
  product.variants?.some((variant) =>
    normalizeDiscountSources(variant.discount_source).includes('store_discount')
  );

const promoPriority = (product) => (hasFlashSale(product) ? 0 : hasStoreDiscount(product) ? 1 : 2);

// Map products from API response to formatted structure
const mapProducts = (products) => {
  return products.map((product) => ({
    ...product,
    id: product.id,
    name: product.product_name,
    price: product.finalPrice || product.product_price,
    originalPrice: product.product_price,
    discountPercentage: Number(product.discountPercentage || 0),
    discountSource: normalizeDiscountSources(product.discountSource),
    flashSale: normalizeDiscountSources(product.discountSource).includes('flash_sale'),
    images: parseImageUrls(product.product_image_url),
    variants: (Array.isArray(product.variants) ? product.variants : []).map((variant) => ({
      ...variant,
      id: variant.id,
      variant_image_url: variant.variant_image_url || product.product_image_url,
      variant_name: variant.variant_name,
      final_price: variant.final_price || variant.variant_price,
      original_price: variant.original_price || variant.variant_price,
      discountPercentage: Number(variant.applied_discount || variant.discountPercentage || 0),
      discount_source: normalizeDiscountSources(variant.discount_source),
      flashSale: normalizeDiscountSources(variant.discount_source).includes('flash_sale'),
    })),
    distanceInKm: product.distanceInKm ?? null,
    seller_name: product.seller_name || product.sellerName || 'Unknown Seller',
    stock: product.finalStock || product.stock || 0,
    sold: Number(product.sold || product.terjual || product.total_terjual || product.total_sold || 0),
  }));
};

// Load user location from localStorage
const loadLocationFromStorage = () => {
  const storedLocation = localStorage.getItem('userLocation');
  if (storedLocation) {
    try {
      const { lat, lng, timestamp } = JSON.parse(storedLocation);
      if (Date.now() - timestamp < 300000) {
        return { lat, lng };
      }
    } catch (e) {
      console.error('Error parsing stored location:', e);
    }
  }
  return null;
};

// Save user location to localStorage
const saveLocationToStorage = (lat, lng) => {
  const locationData = {
    lat,
    lng,
    timestamp: Date.now(),
  };
  localStorage.setItem('userLocation', JSON.stringify(locationData));
};

// Request location permission and get coordinates
const requestLocationPermission = (setUserLocation, setLocationPermission, setLocationError, setLoading, saveLocationToStorage) => {
  if (navigator.geolocation) {
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserLocation(location);
        saveLocationToStorage(location.lat, location.lng);
        setLocationPermission('granted');
        setLocationError(null);
      },
      (err) => {
        console.error('Location permission request failed:', err);
        setLocationError('Gagal mendapatkan izin lokasi. Silakan coba lagi.');
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  } else {
    setLocationError('Browser tidak mendukung geolokasi. Silakan aktifkan lokasi atau gunakan perangkat yang mendukung.');
    setLoading(false);
  }
};

// Fetch products based on sorting option
const fetchProducts = async (option, userLocation, setProducts, setLoading, setError) => {
  setLoading(true);
  setError(null);
  try {
    let response;
    if (option === 'Terdekat') {
      if (!userLocation) {
        throw new Error('Lokasi tidak tersedia untuk produk terdekat');
      }
      response = await getNearbyProducts({
        lat: userLocation.lat,
        lng: userLocation.lng,
        limit: 20,
        offset: 0,
      });
    } else if (option === 'Terlaris') {
      response = await getBestSellingProducts({
        limit: 20,
        offset: 0,
      });
    } else if (option === 'Terhemat') {
      response = await getCheapestProducts({
        limit: 20,
        offset: 0,
      });
    } else if (option === 'Promo' || option === 'Semua') {
      response = await getAllProducts({ limit: 50, offset: 0 });
    }
    const mappedProducts = mapProducts(Array.isArray(response?.products) ? response.products : []);
    let filteredProducts = mappedProducts;
    if (option === 'Terlaris') {
      filteredProducts = mappedProducts.filter((product) => (product.sold || 0) > 0);
    }
    if (option === 'Promo') {
      filteredProducts = mappedProducts
        .filter((product) => hasFlashSale(product) || hasStoreDiscount(product))
        .sort((a, b) => {
          return promoPriority(a) - promoPriority(b) || (b.sold || 0) - (a.sold || 0);
        });
    }
    if (option === 'Terdekat') {
      filteredProducts = mappedProducts.sort((a, b) => {
        return (
          promoPriority(a) - promoPriority(b) ||
          (a.distanceInKm ?? Number.POSITIVE_INFINITY) - (b.distanceInKm ?? Number.POSITIVE_INFINITY) ||
          (b.sold || 0) - (a.sold || 0)
        );
      });
    }
    if (!filteredProducts || filteredProducts.length === 0) {
      setProducts([]);
      return;
    }
    setProducts(filteredProducts);
  } catch (err) {
    console.error(`Error fetching ${option} products:`, err);
    setError(err.message || `Gagal memuat produk ${option.toLowerCase()}`);
    setProducts([]);
  } finally {
    setLoading(false);
  }
};

// Utility to parse image URLs
export const parseImageUrls = (imageData) => {
  if (!imageData) return ['https://placehold.co/300x200?text=Product'];
  if (Array.isArray(imageData)) return imageData.filter(Boolean).map(String);
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : [String(imageData)];
    } catch {
      return [String(imageData)];
    }
  }
  return ['https://placehold.co/300x200?text=Product'];
};

export {
  mapProducts,
  loadLocationFromStorage,
  saveLocationToStorage,
  requestLocationPermission,
  fetchProducts,
};
