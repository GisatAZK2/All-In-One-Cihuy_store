import { register } from '../../api/AuthGet';

// Validate registration form inputs
const validateForm = ({ username, email, password, confirmPassword, passwordStrength, setError }) => {
  if (!username.trim()) {
    setError('Nama pengguna tidak boleh kosong.');
    return false;
  }
  if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setError('Email tidak valid.');
    return false;
  }
  if (password !== confirmPassword) {
    setError('Kata sandi dan konfirmasi kata sandi tidak cocok.');
    return false;
  }
  if (passwordStrength.score < 4) {
    setError('Kata sandi harus kuat (hijau) untuk melanjutkan.');
    return false;
  }
  return true;
};

// Handle registration logic
const handleRegister = async ({
  e,
  formData,
  passwordStrength,
  setError,
  setIsLoading,
  setAlertConfig,
  navigate,
}) => {
  e.preventDefault();
  setError('');

  // Validate form before proceeding
  if (!validateForm({ ...formData, passwordStrength, setError })) return;

  setIsLoading(true);

  try {
    // Prepare FormData for API call
    const formDataToSend = new FormData();
    formDataToSend.append('email', formData.email);
    formDataToSend.append('username', formData.username);
    formDataToSend.append('password', formData.password);
    if (formData.pin) {
      formDataToSend.append('pin', formData.pin); // PIN is optional
    }
    if (formData.avatar) {
      formDataToSend.append('avatar', formData.avatar);
    }

    console.log('FormData entries:', [...formDataToSend.entries()]);

    // Perform registration API call
    const response = await register(formDataToSend);
    console.log('Register response:', response);

    // Store data in localStorage for VerifyAccount to use
    localStorage.setItem('email', formData.email);
    localStorage.setItem('username', formData.username);
    localStorage.setItem('avatar', formData.avatar ? URL.createObjectURL(formData.avatar) : '');

    // Configure success alert
    setAlertConfig({
      icon: 'success',
      title: 'Pendaftaran Berhasil!',
      text: 'Silakan masukkan kode OTP yang dikirim ke email Anda.',
      confirmButtonText: 'OK',
      willClose: () => navigate('/verify-account'),
    });
  } catch (err) {
    console.error('Registration error:', err);
    let errorMsg = err.error || 'Pendaftaran gagal. Periksa koneksi internet atau coba lagi.';

    // Handle specific error cases
    if (err.status === 400) {
      errorMsg = err.error || 'Data tidak valid. Periksa email, username, atau password.';
      if (err.error?.includes('Email sudah digunakan')) {
        errorMsg = 'Email sudah terdaftar. Silakan gunakan email lain atau masuk ke akun Anda.';
      }
    }
    if (err.status === 403) errorMsg = 'Kunci API tidak valid. Hubungi administrator.';
    if (err.status === 500) errorMsg = 'Kesalahan server. Silakan coba lagi nanti.';

    setError(errorMsg);
    setAlertConfig({
      icon: 'error',
      title: 'Pendaftaran Gagal',
      text: errorMsg,
      confirmButtonText: 'Coba Lagi',
    });
  } finally {
    setIsLoading(false);
  }
};

export { validateForm, handleRegister };