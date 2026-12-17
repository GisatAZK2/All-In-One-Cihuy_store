import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaEnvelope, FaLock, FaSpinner } from 'react-icons/fa';
import { resetPassword } from '../../api/AuthGet';
import FormAuth from '../../ui/FormAuth';
import PasswordInput from '@/components/PasswordInput';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [alertConfig, setAlertConfig] = useState<any>(null);
  const location = useLocation();

  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  // Extract email from URL query parameter
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const emailFromUrl = params.get('email');
    if (emailFromUrl) {
      setEmail(decodeURIComponent(emailFromUrl));
    }
  }, [location]);

  const handleCaptchaChange = (token) => {
    console.log('ForgotPassword: Received CAPTCHA token:', token);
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
    if (!newPassword || newPassword.length < 8) {
      setError('Kata sandi baru harus minimal 8 karakter.');
      setAlertConfig({
        icon: 'error',
        title: 'Error',
        text: 'Kata sandi baru harus minimal 8 karakter.',
        confirmButtonText: 'Coba Lagi',
      });
      return false;
    }
    if (newPassword !== confirmPassword) {
      setError('Kata sandi tidak cocok.');
      setAlertConfig({
        icon: 'error',
        title: 'Error',
        text: 'Kata sandi tidak cocok.',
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      await resetPassword(email, newPassword, captchaToken);
      setAlertConfig({
        icon: 'success',
        title: 'Sukses',
        text: 'Kata sandi Anda telah berhasil direset. Silakan masuk dengan kata sandi baru Anda.',
        confirmButtonText: 'OK',
        timer: 2000,
        timerProgressBar: true,
      });
    } catch (err) {
      setError(err.error || 'Gagal mereset kata sandi.');
      setAlertConfig({
        icon: 'error',
        title: 'Error',
        text: err.error || 'Gagal mereset kata sandi.',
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
      title="Reset Kata Sandi Seller"
      subtitle="MASUKKAN KATA SANDI BARU"
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">RESET KATA SANDI</h2>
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
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading || !isCaptchaValid}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kata Sandi Baru</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <PasswordInput
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kata Sandi Baru"
              name="newPassword"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              disabled={isLoading || !isCaptchaValid}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Konfirmasi Kata Sandi</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <PasswordInput
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Konfirmasi Kata Sandi"
              name="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={isLoading || !isCaptchaValid}
            />
          </div>
        </div>
        <motion.button
          className={`w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-[8px] transition-colors cursor-pointer ${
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
            'RESET KATA SANDI'
          )}
        </motion.button>
        <div className="text-center text-sm text-gray-600">
          Kembali ke{' '}
          <Link to="/login" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Masuk
          </Link>
        </div>
      </form>
    </FormAuth>
  );
};

export default ForgotPassword;
