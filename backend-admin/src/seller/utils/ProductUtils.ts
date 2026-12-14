import { 
  getProductCategories as apiGetProductCategories, 
  createProduct as apiCreateProduct, 
  getProduct as apiGetProduct, 
  updateProduct as apiUpdateProduct, 
  getAllProducts as apiGetAllProducts, 
  deleteProduct as apiDeleteProduct, 
} from '../api/ProductGet';
import { translations } from '../translations/ProductTranslate';

export const FALLBACK_CATEGORY_IMAGE = 'https://placehold.co/24x24?text=No+Image';
export const FALLBACK_PRODUCT_IMAGE = 'https://placehold.co/150x150?text=No+Image';
export const FALLBACK_IMAGE = 'https://placehold.co/400x400?text=No+Image';

export const CATEGORY_TAGS = {
  '3c722a24-39f5-4e40-a72b-e110e96e3d80': ['buah', 'segar', 'organik', 'lokal'],
  'ede016ea-7f96-4ad4-9c7a-0432f66280e9': ['sayuran', 'segar', 'hijau', 'organik'],
  '1453c189-4bcb-47ef-921c-5f4cf50bda6f': ['snack', 'ringan', 'gurih', 'manis'],
  'e3a340d4-1adf-4633-ad5f-9da1325ed007': ['sembako', 'kebutuhan pokok', 'beras', 'minyak'],
  '87aefa55-a9ba-4584-9be4-53742005e34d': ['makanan berat', 'siap saji', 'tradisional', 'modern'],
};

export const parseImageUrls = (imageData, productId = 'unknown') => {
  if (!imageData) {
    return FALLBACK_IMAGE;
  }
  if (Array.isArray(imageData)) {
    const validUrl = imageData.find(url => url && url.startsWith('http')) || FALLBACK_IMAGE;
    return validUrl;
  }
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      if (Array.isArray(parsed)) {
        const validUrl = parsed.find(url => url && url.startsWith('http')) || FALLBACK_IMAGE;
        return validUrl;
      }
      return parsed && parsed.startsWith('http') ? parsed : FALLBACK_IMAGE;
    } catch {
      if (imageData && imageData.startsWith('http')) {
        return imageData;
      }
      return FALLBACK_IMAGE;
    }
  }
  return FALLBACK_IMAGE;
};

export const fetchSettings = () => {
  return {
    theme: localStorage.getItem('theme') || 'light',
    language: localStorage.getItem('language') || 'id',
  };
};

export const getButtonStyles = (theme, color, disabled) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition duration-200';
  const colorStyles = {
    yellow: theme === 'dark' ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500' : 'bg-yellow-500 text-white hover:bg-yellow-600',
    red: theme === 'dark' ? 'bg-red-400 text-gray-900 hover:bg-red-500' : 'bg-red-500 text-white hover:bg-red-600',
    gray: theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100 border',
  };
  return `${baseStyles} ${colorStyles[color]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

export const updateSettings = (settings) => {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(settings.theme);
};

export const getProductImages = (product) => {
  const images = [];
  const productId = product?.id || 'unknown';

  if (product?.product_image_url) {
    const productImage = parseImageUrls(product.product_image_url, productId);
    if (productImage !== FALLBACK_IMAGE) {
      images.push(productImage);
    }
  }

  if (product?.variants?.length > 0) {
    product.variants.forEach((variant, index) => {
      if (variant?.variant_image_url) {
        const variantImage = parseImageUrls(variant.variant_image_url, `${productId}-variant-${index}`);
        if (variantImage !== FALLBACK_IMAGE) {
          images.push(variantImage);
        }
      }
    });
  }

  if (images.length === 0) {
    return [FALLBACK_IMAGE];
  }

  return images;
};

export const getProductCategories = async (currentLanguage) => {
  try {
    const response = await apiGetProductCategories();
    return response.categories || [];
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorLoadCategories
    );
  }
};

export const createProduct = async (data, currentLanguage) => {
  try {
    const response = await apiCreateProduct(data);
    return response;
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorCreateProduct
    );
  }
};

export const getProduct = async (id, currentLanguage) => {
  try {
    const response = await apiGetProduct(id);
    return response;
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 404
        ? translations[currentLanguage].errorProductNotFound
        : translations[currentLanguage].errorLoadProduct
    );
  }
};

export const updateProduct = async (id, data, currentLanguage) => {
  try {
    const response = await apiUpdateProduct(id, data);
    return response;
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorUpdateProduct
    );
  }
};

export const getAllProducts = async (currentLanguage) => {
  try {
    const response = await apiGetAllProducts();
    return response;
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorLoadProducts
    );
  }
};

export const deleteProduct = async (productId, currentLanguage) => {
  try {
    const response = await apiDeleteProduct(productId);
    return response;
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorDeleteProduct
    );
  }
};

export const searchProducts = async (searchTerm, filters, currentLanguage) => {
  try {
    const { products } = await getAllProducts(currentLanguage);
    let filteredProducts = products || [];

    if (searchTerm) {
      filteredProducts = filteredProducts.filter((product) =>
        product.product_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filters.category_id) {
      filteredProducts = filteredProducts.filter(
        (product) => product.category_id === filters.category_id
      );
    }

    if (filters.status) {
      filteredProducts = filteredProducts.filter((product) => {
        if (filters.status === 'out_of_stock') {
          return (product.finalStock || product.stock || 0) <= 0;
        }
        return product.status === filters.status;
      });
    }

    filteredProducts = filteredProducts.sort((a, b) => {
      const aPrice = a.finalPrice || parseFloat(a.product_price) || 0;
      const bPrice = b.finalPrice || parseFloat(b.product_price) || 0;
      switch (filters.sort) {
        case 'newest':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'oldest':
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        case 'price_high':
          return bPrice - aPrice;
        case 'price_low':
          return aPrice - bPrice;
        case 'best_selling':
          return (b.sold || 0) - (a.sold || 0);
        default:
          return 0;
      }
    });

    return { products: filteredProducts };
  } catch (err) {
    const status = err.status || 500;
    throw new Error(
      status === 401
        ? translations[currentLanguage].errorMustLogin
        : translations[currentLanguage].errorSearchProducts
    );
  }
};

export const formatPrice = (price, currentLanguage) => {
  return new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: currentLanguage === 'id' ? 'IDR' : 'USD',
    minimumFractionDigits: 0,
  }).format(price);
};

export const formatDate = (dateString, currentLanguage) => {
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return new Date(dateString).toLocaleDateString(currentLanguage === 'id' ? 'id-ID' : 'en-US', options);
};