import axios from 'axios';

const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const getBuyerToken = () => (typeof localStorage !== 'undefined' ? (localStorage.getItem('buyer_token') || localStorage.getItem('token')) : null);
const getHeaders = () => ({
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
  ...(API_KEY && { 'x-api-key': API_KEY }),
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

export const checkPin = async (userId) => {
  try {
    const response = await axiosInstance.get(`/auth/user/${userId}/check-pin`, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'x-api-key': API_KEY }),
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memeriksa PIN.',
      status: error.response?.status || 500,
    };
  }
};

export const changePin = async (userId, { old_pin, new_pin }) => {
  try {
    const response = await axiosInstance.post(
      `/auth/user/change-pin/${userId}`,
      { old_pin, new_pin },
      {
        headers: {
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true',
          ...(API_KEY && { 'x-api-key': API_KEY }),
        },
      }
    );
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mengubah PIN.',
      status: error.response?.status || 500,
    };
  }
};

export const requestPin = async (userId) => {
  try {
    const response = await axiosInstance.post(`/auth/user/request-pin/${userId}`, {}, {
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'x-api-key': API_KEY }),
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal meminta PIN.',
      status: error.response?.status || 500,
    };
  }
};

export async function getTransactions(userId) {
  try {
    const response = await axiosInstance.get(`/paymentuser/transactions?user_id=${userId}`, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'x-api-key': API_KEY }),
      },
    });
    return response.data;
  } catch (error) {
    let errorMessage = `Gagal mengambil riwayat transaksi: ${error.response?.status || 500} ${error.response?.statusText || 'Unknown Error'}`;
    if (error.response?.status === 400) errorMessage = 'Tidak ada cookie user_info atau user_id salah.';
    if (error.response?.status === 401) errorMessage = 'Harap login terlebih dahulu.';
    if (error.response?.status === 500) errorMessage = 'Kesalahan server.';
    throw new Error(errorMessage);
  }
};

export async function getBalance(userId) {
  try {
    const response = await axiosInstance.get(`/paymentuser/balance?user_id=${userId}`, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'x-api-key': API_KEY }),
      },
    });
    return response.data;
  } catch (error) {
    let errorMessage = `Gagal mengambil saldo: ${error.response?.status || 500} ${error.response?.statusText || 'Unknown Error'}`;
    if (error.response?.status === 400) errorMessage = 'Tidak ada cookie user_info atau user_id salah.';
    if (error.response?.status === 401) errorMessage = 'Harap login terlebih dahulu.';
    if (error.response?.status === 500) errorMessage = 'Kesalahan server.';
    throw new Error(errorMessage);
  }
};