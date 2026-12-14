import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Mail, Lock } from 'lucide-react';
import { GoogleSignInButton } from '@/components/google-auth';
import FormAuth from '../../ui/FormAuth';
import useLogin from '../../hooks/auth/useLogin';

const Login = () => {
  const {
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
  } = useLogin();

  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  return (
    <FormAuth
      title="Selamat Datang Seller Cihuy"
      subtitle="KELOLA TOKO ONLINE ANDA"
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">MASUK SELLER</h2>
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
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">
            Email
          </label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Mail size={20} className="text-gray-400" />
            </div>
            <input
              id="email"
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              disabled={isLoading || !isCaptchaValid}
              aria-describedby={fieldErrors.email ? 'email-error' : undefined}
            />
            {fieldErrors.email && (
              <p id="email-error" className="text-red-500 text-xs mt-1">
                {fieldErrors.email}
              </p>
            )}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="password">
            Kata Sandi
          </label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Lock size={20} className="text-gray-400" />
            </div>
            <input
              id="password"
              className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              required
              disabled={isLoading || !isCaptchaValid}
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading || !isCaptchaValid}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {fieldErrors.password && (
            <p id="password-error" className="text-red-500 text-xs mt-1">
              {fieldErrors.password}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              type="checkbox"
              className="h-4 w-4 text-yellow-500 focus:ring-yellow-400 border-gray-300 rounded"
              checked={showPassword}
              onChange={() => setShowPassword(!showPassword)}
              disabled={isLoading || !isCaptchaValid}
            />
            <span className="ml-2 text-sm text-gray-600">Tampilkan kata sandi</span>
          </div>
          <Link to="/forgot-password" className="text-sm text-yellow-600 hover:text-yellow-700">
            Lupa password?
          </Link>
        </div>
        <motion.button
          type="submit"
          className={`w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 ${
            isLoading || !isCaptchaValid ? 'opacity-50 cursor-not-allowed' : ''
          }`}
          variants={buttonVariants}
          whileHover={!(isLoading || !isCaptchaValid) ? 'hover' : {}}
          whileTap={!(isLoading || !isCaptchaValid) ? 'tap' : {}}
          disabled={isLoading || !isCaptchaValid}
          aria-label="Masuk sebagai seller"
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <svg className="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" />
              </svg>
              Sedang Memproses...
            </span>
          ) : (
            'MASUK'
          )}
        </motion.button>
        <div className="text-center text-sm text-gray-600">
          Belum punya akun?{' '}
          <Link to="/register-seller" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Daftar
          </Link>{' '}
          atau{' '}
          <button
            onClick={handleUserRegisterClick}
            className="text-yellow-500 hover:text-yellow-600 font-medium underline"
            aria-label="Daftar sebagai pengguna biasa"
          >
            Daftar sebagai Pengguna Biasa
          </button>
        </div>
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center">
            <span className="px-3 bg-white text-sm text-gray-500">Atau masuk dengan</span>
          </div>
        </div>
        <GoogleSignInButton
          onSuccess={handleGoogleSuccess}
          onError={() => {
            setAlertConfig({
              icon: 'error',
              title: 'Login Gagal',
              text: 'Login Google gagal. Coba lagi.',
            });
            setError('Login Google gagal.');
          }}
        />
      </form>
    </FormAuth>
  );
};

export default Login;