import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEnvelope, FaSpinner } from 'react-icons/fa';
import { forgotPassword } from '../../api/AuthGet';
import FormAuth from '../../ui/FormAuth';

const SendPassEmail = () => {
  // State management for form inputs and status
  const [email, setEmail] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [alertConfig, setAlertConfig] = useState<any>(null);

  // Framer Motion variants for button animations
  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  // Handle email input change
  const handleInputChange = (e) => {
    setEmail(e.target.value);
    setError('');
  };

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

  // Validate form inputs
  const validateForm = () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Email tidak valid.');
      setAlertConfig({
        icon: 'error',
        title: 'Error',
        text: 'Email tidak valid.',
        confirmButtonText: 'Coba Lagi',
      });
      return false;
    }
    if (!captchaToken) {
      setError('Silakan verifikasi bahwa Anda bukan robot.');
      setAlertConfig({
        icon: 'error',
        title: 'Verifikasi Gagal',
        text: 'Silakan verifikasi bahwa Anda bukan robot.',
        confirmButtonText: 'Coba Lagi',
      });
      return false;
    }
    return true;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      await forgotPassword(email, captchaToken);
      setAlertConfig({
        icon: 'success',
        title: 'Sukses',
        text: 'Tautan reset kata sandi telah dikirim ke email Anda.',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (err) {
      setError(err.error || 'Gagal mengirim tautan reset kata sandi.');
      setAlertConfig({
        icon: 'error',
        title: 'Error',
        text: err.error || 'Gagal mengirim tautan reset kata sandi.',
        confirmButtonText: 'Coba Lagi',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle user registration link click
  const handleUserRegisterClick = () => {
    window.open('https://cihuy.sytes.net/register', '_blank');
  };

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Reset Kata Sandi Seller"
      subtitle="KEMBALI KE AKUN TOKO ANDA"
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      {/* Form title */}
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">KIRIM TAUTAN RESET</h2>
      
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

      {/* Password reset form */}
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaEnvelope className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Email"
              type="email"
              name="email"
              value={email}
              onChange={handleInputChange}
              required
              disabled={isLoading || !isCaptchaValid}
            />
          </div>
        </div>

        {/* Submit button */}
        <motion.button
          className={`w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 ${
            isLoading || !isCaptchaValid ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          type="submit"
          variants={buttonVariants}
          whileHover={!(isLoading || !isCaptchaValid) ? 'hover' : {}}
          whileTap={!(isLoading || !isCaptchaValid) ? 'tap' : {}}
          disabled={isLoading || !isCaptchaValid}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
              Sedang Memproses...
            </span>
          ) : (
            'KIRIM TAUTAN RESET'
          )}
        </motion.button>

        {/* Navigation links */}
        <div className="text-center text-sm text-gray-600">
          Kembali ke{' '}
          <Link to="/login" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Masuk
          </Link>
          {' '}atau{' '}
          <button
            onClick={handleUserRegisterClick}
            className="text-yellow-500 hover:text-yellow-600 font-medium underline"
            disabled={isLoading || !isCaptchaValid}
          >
            Daftar sebagai Pengguna Biasa
          </button>
        </div>
      </form>
    </FormAuth>
  );
};

export default SendPassEmail;
