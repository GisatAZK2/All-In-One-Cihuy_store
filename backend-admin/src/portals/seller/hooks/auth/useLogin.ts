import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, loginGoogle, setSellerInfoCookie } from '../../api/AuthGet';
import { invalidateCaptcha } from '@/components/shared-recaptcha';

const useLogin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    captchaToken: '',
  });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState<any>(null);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const navigate = useNavigate();

  // Do not clear buyer cookies during seller login; portals keep isolated cookies
  const clearUserInfoCookie = () => {};

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    setError('');
    setAlertConfig(null);
  };

  const handleCaptchaChange = (token) => {
    setFormData((prev) => ({ ...prev, captchaToken: token }));
    setIsCaptchaValid(!!token);
    setFieldErrors((prev) => ({ ...prev, captchaToken: '' }));
    if (!token) {
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Silakan selesaikan CAPTCHA untuk melanjutkan.',
      });
    }
  };

  const validateForm = () => {
    const errors: Record<string, any> = {};
    const { email, password, captchaToken } = formData;

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Email tidak valid.';
      setError('Email tidak valid.');
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: 'Email tidak valid.',
      });
    }
    if (!password.trim()) {
      errors.password = 'Kata sandi tidak boleh kosong.';
      setError('Kata sandi tidak boleh kosong.');
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: 'Kata sandi tidak boleh kosong.',
      });
    } else if (password.length > 128) {
      errors.password = 'Kata sandi terlalu panjang (maksimum 128 karakter).';
      setError('Kata sandi terlalu panjang.');
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: 'Kata sandi terlalu panjang (maksimum 128 karakter).',
      });
    }
    if (!captchaToken) {
      errors.captchaToken = 'Silakan verifikasi bahwa Anda bukan robot.';
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Silakan selesaikan CAPTCHA untuk melanjutkan.',
      });
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');
    setAlertConfig(null);
    clearUserInfoCookie();

    try {
      const response = await login({ email: formData.email, password: formData.password }, formData.captchaToken);

      if (!response.seller_id) {
        setError('Akun tidak ditemukan atau belum diverifikasi.');
        setAlertConfig({
          icon: 'info',
          title: 'Verifikasi Diperlukan',
          text: 'Akun tidak ditemukan atau belum diverifikasi. Silakan masukkan kode OTP untuk melanjutkan.',
          willClose: () => navigate('/verify-otp', {
            state: {
              email: formData.email,
              mode: 'email',
              name: response.username || formData.email.split('@')[0],
            },
          }),
        });
        return;
      }

      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token);
      localStorage.setItem('seller_token', response.token);
      localStorage.setItem('user_id', response.id || localStorage.getItem('user_id') || '');
      localStorage.setItem('email', response.email);
      localStorage.setItem('seller_id', response.seller_id);

      setSellerInfoCookie({
        seller_id: response.seller_id,
        email: response.email,
        store_name: response.store_name || 'Toko Seller',
      });

      setAlertConfig({
        icon: 'success',
        title: 'Login Berhasil!',
        text: 'Anda akan diarahkan ke dashboard.',
        willClose: () => navigate('/dashboard'),
      });
    } catch (err) {
      let errorMsg = err.error || 'Login gagal. Periksa email atau kata sandi.';
      if (err.status === 403 && err.error === 'Akun tidak ditemukan atau belum diverifikasi.') {
        setError(errorMsg);
        setAlertConfig({
          icon: 'info',
          title: 'Verifikasi Diperlukan',
          text: errorMsg,
          willClose: () => navigate('/verify-otp', {
            state: {
              email: formData.email,
              mode: 'email',
              name: formData.email.split('@')[0],
            },
          }),
        });
      } else if (err.status === 400 && err.error?.toLowerCase().includes('invalid credentials')) {
        errorMsg = 'Kata sandi salah. Silakan coba lagi.';
        setFieldErrors((prev) => ({ ...prev, password: 'Kata sandi salah.' }));
        setAlertConfig({
          icon: 'error',
          title: 'Login Gagal',
          text: errorMsg,
        });
      } else if (err.status === 400 && err.error?.toLowerCase().includes('google')) {
        errorMsg = 'Akun ini terdaftar menggunakan Google. Silakan login dengan Google.';
        setAlertConfig({
          icon: 'info',
          title: 'Akun Terdaftar dengan Google',
          text: errorMsg,
        });
      } else if (
        String(err.message || err.error || '').toLowerCase().includes('captcha')
      ) {
        invalidateCaptcha();
        setIsCaptchaValid(false);
        setFormData((prev) => ({ ...prev, captchaToken: '' }));
        errorMsg = 'Verifikasi CAPTCHA gagal atau kedaluwarsa. Silakan selesaikan CAPTCHA lagi.';
        setAlertConfig({
          icon: 'error',
          title: 'Verifikasi CAPTCHA Gagal',
          text: errorMsg,
        });
      } else if (err.status === 429) {
        errorMsg = 'Terlalu banyak percobaan. Silakan coba lagi nanti.';
        setAlertConfig({
          icon: 'error',
          title: 'Login Gagal',
          text: errorMsg,
        });
      } else {
        setAlertConfig({
          icon: 'error',
          title: 'Login Gagal',
          text: errorMsg,
        });
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setIsLoading(true);
    setError('');
    setAlertConfig(null);
    clearUserInfoCookie();

    try {
      const response = await loginGoogle(credentialResponse.credential, formData.captchaToken || '');

      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token || '');
      localStorage.setItem('seller_token', response.token || '');
      localStorage.setItem('user_id', response.user_info?.id || response.id || '');
      localStorage.setItem('email', response.user_info?.email || response.email || '');
      localStorage.setItem('username', response.user_info?.username || response.username || (response.email || '').split('@')[0] || '');
      localStorage.setItem('avatar', response.user_info?.avatar || response.avatar || '');

      if (response.seller_id) {
        localStorage.setItem('seller_id', response.seller_id);
        setSellerInfoCookie({
          seller_id: response.seller_id,
          email: response.user_info?.email || response.email,
          store_name: response.store_name || 'Toko Seller',
        });

        setAlertConfig({
          icon: 'success',
          title: 'Login Berhasil!',
          text: 'Anda akan diarahkan ke dashboard.',
          willClose: () => navigate('/dashboard'),
        });
      } else {
        setError('Akun tidak ditemukan atau belum diverifikasi.');
        setAlertConfig({
          icon: 'info',
          title: 'Verifikasi Diperlukan',
          text: 'Akun tidak ditemukan atau belum diverifikasi. Silakan masukkan kode OTP untuk melanjutkan.',
          willClose: () => navigate('/verify-otp', {
            state: {
              email: response.user_info?.email || response.email,
              mode: 'google',
              name: response.user_info?.username || response.username || (response.email || '').split('@')[0],
            },
          }),
        });
      }
    } catch (err) {
      let errorMsg = 'Akun tidak ditemukan atau belum diverifikasi. Silakan masukkan kode OTP untuk melanjutkan.';
      if (err.status === 403 && err.error === 'Akun tidak ditemukan atau belum diverifikasi.') {
        setAlertConfig({
          icon: 'info',
          title: 'Verifikasi Diperlukan',
          text: errorMsg,
          willClose: () => navigate('/verify-otp', {
            state: {
              email: err.user_info?.email || err.email || formData.email,
              mode: 'google',
              name: err.user_info?.username || err.username || (err.email || formData.email).split('@')[0],
            },
          }),
        });
      } else {
        errorMsg = 'Akun ini belum terdaftar. Silakan daftar sebagai seller untuk melanjutkan.';
        setAlertConfig({
          icon: 'info',
          title: 'Akun Belum Terdaftar',
          text: errorMsg,
          willClose: () => navigate('/register-seller', {
            state: {
              email: err.user_info?.email || err.email || formData.email,
              name: err.user_info?.username || err.username || (err.email || formData.email).split('@')[0],
            },
          }),
        });
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUserRegisterClick = () => {
    window.open('https://cihuy.sytes.net/register', '_blank');
  };

  return {
    showPassword,
    setShowPassword,
    formData,
    error,
    setError,
    fieldErrors,
    isLoading,
    isCaptchaValid,
    alertConfig,
    setAlertConfig,
    handleInputChange,
    handleCaptchaChange,
    handleSubmit,
    handleGoogleSuccess,
    handleUserRegisterClick,
  };
};

export default useLogin;