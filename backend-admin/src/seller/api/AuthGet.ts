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

export const setSellerInfoCookie = (data) => {
  try {
    const resolvedId = data.seller_id || data.id || localStorage.getItem('seller_id') || localStorage.getItem('user_id');
    const sellerInfo = {
      id: resolvedId,
      seller_id: resolvedId,
      email: data.email || data.user_info?.email || localStorage.getItem('email'),
      store_name: data.store_name || data.user_info?.store_name || 'Toko Seller',
    };
    const encoded = encodeURIComponent(JSON.stringify(sellerInfo));
    document.cookie = `seller_info=${encoded}; path=/; max-age=604800; SameSite=Lax`;
  } catch (error) {}
};

export const getSellerSession = async () => {
  try {
    const response = await axiosInstance.get('/auth/session');
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memeriksa sesi seller.',
      status: error.response?.status || 500,
    };
  }
};

export const getChats = async () => {
  try {
    const cookies: Record<string, any> = document.cookie.split(';').reduce((acc: Record<string, any>, cookie) => {
      const [key, value] = cookie.trim().split('=');
      acc[key] = value;
      return acc;
    }, {});

    if (!cookies.seller_info) {
      throw new Error('Cookie seller_info tidak ditemukan. Silakan login kembali.');
    }

    let sellerInfo;
    try {
      sellerInfo = JSON.parse(decodeURIComponent(cookies.seller_info));
      if (!sellerInfo.id || !sellerInfo.email || !sellerInfo.store_name) {
        throw new Error('Format cookie seller_info tidak valid. Harus berisi id, email, dan store_name.');
      }
    } catch (error) {
      throw new Error('Cookie seller_info tidak valid: bukan JSON yang benar.');
    }

    const response = await axiosInstance.get('/chats/chats/list');
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memuat daftar chat. Silakan login kembali atau periksa koneksi.',
      status: error.response?.status || 500,
    };
  }
};

export const registerSeller = async (formData, captchaToken?: string | null) => {
  try {
    const data = new FormData();
    Object.keys(formData).forEach((key) => {
      if (key !== 'storeImage') {
        data.append(key, formData[key]);
      }
    });
    if (captchaToken) data.append('captchaToken', captchaToken);
    if (formData.storeImage) {
      data.append('storeImage', formData.storeImage);
    }

    const response = await axiosInstance.post('/forum-pendaftaran/seller', data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Pendaftaran seller gagal. Pastikan semua field terisi.',
      status: error.response?.status || 500,
    };
  }
};

export const resendSellerOtp = async (email: string, captchaToken?: string) => {
  try {
    const response = await axiosInstance.post('/forum-pendaftaran/resend-otp', { email, captchaToken });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Kode OTP belum dapat dikirim. Silakan coba lagi.',
      status: error.response?.status || 500,
    };
  }
};

export const loginGoogle = async (idToken, captchaToken) => {
  try {
    const response = await axiosInstance.post(
      '/auth/login/google',
      { id_token: idToken, captchaToken }
    );
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user_id', response.data.id || response.data.user_info?.id);
      localStorage.setItem('email', response.data.email || response.data.user_info?.email);
      if (response.data.seller_id) {
        localStorage.setItem('seller_id', response.data.seller_id);
        setSellerInfoCookie(response.data);
      }
    }
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal masuk dengan Google. Periksa koneksi atau token.',
      status: error.response?.status || 500,
    };
  }
};

export const resetPassword = async (email, newPassword, captchaToken) => {
  try {
    const response = await axiosInstance.post('/auth/reset-password', {
      email,
      newPassword,
      captchaToken,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mereset kata sandi. Pastikan backend aktif.',
      status: error.response?.status || 500,
    };
  }
};

export const forgotPassword = async (email: any, captchaToken?: any, resetLink?: any) => {
  try {
    const payload: Record<string, any> = { email, captchaToken };
    if (resetLink) {
      payload.resetLink = resetLink;
    }
    const response = await axiosInstance.post('/auth/forgot-password', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mengirim tautan reset kata sandi.',
      status: error.response?.status || 500,
    };
  }
};

export const verifyOtp = async (emailOrPayload: any, otp?: any, mode: any = null) => {
  try {
    const isObj = typeof emailOrPayload === 'object' && emailOrPayload !== null;
    const payload: Record<string, any> = isObj
      ? { email: emailOrPayload.email, otp: emailOrPayload.otp, ...(emailOrPayload.mode && { mode: emailOrPayload.mode }), ...(emailOrPayload.captchaToken && { captchaToken: emailOrPayload.captchaToken }) }
      : { email: emailOrPayload, otp, ...(mode && { mode }) };
    const response = await axiosInstance.post('/auth/verify-otp', payload);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('seller_token', response.data.token);
      if (response.data.id) localStorage.setItem('user_id', response.data.id);
      if (response.data.email) localStorage.setItem('email', response.data.email);
      if (response.data.seller_id) {
        localStorage.setItem('seller_id', response.data.seller_id);
        setSellerInfoCookie(response.data);
      }
    }
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Verifikasi gagal. Periksa koneksi internet.',
      status: error.response?.status || 500,
    };
  }
};

export const login = async (payload, captchaToken) => {
  try {
    const response = await axiosInstance.post('/auth/login', { ...payload, captchaToken });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('seller_token', response.data.token);
      if (response.data.id) localStorage.setItem('user_id', response.data.id);
      if (response.data.email) localStorage.setItem('email', response.data.email);
      if (response.data.seller_id) {
        localStorage.setItem('seller_id', response.data.seller_id);
        setSellerInfoCookie(response.data);
      }
    }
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

export const getSellerProfile = async (sellerId) => {
  try {
    const response = await axiosInstance.get(`/auth/profile/${sellerId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal mengambil data profil seller.',
      status: error.response?.status || 500,
    };
  }
};

export const updateSellerProfile = async (sellerId, formData) => {
  try {
    const response = await axiosInstance.put(`/auth/seller/update/${sellerId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memperbarui profil seller. Pastikan data valid atau periksa koneksi.',
      status: error.response?.status || 500,
    };
  }
};

export const deleteSeller = async (sellerId, mode = 'account-only') => {
  try {
    const response = await axiosInstance.delete(`/seller/${sellerId}`, {
      params: { mode },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal menghapus akun seller.',
      status: error.response?.status || 500,
    };
  }
};

export const logout = async () => {
  try {
    await axiosInstance.post('/auth/logout').catch(() => {});
    localStorage.removeItem('seller_token');
    localStorage.removeItem('seller_id');
    localStorage.removeItem('user_id');
    if (!localStorage.getItem('buyer_token')) {
      localStorage.removeItem('token');
    }
    document.cookie = 'seller_info=; path=/; max-age=0; SameSite=Lax';
    return { success: true, message: 'Logout berhasil' };
  } catch (error) {
    throw {
      error: 'Gagal logout. Periksa koneksi atau coba lagi.',
      status: 500,
    };
  }
};

export async function getSellerList() {
  try {
    if (!API_KEY) {
      throw new Error('API key tidak ditemukan');
    }
    const response = await axiosInstance.get('/allseller');
    return response.data.data;
  } catch (error) {
    throw error.response?.data || {
      error: 'Gagal memuat daftar seller.',
      status: error.response?.status || 500,
    };
  }
};
