import axios from 'axios';

const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const getBuyerToken = () => (typeof localStorage !== 'undefined' ? (localStorage.getItem('buyer_token') || localStorage.getItem('token')) : null);
const getHeaders = () => ({
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
  ...(API_KEY && { 'X-API-Key': API_KEY }),
  ...(getBuyerToken() && {
    Authorization: `Bearer ${getBuyerToken()}`,
  }),
});

const axiosInstance = axios.create({
  baseURL: APP_URL,
  headers: getHeaders(),
  withCredentials: true,
});

axiosInstance.interceptors.request.use((config) => {
  config.headers = { ...config.headers, ...getHeaders() };
  return config;
});

export const getDeliveryFee = async (payload) => {
  try {
    const response = await axiosInstance.post('/order/cart/delivery-fee', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal menghitung biaya ongkir. Periksa koneksi atau data input.',
      status: error.response?.status || 500,
    };
  }
};

export const checkout = async (payload) => {
  try {
    const response = await axiosInstance.post('/order/cart/checkout', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memproses checkout. Periksa koneksi atau data input.',
      status: error.response?.status || 500,
    };
  }
};