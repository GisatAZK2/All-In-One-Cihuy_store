import { verifyOtp, getUser } from '../../api/AuthGet';

// Handle OTP verification logic
const handleVerify = async ({
  e,
  email,
  otp,
  isGoogleOtp,
  setError,
  setIsLoading,
  setAlertConfig,
  navigate,
}) => {
  e.preventDefault();
  setError('');

  // Validate OTP input
  if (!otp.trim()) {
    setError('Kode OTP tidak boleh kosong.');
    return;
  }

  setIsLoading(true);

  try {
    // Perform OTP verification API call
    const response = await verifyOtp(email, otp, isGoogleOtp ? 'google' : null);
    console.log('Verify OTP response:', response);

    if (isGoogleOtp) {
      // Handle Google OTP verification
      const isSuccess = response.message?.includes('sukses') || response.id || response.token;
      const userId = response.id || response.userId;
      const token = response.token || response.authToken;

      if (!isSuccess || !userId || !token) {
        throw new Error('Invalid Google OTP verification response: Missing required fields');
      }

      // Store user data in localStorage
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', token);
      localStorage.setItem('userId', userId);
      localStorage.setItem('email', email);
      localStorage.setItem('username', response.username || localStorage.getItem('username') || email.split('@')[0]);
      localStorage.setItem('avatar', response.avatar || localStorage.getItem('avatar') || '');

      try {
        // Fetch additional user data
        const userData = await getUser(userId);
        localStorage.setItem('username', userData.user.username);
        localStorage.setItem('email', userData.user.email);
        if (userData.user.avatar) {
          localStorage.setItem('avatar', userData.user.avatar);
        }
      } catch (userError) {
        console.error('Gagal mengambil data pengguna:', userError);
      }

      // Configure success alert for Google OTP
      setAlertConfig({
        icon: 'success',
        title: 'Verifikasi Berhasil!',
        text: 'Akun Anda telah diaktifkan. Anda akan diarahkan ke halaman utama.',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true,
        willClose: () => navigate('/home'),
      });
    } else if (response.success && response.step === 'login_manual') {
      // Configure success alert for manual login
      setAlertConfig({
        icon: 'success',
        title: 'Verifikasi Berhasil',
        text: response.message || 'OTP valid. Akun diaktifkan. Silakan login manual.',
        confirmButtonText: 'Login Sekarang',
        willClose: () => navigate('/login'),
      });
    } else if (response.token && response.id) {
      // Store user data in localStorage for direct login
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token);
      localStorage.setItem('userId', response.id);
      localStorage.setItem('email', response.email);
      localStorage.setItem('username', response.username || email.split('@')[0]);
      localStorage.setItem('avatar', response.avatar || localStorage.getItem('avatar') || '');

      // Store seller information if available
      if (response.seller_id) {
        localStorage.setItem('seller_id', response.seller_id);
        localStorage.setItem('isSeller', 'true');
      } else {
        localStorage.setItem('isSeller', 'false');
      }

      // Configure success alert with seller status
      setAlertConfig({
        icon: 'success',
        title: response.seller_id ? 'Verifikasi Berhasil (Terdaftar sebagai Seller)' : 'Verifikasi Berhasil',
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
    // Handle verification errors
    console.error('Verify OTP error:', err);
    let errorMsg = err.error || 'Verifikasi gagal. Periksa kode OTP atau coba lagi.';
    if (err.status === 400) errorMsg = 'Kode OTP tidak valid.';
    if (err.status === 403) errorMsg = 'Kode OTP kadaluarsa atau salah.';
    if (err.status === 500) errorMsg = 'Kesalahan server. Coba lagi nanti.';
    setError(errorMsg);
    setAlertConfig({
      icon: 'error',
      title: 'Verifikasi Gagal',
      text: errorMsg,
      confirmButtonText: 'Coba Lagi',
    });
  } finally {
    setIsLoading(false);
  }
};

export { handleVerify };