import { getProductById, getProductSuggestions, getProductRatings } from '../../api/ProductGet';
import { getDetailSeller, getSellerRatings } from '../../api/SellerGet';
import { AddToCart } from '../../api/CartGet';

// Category data
export const initialCategories = [
  {
    name: 'Buah-Buahan',
    icon: '/assets/ic-kategori/Ic-BuahBuahan.svg',
    category_id: '3c722a24-39f5-4e40-a72b-e110e96e3d80',
    color: 'bg-green-100',
  },
  {
    name: 'Sayuran',
    icon: '/assets/ic-kategori/Ic-Sayuran.svg',
    category_id: 'ede016ea-7f96-4ad4-9c7a-0432f66280e9',
    color: 'bg-emerald-100',
  },
  {
    name: 'Sembako',
    icon: '/assets/ic-kategori/Ic-Sembako.svg',
    category_id: 'e3a340d4-1adf-4633-ad5f-9da1325ed007',
    color: 'bg-amber-100',
  },
  {
    name: 'Makanan Ringan',
    icon: '/assets/ic-kategori/Ic-Snack.svg',
    category_id: '1453c189-4bcb-47ef-921c-5f4cf50bda6f',
    color: 'bg-rose-100',
  },
  {
    name: 'Makanan Berat',
    icon: '/assets/ic-kategori/Ic-MakananBerat.svg',
    category_id: '87aefa55-a9ba-4584-9be4-53742005e34d',
    color: 'bg-blue-100',
  },
];

// Utility to get category name from category_id
export const getCategoryName = (categoryId) => {
  const category = initialCategories.find((cat) => cat.category_id === categoryId);
  return category ? category.name : 'Unknown Category';
};

// Utility to sanitize category name for URL
export const sanitizeCategoryName = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Add timeout to a promise
export const withTimeout = (promise, ms = 5000) => {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Request timed out')), ms)),
  ]);
};

// Retry a function with exponential backoff
export const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (err.message.includes('429')) {
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (attempt === maxRetries - 1) throw err;
      } else {
        throw err;
      }
    }
  }
};

// Sanitize name for URL
export const sanitizeName = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Generate random code for checkout
export const generateRandomCode = () => {
  return Math.random().toString(36).substring(2, 11);
};

// Format product data
export const formatProduct = (data) => {
  if (!data || !data.product) throw new Error('Data produk tidak valid');
  const rawProduct = data.product;
  const rawSold = rawProduct.terjual;
  const formattedProduct = {
    id: rawProduct.id,
    name: rawProduct.product_name,
    description: rawProduct.product_description,
    price: rawProduct.product_price,
    originalPrice: rawProduct.originalPrice ?? rawProduct.original_price ?? rawProduct.product_price,
    finalPrice: rawProduct.finalPrice ?? rawProduct.final_price ?? rawProduct.product_final_price ?? rawProduct.product_price,
    stock: rawProduct.stock,
    category_id: rawProduct.category_id,
    discount: rawProduct.applied_discount || rawProduct.discountPercentage || rawProduct.discount_percentage || rawProduct.discount || 0,
    discount_source: rawProduct.discount_source || rawProduct.discountSource || [],
    discount_details: rawProduct.discount_details || rawProduct.discountDetails || {},
    sold: Number(rawSold) || 0,
    rating: rawProduct.rating || 0,
    images: (() => {
      let images = rawProduct.product_image_url;
      if (typeof images === 'string') {
        try {
          images = JSON.parse(images);
        } catch {
          images = [images];
        }
      }
      return Array.isArray(images)
        ? images.filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url))
        : [images].filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url));
    })(),
    keywords: rawProduct.keywords || [],
    variants: (rawProduct.variants || []).map((variant) => ({
      id: variant.id,
      name: variant.variant_name,
      price: variant.variant_price,
      original_price: variant.original_price ?? variant.originalPrice ?? variant.variant_price,
      final_price: variant.final_price ?? variant.finalPrice ?? variant.variant_final_price ?? variant.variant_price,
      applied_discount: variant.applied_discount || variant.discountPercentage || variant.variant_discount_percentage || variant.discount_percentage || 0,
      discountPercentage: variant.discountPercentage || variant.applied_discount || variant.variant_discount_percentage || variant.discount_percentage || 0,
      discount_source: variant.discount_source || variant.discountSource || [],
      discount_details: variant.discount_details || variant.discountDetails || {},
      stock: variant.variant_stock,
      image: variant.variant_image_url
        ? variant.variant_image_url.startsWith('/images')
          ? `/proxy${variant.variant_image_url}`
          : variant.variant_image_url
        : null,
    })),
    seller: {
      id: rawProduct.seller?.id || null,
      store_name: rawProduct.seller?.store_name || 'Unknown Store',
      store_image_url: rawProduct.seller?.store_image_url
        ? rawProduct.seller.store_image_url.startsWith('/images')
          ? `/proxy${rawProduct.seller.store_image_url}`
          : rawProduct.seller.store_image_url
        : 'https://via.placeholder.com/150?text=No+Image',
      store_address: rawProduct.seller?.store_address || 'Unknown Address',
      is_official: rawProduct.seller?.is_official || false,
      is_delivery_available: rawProduct.seller?.is_delivery_available || false,
      delivery_fee: Number(rawProduct.seller?.delivery_fee) || 0,
    },
  };
  return formattedProduct;
};

// Format suggestion data
export const formatSuggestions = (data) => {
  return (data.products || []).map((product) => ({
    id: product.id,
    productId: product.id,
    product_name: product.product_name || 'Unnamed Product',
    seller_name: product.seller_name || 'Unknown Seller',
    product_image_url: (() => {
      let images = product.product_image_url;
      if (typeof images === 'string') {
        try {
          images = JSON.parse(images);
        } catch {
          images = [images];
        }
      }
      return Array.isArray(images)
        ? images.filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url))
        : [images].filter(Boolean).map((url) => (url.startsWith('/images') ? `/proxy${url}` : url));
    })(),
    price: product.finalPrice || product.product_price || 0,
    stock: product.finalStock || product.stock || 0,
    discountPercentage: product.discountPercentage || 0,
    rating: parseFloat(product.rating) || 0,
    sold: Number(product.terjual) || 0,
    variants: product.variants || [],
  }));
};

// Fetch product and ratings
export const fetchProductAndRatings = async (id, setProduct, setRatings, setLoading, setLoadingRatings, setError, setErrorRatings, formatProduct) => {
  setLoading(true);
  setLoadingRatings(true);
  try {
    if (!id) throw new Error('ID produk tidak valid');
    const [productData, ratingsData] = await Promise.all([
      withTimeout(retryWithBackoff(() => getProductById(id))),
      withTimeout(retryWithBackoff(() => getProductRatings(id))),
    ]);
    const formattedProduct = formatProduct(productData);
    setProduct(formattedProduct);
    setRatings(ratingsData);
  } catch (err) {
    if (err.message.includes('404')) {
      setError(`Produk dengan ID "${id}" tidak ditemukan`);
    } else {
      setError(`Gagal memuat detail produk: ${err.message}`);
      setErrorRatings(`Gagal memuat ulasan produk: ${err.message}`);
    }
  } finally {
    setLoading(false);
    setLoadingRatings(false);
  }
};

// Fetch ratings for initial product
export const fetchRatings = async (id, setRatings, setLoadingRatings, setErrorRatings) => {
  setLoadingRatings(true);
  try {
    const ratingsData = await withTimeout(retryWithBackoff(() => getProductRatings(id)));
    setRatings(ratingsData);
  } catch (err) {
    setErrorRatings(err.message || 'Gagal memuat ulasan produk');
  } finally {
    setLoadingRatings(false);
  }
};

// Fetch product suggestions
export const fetchSuggestions = async (id, setSuggestions, setLoadingSuggestions, setErrorSuggestions) => {
  setLoadingSuggestions(true);
  try {
    if (!id) throw new Error('ID produk tidak valid');
    const data = await withTimeout(retryWithBackoff(() => getProductSuggestions(id, { limit: 5 })));
    const formattedSuggestions = formatSuggestions(data);
    setSuggestions(formattedSuggestions);
  } catch (err) {
    console.error('Error in fetchSuggestions:', err.message);
    setErrorSuggestions(err.message.includes('404') ? null : err.message || 'Gagal memuat saran produk');
    setSuggestions([]);
  } finally {
    setLoadingSuggestions(false);
  }
};

// Fetch seller information
export const fetchSeller = async (sellerId, setSellerInfo, setLoadingSeller, setErrorSeller) => {
  if (!sellerId) return;
  setLoadingSeller(true);
  try {
    const [sellerResponse, ratingsResponse] = await Promise.all([
      withTimeout(retryWithBackoff(() => getDetailSeller(sellerId))),
      withTimeout(retryWithBackoff(() => getSellerRatings(sellerId))),
    ]);
    const formattedSeller = {
      rating: parseFloat(ratingsResponse.average_rating) || 0,
      followers: Number(sellerResponse.total_followers) || 0,
    };
    setSellerInfo(formattedSeller);
    setErrorSeller(null);
  } catch (err) {
    console.error('Error in fetchSeller:', err.message);
    setErrorSeller(err.message || 'Gagal memuat data penjual');
    setSellerInfo({ rating: 0, followers: 0 });
  } finally {
    setLoadingSeller(false);
  }
};

// Add product to cart
export const addToCart = async (payload, refreshCartCount, setAddToCartSuccess, setShowVariantPopup) => {
  await withTimeout(retryWithBackoff(() => AddToCart(payload)));
  await refreshCartCount();
  setAddToCartSuccess(true);
  setShowVariantPopup(false);
};

// Format price for display
export const formatPrice = (price) => {
  return Number.isFinite(price) ? price.toLocaleString('id-ID') : 'N/A';
};

// Format date for display
export const formatDate = (dateString) => {
  if (!dateString) return 'Tanggal tidak tersedia';
  const date = new Date(dateString);
  return isNaN(date.getTime())
    ? 'Tanggal tidak valid'
    : date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
};
