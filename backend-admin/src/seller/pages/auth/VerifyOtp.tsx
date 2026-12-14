import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaKey, FaSpinner } from 'react-icons/fa';
import { verifyOtp, getSellerProfile } from '../../api/AuthGet';
import FormAuth from '../../ui/FormAuth';

const VerifyOtp = () => {
  // State management for form inputs and status
  const [otp, setOtp] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [alertConfig, setAlertConfig] = useState<any>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { email, mode = 'email', name = '' } = location.state || {};

  // Framer Motion variants for button animations
  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  // Check authentication status on component mount
  useEffect(() => {
    const checkAuthStatus = async () => {
      const token = localStorage.getItem('seller_token') || localStorage.getItem('token');
      const sellerId = localStorage.getItem('seller_id');
      const isLoggedIn = localStorage.getItem('isLoggedIn');

      if (!email) {
        setError('Sesi tidak valid. Silakan login ulang untuk meminta OTP baru.');
        setAlertConfig({
          icon: 'error',
          title: 'Sesi Tidak Valid',
          text: 'Sesi tidak valid. Silakan login ulang untuk meminta OTP baru.',
          confirmButtonText: 'Kembali ke Login',
          willClose: () => navigate('/login'),
        });
        return;
      }

      if (token && isLoggedIn === 'true' && sellerId) {
        try {
          setIsLoading(true);
          const response = await getSellerProfile(sellerId);
          if (response.seller_id) {
            setAlertConfig({
              icon: 'success',
              title: 'Sudah Terverifikasi',
              text: 'Akun Anda sudah terverifikasi. Anda akan diarahkan ke dashboard.',
              confirmButtonText: 'OK',
              timer: 2000,
              timerProgressBar: true,
              willClose: () => navigate('/dashboard'),
            });
          }
        } catch (err) {
          localStorage.removeItem('isLoggedIn');
          localStorage.removeItem('token');
          localStorage.removeItem('seller_id');
          localStorage.removeItem('user_id');
          localStorage.removeItem('email');
          setError('Token tidak valid atau akun belum terverifikasi. Silakan masukkan OTP.');
          setAlertConfig({
            icon: 'error',
            title: 'Verifikasi Diperlukan',
            text: 'Token tidak valid atau akun belum terverifikasi. Silakan masukkan OTP atau login ulang.',
            confirmButtonText: 'Coba Lagi',
          });
        } finally {
          setIsLoading(false);
        }
      }
    };

    checkAuthStatus();
  }, [email, navigate]);

  // Handle CAPTCHA token change
  const handleCaptchaChange = (token) => {
    setCaptchaToken(token);
    setIsCaptchaValid(!!token);
    if (!token) {
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Silakan verifikasi bahwa Anda bukan robot.',
        confirmButtonText: 'Coba Lagi',
      });
    }
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email tidak ditemukan. Kembali ke halaman login.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Email tidak ditemukan. Kembali ke halaman login.',
        confirmButtonText: 'Kembali',
        willClose: () => navigate('/login'),
      });
      return;
    }
    if (!otp.trim() || otp.length !== 6) {
      setError('Kode OTP harus 6 digit.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Kode OTP harus 6 digit.',
        confirmButtonText: 'Coba Lagi',
      });
      return;
    }
    if (!captchaToken) {
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Silakan verifikasi bahwa Anda bukan robot.',
        confirmButtonText: 'Coba Lagi',
      });
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await verifyOtp({ email, otp, mode, captchaToken });
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('token', response.token);
      localStorage.setItem('user_id', response.id);
      localStorage.setItem('email', response.email);

      if (response.success && mode === 'google' && response.step === 'redirect_dashboard') {
        localStorage.setItem('seller_id', response.seller_id);
        setAlertConfig({
          icon: 'success',
          title: 'Verifikasi Berhasil!',
          text: 'Anda akan diarahkan ke dashboard.',
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true,
          willClose: () => navigate('/dashboard'),
        });
      } else if (response.success && mode === 'email' && response.step === 'login_manual') {
        setAlertConfig({
          icon: 'info',
          title: 'Verifikasi Berhasil',
          text: 'Akun Anda telah diaktifkan. Silakan login secara manual.',
          confirmButtonText: 'Login Sekarang',
          timer: 3000,
          timerProgressBar: true,
          willClose: () => navigate('/login'),
        });
      } else if (!response.seller_id && response.success) {
        setAlertConfig({
          icon: 'info',
          title: 'Pendaftaran Seller Diperlukan',
          text: 'Akun Anda belum terdaftar sebagai seller. Silakan lengkapi pendaftaran seller.',
          confirmButtonText: 'Daftar Sekarang',
          timer: 3000,
          timerProgressBar: true,
          willClose: () => navigate('/register-seller', { state: { email, name } }),
        });
      } else {
        localStorage.setItem('seller_id', response.seller_id);
        setAlertConfig({
          icon: 'success',
          title: 'Verifikasi Berhasil!',
          text: 'Anda akan diarahkan ke dashboard.',
          confirmButtonText: 'OK',
          timer: 2000,
          timerProgressBar: true,
          willClose: () => navigate('/dashboard'),
        });
      }
    } catch (err) {
      let errorMsg = err.message || 'Verifikasi OTP gagal. Periksa kode OTP atau hubungi dukungan.';
      if (err.message?.toLowerCase().includes('otp salah atau kadaluarsa')) {
        errorMsg = 'Kode OTP salah atau kadaluarsa. Silakan daftar ulang atau hubungi dukungan.';
      }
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

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Verifikasi OTP"
      subtitle={`MASUKKAN KODE OTP YANG DIKIRIM KE ${email || 'EMAIL ANDA'}`}
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      {/* Form title */}
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">VERIFIKASI OTP</h2>
      
      {/* Error message display */}
      {error && (
        <motion.p
          className="text-red-500 text-sm mb-4 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {error}
        </motion.p>
      )}

      {/* OTP input form */}
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kode OTP</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaKey className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kode OTP"
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              disabled={isLoading || !isCaptchaValid}
              maxLength={6}
            />
          </div>
        </div>

        {/* Help text */}
        <motion.p
          className="text-gray-600 text-sm text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          Tidak menerima OTP? Periksa folder spam/junk atau hubungi dukungan.
        </motion.p>

        {/* Submit button */}
        <motion.button
          className={`w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 ${
            isLoading || !isCaptchaValid ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          type="button"
          variants={buttonVariants}
          whileHover={!(isLoading || !isCaptchaValid) ? 'hover' : {}}
          whileTap={!(isLoading || !isCaptchaValid) ? 'tap' : {}}
          disabled={isLoading || !isCaptchaValid}
          onClick={handleSubmit}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
              Sedang Memproses...
            </span>
          ) : (
            'VERIFIKASI'
          )}
        </motion.button>

        {/* Navigation link */}
        <div className="text-center text-sm text-gray-600">
          Kembali ke{' '}
          <Link to="/login" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Masuk
          </Link>
        </div>
      </div>
    </FormAuth>
  );
};

export default VerifyOtp;
