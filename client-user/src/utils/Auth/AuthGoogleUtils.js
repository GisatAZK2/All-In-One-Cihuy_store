import { loginGoogle, getUser } from '../../api/AuthGet';

export const handleGoogleLogin = async ({
  credentialResponse,
  setIsButtonLoading,
  setIsLoading,
  setError,
  setIsOtpSent,
  setFormData,
  setAlertConfig,
  navigate,
}) => {
  setIsButtonLoading(true);
  setIsLoading(true);
  setError('');

  let response;
  try {
    response = await loginGoogle({ id_token: credentialResponse.credential });
    console.log('Google login response:', response);

    if (response.success && response.step === 'verify_otp') {
      if (typeof setFormData !== 'function') {
        console.warn('setFormData is not a function, skipping form data update');
      } else {
        setFormData((prev) => ({
          ...prev,
          email: response.email,
          username: response.username || response.email.split('@')[0],
          avatar: response.avatar || '',
        }));
      }

      if (typeof setIsOtpSent !== 'function') {
        console.warn('setIsOtpSent is not a function, skipping OTP state update');
      } else {
        setIsOtpSent(true);
      }

      localStorage.setItem('email', response.email);
      localStorage.setItem('username', response.username || response.email.split('@')[0]);
      localStorage.setItem('avatar', response.avatar || '');
      localStorage.setItem('isGoogleOtp', 'true');
      localStorage.setItem('seller_id', response.seller_id || '');
      localStorage.setItem('isSeller', response.seller_id ? 'true' : 'false');
      console.log('Seller status set (OTP flow):', {
        seller_id: response.seller_id || '',
        isSeller: response.seller_id ? 'true' : 'false',
      });

      setAlertConfig({
        icon: 'success',
        title: 'OTP Terkirim!',
        text: `Silakan masukkan kode OTP yang dikirim ke ${response.email}.`,
        confirmButtonText: 'OK',
        willClose: () => navigate('/verify-account'),
      });
    } else if (response.token && response.id) {
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token);
      localStorage.setItem('buyer_token', response.token);
      localStorage.setItem('userId', response.id);
      localStorage.setItem('user_id', response.id);
      localStorage.setItem('email', response.email);
      localStorage.setItem('username', response.username || response.email.split('@')[0]);
      localStorage.setItem('avatar', response.avatar || '');
      localStorage.setItem('isGoogleOtp', 'false');
      localStorage.setItem('seller_id', response.seller_id || '');
      localStorage.setItem('isSeller', response.seller_id ? 'true' : 'false');
      if (response.seller_id) {
        localStorage.setItem('seller_token', response.token);
        const sellerCookiePayload = encodeURIComponent(
          JSON.stringify({
            id: response.seller_id,
            seller_id: response.seller_id,
            email: response.email,
            store_name: response.store_name || 'Toko Seller',
          })
        );
        document.cookie = `seller_info=${sellerCookiePayload}; path=/; max-age=604800; SameSite=Lax`;
      }
      console.log('Seller status set (direct login):', {
        seller_id: response.seller_id || '',
        isSeller: response.seller_id ? 'true' : 'false',
      });

      try {
        const userData = await getUser(response.id);
        console.log('getUser response:', userData);
        localStorage.setItem('username', userData.user.username);
        localStorage.setItem('email', userData.user.email);
        if (userData.user.avatar) {
          localStorage.setItem('avatar', userData.user.avatar);
        } else {
          localStorage.removeItem('avatar');
        }
        if (userData.user.seller_id !== undefined) {
          localStorage.setItem('seller_id', userData.user.seller_id || '');
          localStorage.setItem('isSeller', userData.user.seller_id ? 'true' : 'false');
        }
        console.log('Updated seller status after getUser:', {
          seller_id: localStorage.getItem('seller_id'),
          isSeller: localStorage.getItem('isSeller'),
        });
      } catch (userError) {
        console.error('Gagal mengambil data pengguna:', userError);
      }

      setAlertConfig({
        icon: 'success',
        title: localStorage.getItem('isSeller') === 'true' ? 'Berhasil Login (Terdaftar sebagai Seller)' : 'Berhasil Login',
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
    console.error('Google login error:', err);
    let errorMsg = err.error || 'Gagal masuk dengan Google. Coba lagi nanti.';

    if (err.status === 400) {
      errorMsg = 'Token Google tidak valid.';
    } else if (err.status === 403) {
      const respData = response || err;
      errorMsg = 'Akun belum terverifikasi atau origin tidak diizinkan. Silakan verifikasi akun Anda.';
      localStorage.setItem('email', respData?.email || '');
      localStorage.setItem('username', respData?.username || respData?.email?.split('@')[0] || '');
      localStorage.setItem('avatar', respData?.avatar || '');
      localStorage.setItem('isGoogleOtp', 'true');
      localStorage.setItem('seller_id', respData?.seller_id || '');
      localStorage.setItem('isSeller', respData?.seller_id ? 'true' : 'false');
      console.log('Seller status set (403 error):', {
        seller_id: respData?.seller_id || '',
        isSeller: respData?.seller_id ? 'true' : 'false',
      });
      setAlertConfig({
        icon: 'warning',
        title: 'Akun Belum Terverifikasi',
        text: errorMsg,
        confirmButtonText: 'Verifikasi Sekarang',
        willClose: () => navigate('/verify-account'),
      });
    } else if (err.status === 500) {
      errorMsg = 'Kesalahan server. Coba lagi nanti.';
    }

    if (err.status !== 403) {
      setError(errorMsg);
      setAlertConfig({
        icon: 'error',
        title: 'Gagal Masuk',
        text: errorMsg,
        confirmButtonText: 'Coba Lagi',
      });
    }
  } finally {
    setIsButtonLoading(false);
    setIsLoading(false);
  }
};