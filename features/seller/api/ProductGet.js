import axios from 'axios';

const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '');
const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');

const defaultHeaders = {
  'Content-Type': 'application/json',
  ...(API_KEY && { 'X-API-Key': API_KEY }),
  'ngrok-skip-browser-warning': 'true',
};

const axiosInstance = axios.create({
  baseURL: `${APP_URL}/seller/V1`,
  headers: defaultHeaders,
  withCredentials: true,
});

const axiosGeneralInstance = axios.create({
  baseURL: APP_URL,
  headers: defaultHeaders,
  withCredentials: true,
});

const addAuthInterceptor = (instance) => {
  instance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('seller_token') || localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );
};

addAuthInterceptor(axiosInstance);
addAuthInterceptor(axiosGeneralInstance);

export const getAllProducts = async (params = {}) => {
  try {
    const response = await axiosInstance.get('/products/allproduct', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal mengambil produk', status: error.response?.status || 500 };
  }
};

export const getProduct = async (productId) => {
  try {
    const response = await axiosInstance.get(`/products/${productId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal mengambil detail produk', status: error.response?.status || 500 };
  }
};

export const getProductsByCategory = async (categoryId) => {
  try {
    const response = await axiosInstance.get(`/products/by-category/${categoryId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal mengambil produk berdasarkan kategori', status: error.response?.status || 500 };
  }
};

export const createProduct = async (productData) => {
  try {
    const formData = new FormData();
    
    if (!productData.seller_id) throw new Error('seller_id is required');
    if (!productData.productName) throw new Error('productName is required');
    if (!productData.productDescription) throw new Error('productDescription is required');
    if (!productData.category_id) throw new Error('category_id is required');
    
    formData.append('seller_id', productData.seller_id);
    formData.append('productName', productData.productName);
    formData.append('productDescription', productData.productDescription);
    formData.append('category_id', productData.category_id);

    if (!productData.variants || productData.variants.length === 0) {
      if (!productData.stock) throw new Error('stock is required when no variants are provided');
      if (!productData.productPrice) throw new Error('productPrice is required when no variants are provided');
      formData.append('stock', productData.stock);
      formData.append('productPrice', productData.productPrice);
    }

    if (productData.variants && productData.variants.length > 0) {
      const formattedVariants = productData.variants.map((variant, index) => {
        if (!variant.name || !variant.price || !variant.stock) {
          throw new Error(`Invalid variant at index ${index}: name, price, and stock are required`);
        }
        return {
          name: variant.name,
          price: parseFloat(variant.price),
          stock: parseInt(variant.stock),
          image_url: null,
        };
      });
      formData.append('variants', JSON.stringify(formattedVariants));
    }

    if (!productData.productImages || productData.productImages.length === 0) {
      throw new Error('At least one product image is required');
    }
    if (productData.productImages.length > 10) {
      throw new Error('Maximum 10 product images allowed');
    }
    productData.productImages.forEach((image, index) => {
      formData.append('productImages', image);
    });

    if (productData.variantImages && productData.variantImages.length > 0) {
      if (productData.variantImages.length > 10) {
        throw new Error('Maximum 10 variant images allowed');
      }
      productData.variantImages.forEach((image, index) => {
        formData.append('variantImages', image);
      });
    }

    const response = await axiosInstance.post('/products/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    if (error.response) {
      throw {
        error: error.response.data?.error || 'Server error occurred',
        status: error.response.status,
        details: error.response.data,
      };
    }
    throw { error: error.message || 'Gagal membuat produk', status: 500 };
  }
};

export const updateProduct = async (productId, formDataToSubmit) => {
  try {
    const response = await axiosInstance.put(`/products/${productId}`, formDataToSubmit, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal memperbarui produk', status: error.response?.status || 500 };
  }
};

export const deleteProduct = async (id, type = 'product', mode = 'all') => {
  try {
    const response = await axiosInstance.delete(`/products/delete/${id}`, {
      params: { type, mode },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal menghapus produk', status: error.response?.status || 500 };
  }
};

export const getProductCategories = async () => {
  try {
    const response = await axiosGeneralInstance.get('/categories/all');
    return response.data;
  } catch (error) {
    return {
      categories: [
        { id: '1', name: 'Buah-Buahan', image_url: 'https://via.placeholder.com/24' },
        { id: '2', name: 'Sayuran', image_url: 'https://via.placeholder.com/24' },
        { id: '3', name: 'Makanan Ringan', image_url: 'https://via.placeholder.com/24' },
        { id: '4', name: 'Sembako', image_url: 'https://via.placeholder.com/24' },
        { id: '5', name: 'Makanan Berat', image_url: 'https://via.placeholder.com/24' },
      ],
    };
  }
};

export const searchProducts = async (query, filters = {}) => {
  try {
    const params = { q: query, ...filters };
    const response = await axiosInstance.get('/products/search', { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal mencari produk', status: error.response?.status || 500 };
  }
};

export default axiosInstance;