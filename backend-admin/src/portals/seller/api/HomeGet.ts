import axios from 'axios';

const APP_URL = (process.env.NEXT_PUBLIC_API_URL || '') || 'http://localhost:3000';
const API_KEY = (process.env.NEXT_PUBLIC_API_KEY || '');

const defaultHeaders = {
  'Content-Type': 'application/json',
  ...(API_KEY && { 'X-API-Key': API_KEY }),
  'ngrok-skip-browser-warning': 'true',
};

const axiosInstance = axios.create({
  baseURL: `${APP_URL}/seller/V1/statsSeller`,
  headers: defaultHeaders,
  withCredentials: true,
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('seller_token') || localStorage.getItem('token');
    const sellerId = localStorage.getItem('seller_id') || localStorage.getItem('user_id');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (sellerId && !config.params?.seller_id) {
      config.params = { ...config.params, seller_id: sellerId };
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const getSellerStats = async (params: Record<string, any> = {}) => {
  try {
    const { range, start, end, days } = params;
    const response = await axiosInstance.get('/history-order-by-day', {
      params: { range, start, end, days },
    });
    if (!response.data.summary || !response.data.per_day) {
      throw new Error('Invalid response: summary or per_day data not found');
    }
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch seller statistics');
  }
};

export const getDailyOrders = async () => {
  try {
    const response = await axiosInstance.get('/order/daily');
    if (!response.data.orders) {
      throw new Error('Invalid response: orders data not found');
    }
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch daily orders');
  }
};

export const getPreviousPeriodStats = async (params: Record<string, any> = {}) => {
  try {
    const { range, start, end, days } = params;
    const response = await axiosInstance.get('/history-order-by-day', {
      params: { range, start, end, days },
    });
    if (!response.data.summary) {
      throw new Error('Invalid response: summary data not found');
    }
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || 'Failed to fetch previous period statistics');
  }
};