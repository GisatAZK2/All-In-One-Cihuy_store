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

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('seller_token') || localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const getAllRatings = async () => {
  try {
    const response = await axiosInstance.get('/ratingseller/ratings');
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal mengambil rating', status: error.response?.status || 500 };
  }
};

export const replyToRating = async (id, replyText) => {
  try {
    const response = await axiosInstance.post(`/ratingseller/ratings/${id}/reply`, { replyText });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: 'Gagal membalas rating', status: error.response?.status || 500 };
  }
};