import { login, getUser } from '../../api/AuthGet';
import { invalidateCaptcha } from '@/components/shared-recaptcha';

// Validate form inputs
const validateForm = ({ email, password, captchaToken, setError, setShowCaptcha }) => {
  if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError('Email tidak valid.');
    return false;
  }
  if (!password.trim()) {
    setError('Kata sandi tidak boleh kosong.');
    return false;
  }
  if (!captchaToken) {
    setShowCaptcha(true);
    setError('Silakan verifikasi bahwa Anda bukan robot.');
    return false;
  }
  return true;
};

// Handle login logic
const handleLogin = async ({
  e,
  formData,
  captchaToken,
  setError,
  setIsLoading,
  setShowCaptcha,
  setAlertConfig,
  navigate,
}) => {
  e.preventDefault();
  setError('');

  // Validate form before proceeding
  if (!validateForm({ email: formData.email, password: formData.password, captchaToken, setError, setShowCaptcha })) {
    return;
  }

  setIsLoading(true);

  try {
    // Perform login API call
    const response = await login({ email: formData.email, password: formData.password, captchaToken });
    console.log('Login response:', response);

    if (response.token && response.id) {
      // Store buyer authentication state (separate buyer_token + keep token compat)
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token);
      localStorage.setItem('buyer_token', response.token);
      localStorage.setItem('userId', response.id);
      localStorage.setItem('user_id', response.id);
      localStorage.setItem('email', response.email);
      localStorage.setItem('username', response.username || formData.email.split('@')[0]);
      localStorage.setItem('avatar', response.avatar || '');

      // Store seller session state when this account is also a registered seller
      if (response.seller_id) {
        localStorage.setItem('seller_id', response.seller_id);
        localStorage.setItem('seller_token', response.token);
        localStorage.setItem('isSeller', 'true');
        const sellerCookiePayload = encodeURIComponent(
          JSON.stringify({
            id: response.seller_id,
            seller_id: response.seller_id,
            email: response.email,
            store_name: response.store_name || 'Toko Seller',
          })
        );
        document.cookie = `seller_info=${sellerCookiePayload}; path=/; max-age=604800; SameSite=Lax`;
      } else {
        localStorage.setItem('isSeller', 'false');
      }

      try {
        // Fetch additional user data
        const userData = await getUser(response.id);
        localStorage.setItem('username', userData.user.username);
        localStorage.setItem('email', userData.user.email);
        if (userData.user.avatar) {
          localStorage.setItem('avatar', userData.user.avatar);
        }
      } catch (userError) {
        console.error('Gagal mengambil data pengguna:', userError);
        localStorage.setItem('username', response.username || formData.email.split('@')[0]);
      }

      // Configure success alert
      setAlertConfig({
        icon: 'success',
        title: response.seller_id ? 'Berhasil Login (Terdaftar sebagai Seller)' : 'Berhasil Login',
        text: 'Anda akan diarahkan ke halaman utama.',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true,
        willClose: () => navigate('/home'),
      });
    } else {
      throw new Error('Invalid response from server');
    }
  } catch (err) {
    console.error('Login error:', err);
    let errorMsg = err.error || 'Masuk gagal. Periksa koneksi internet atau coba lagi.';

    const captchaErrText = String(err.message || err.error || '').toLowerCase();
    // Handle CAPTCHA failures before status-based branches so 403/400 CAPTCHA errors prompt a fresh token
    if (
      captchaErrText.includes('captcha') ||
      err.message === 'Token CAPTCHA tidak ditemukan.' ||
      err.message === 'Verifikasi CAPTCHA gagal.'
    ) {
      invalidateCaptcha();
      setShowCaptcha(true);
      errorMsg = 'Verifikasi CAPTCHA gagal atau kedaluwarsa. Silakan selesaikan CAPTCHA lagi.';
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    } else if (err.status === 400) {
      if (
        err.error?.toLowerCase().includes('no password') ||
        err.error?.toLowerCase().includes('google') ||
        err.error?.toLowerCase().includes('account registered with google')
      ) {
        errorMsg = 'Akun ini terdaftar menggunakan Google. Silakan login dengan Google.';
        setAlertConfig({
          icon: 'info',
          title: 'AKUN INI LOGIN PAKAI GOOGLE',
          text: errorMsg,
          confirmButtonText: 'Login dengan Google',
        });
      } else {
        errorMsg = 'Email atau kata sandi salah.';
        setAlertConfig({
          icon: 'error',
          title: 'Login Gagal',
          text: errorMsg,
          confirmButtonText: 'Coba Lagi',
        });
      }
    } else if (err.status === 401) {
      errorMsg = 'Kata sandi salah.';
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    } else if (err.status === 403) {
      errorMsg = 'Akun tidak ditemukan atau belum diverifikasi.';
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    } else if (err.status === 429) {
      errorMsg = 'Terlalu banyak percobaan. Silakan coba lagi nanti.';
      setShowCaptcha(true);
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    } else if (err.status === 500) {
      if (
        err.error?.toLowerCase().includes('no password') ||
        err.error?.toLowerCase().includes('google') ||
        err.error?.toLowerCase().includes('account registered with google')
      ) {
        errorMsg = 'Akun ini terdaftar menggunakan Google. Silakan login dengan Google.';
        setAlertConfig({
          icon: 'info',
          title: 'AKUN INI LOGIN PAKAI GOOGLE',
          text: errorMsg,
          confirmButtonText: 'Login dengan Google',
        });
      } else {
        errorMsg = 'Kesalahan server. Silakan coba lagi nanti atau login dengan Google.';
        setAlertConfig({
          icon: 'error',
          title: 'Login Gagal',
          text: errorMsg,
          confirmButtonText: 'Coba Lagi',
        });
      }
    } else if (
      err.message === 'Token CAPTCHA tidak ditemukan.' ||
      err.message === 'Verifikasi CAPTCHA gagal.'
    ) {
      setShowCaptcha(true);
      errorMsg = 'Silakan verifikasi bahwa Anda bukan robot.';
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    } else {
      setAlertConfig({
        icon: 'error',
        title: 'Login Gagal',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    }

    setError(errorMsg);
  } finally {
    setIsLoading(false);
  }
};

export { validateForm, handleLogin };