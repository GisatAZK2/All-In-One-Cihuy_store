import axios from 'axios';

const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const axiosInstance = axios.create({
  baseURL: APP_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
    ...(API_KEY && { 'X-API-Key': API_KEY }),
  },
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('isLoggedIn');
      throw new Error('Sesi Anda telah berakhir. Silakan login kembali.');
    }
    return Promise.reject(error);
  }
);

export async function getDetailSeller(id) {
  try {
    if (!id) {
      throw new Error('ID seller tidak valid');
    }
    const response = await axiosInstance.get(`/seller/${id}`);
    const data = response.data;
    if (!data || !data.seller) {
      throw new Error('Data seller tidak valid');
    }
    return data;
  } catch (error) {
    throw error.response?.data || {
      error: error.message || 'Gagal memuat data seller',
      status: error.response?.status || 500,
    };
  }
}

export async function getSellerList() {
  try {
    const response = await axiosInstance.get('/seller/allseller');
    const data = response.data;
    if (!data || !Array.isArray(data.data)) {
      throw new Error('Data seller tidak valid');
    }
    return data.data;
  } catch (error) {
    throw error.response?.data || {
      error: error.message || 'Gagal memuat daftar seller',
      status: error.response?.status || 500,
    };
  }
}

export async function getSellerRatings(sellerId) {
  try {
    if (!sellerId) {
      throw new Error('ID seller tidak valid');
    }
    const response = await axiosInstance.get(`/seller/${sellerId}/ratings`);
    const data = response.data;

    if (!data || typeof data !== 'object') {
      throw new Error('Respons API tidak valid: data kosong atau bukan objek');
    }

    const averageRating = typeof data.average_rating === 'number'
      ? data.average_rating
      : typeof data.average_rating === 'string' && !isNaN(parseFloat(data.average_rating))
      ? parseFloat(data.average_rating)
      : 0;

    const normalizedRatings = Array.isArray(data.ratings)
      ? data.ratings.map((review) => ({
          id: review.id || null,
          rating: typeof review.rating === 'number'
            ? review.rating
            : typeof review.rating === 'string' && !isNaN(parseFloat(review.rating))
            ? parseFloat(review.rating)
            : 0,
          review_text: review.review_text || null,
          created_at: review.created_at ? new Date(review.created_at).toISOString() : null,
          review_images: Array.isArray(review.review_images) ? review.review_images : [],
          users: {
            username: review.users?.username || 'Pengguna Anonim',
            avatar: review.users?.avatar || null,
          },
          products: {
            product_name: review.products?.product_name || 'Produk tidak diketahui',
          },
        }))
      : [];

    const validatedData = {
      average_rating: averageRating,
      total_reviews: Number(data.total_reviews) || normalizedRatings.length || 0,
      ratings: normalizedRatings,
    };
    return validatedData;
  } catch (error) {
    throw error.response?.data || {
      error: error.message || 'Gagal memuat rating seller',
      status: error.response?.status || 500,
    };
  }
}

export async function followSeller(id) {
  try {
    if (!id) {
      throw new Error('ID seller tidak valid');
    }
    if (!(localStorage.getItem('buyer_token') || localStorage.getItem('token'))) {
      throw new Error('Token tidak ditemukan. Silakan login kembali.');
    }
    const response = await axiosInstance.post(`/seller/sellers/${id}/follow`);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: error.message || 'Gagal mengikuti seller',
      status: error.response?.status || 500,
    };
  }
}

export async function unfollowSeller(id) {
  try {
    if (!id) {
      throw new Error('ID seller tidak valid');
    }
    if (!(localStorage.getItem('buyer_token') || localStorage.getItem('token'))) {
      throw new Error('Token tidak ditemukan. Silakan login kembali.');
    }
    const response = await axiosInstance.delete(`/seller/sellers/${id}/unfollow`);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: error.message || 'Gagal berhenti mengikuti seller',
      status: error.response?.status || 500,
    };
  }
}