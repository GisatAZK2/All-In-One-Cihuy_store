import axios from 'axios';

const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const getBuyerToken = () => (typeof localStorage !== 'undefined' ? (localStorage.getItem('buyer_token') || localStorage.getItem('token')) : null);
const getHeaders = () => ({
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

export const register = async (formData) => {
  try {
    const response = await axiosInstance.post('/auth/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'X-API-Key': API_KEY }),
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Pendaftaran gagal. Periksa koneksi internet atau format data.',
      status: error.response?.status || 500,
    };
  }
};

export const loginGoogle = async (payload) => {
  try {
    const response = await axiosInstance.post('/auth/login/google', payload, {
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        'X-API-Key': API_KEY,
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal masuk dengan Google. Periksa koneksi atau token.',
      status: error.response?.status || 500,
    };
  }
};

export const resetPassword = async (email, newPassword, token) => {
  try {
    const response = await axiosInstance.post('/auth/reset-password', { email, newPassword, token });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mereset kata sandi. Pastikan backend aktif.',
      status: error.response?.status || 500,
    };
  }
};

export const forgotPassword = async (email) => {
  try {
    const response = await axiosInstance.post('/auth/forgot-password', { email });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mengirim tautan reset kata sandi.',
      status: error.response?.status || 500,
    };
  }
};

export const verifyOtp = async (email, otp, mode = null) => {
  try {
    const payload = { email, otp, ...(mode && { mode }) };
    const response = await axiosInstance.post('/auth/verify-otp', payload, {
      headers: {
        'ngrok-skip-browser-warning': 'true',
        'X-API-Key': API_KEY,
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Verifikasi gagal. Periksa koneksi internet.',
      status: error.response?.status || 500,
    };
  }
};

export const login = async (payload) => {
  try {
    const response = await axiosInstance.post('/auth/login', payload);
    return response.data;
  } catch (error) {
    const data = error.response?.data;
    if (data && typeof data === 'object') {
      throw {
        ...data,
        status: data.status || error.response?.status || 500,
        error: data.error || data.message || 'Masuk gagal.',
      };
    }
    throw {
      error: 'Masuk gagal. Periksa email, kata sandi, atau konfigurasi server.',
      status: error.response?.status || 500,
    };
  }
};

export const getUser = async (userId) => {
  try {
    const response = await axiosInstance.get(`/auth/user/${userId}`);
    return response.data;
  } catch (error) {
    const status = error.response?.status || 500;
    const responseData = error.response?.data;
    throw responseData && typeof responseData === 'object'
      ? { ...responseData, status: responseData.status || status }
      : {
          error: typeof responseData === 'string' ? responseData : 'Gagal mengambil data pengguna.',
          status,
        };
  }
};

export const updateUser = async (userId, formData) => {
  try {
    if (!userId) {
      throw new Error('ID pengguna tidak valid');
    }
    if (!(formData instanceof FormData)) {
      throw new Error('Data harus berupa FormData untuk mendukung unggah file');
    }

    console.log('[API] Sending FormData to server for user:', userId);
    for (let [key, value] of formData.entries()) {
      console.log(`[API] ${key}:`, value instanceof File ? `File: ${value.name} (${value.type}, ${value.size} bytes)` : value);
    }

    const response = await axiosInstance.put(`/auth/user/${userId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'X-API-Key': API_KEY }),
        ...(getBuyerToken() && {
          Authorization: `Bearer ${getBuyerToken()}`,
        }),
      },
    });

    const data = response.data;
    if (!data || !data.user) {
      throw new Error('Respons data pengguna tidak valid');
    }

    return data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memperbarui data pengguna.',
      status: error.response?.status || 500,
      detail: error.message,
    };
  }
};

export const deleteUser = async (userId) => {
  try {
    const response = await axiosInstance.delete(`/auth/user/${userId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal menghapus akun pengguna.',
      status: error.response?.status || 500,
    };
  }
};

export const checkPin = async (userId) => {
  try {
    const response = await axiosInstance.get(`/auth/user/${userId}/check-pin`);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memeriksa PIN.',
      status: error.response?.status || 500,
    };
  }
};

export const changePin = async (userId, pinData) => {
  try {
    if (!userId) {
      throw new Error('ID pengguna tidak valid');
    }
    if (!pinData.new_pin) {
      throw new Error('PIN baru diperlukan');
    }

    const response = await axiosInstance.post(`/auth/user/change-pin/${userId}`, pinData, {
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(API_KEY && { 'X-API-Key': API_KEY }),
      },
    });

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mengubah PIN.',
      status: error.response?.status || 500,
      detail: error.message,
    };
  }
};
