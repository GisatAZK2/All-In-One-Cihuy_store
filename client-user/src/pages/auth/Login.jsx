import { motion } from 'framer-motion';
import { FaEnvelope, FaEye, FaEyeSlash, FaLock, FaSpinner } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import RequiredPass from '../../Ui/RequiredPass';
import AuthGoogle from './AuthGoogle';
import ReCaptcha from '../../Ui/ReCaptcha';
import ForgotPassword from './ForgotPassword';
import FormAuth from '../../Ui/FormAuth';
import { useLogin } from '../../hooks/Auth/useAuthLogin';

const RECAPTCHA_SITE_KEY = ((import.meta.env.VITE_RECAPTCHA_SITE_KEY || import.meta.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY) || '');

const Login = () => {
  const {
    formData,
    error,
    setError,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    alertConfig,
    setAlertConfig,
    setPasswordStrength,
    setCaptchaToken,
    handleChange,
    handleLogin,
  } = useLogin();

  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Selamat Datang"
      subtitle="PUSAT BERBELANJA ONLINE"
    >
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">MASUK</h2>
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
      <form className="space-y-6" onSubmit={handleLogin}>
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
              value={formData.email}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kata Sandi</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            >
              {showPassword ? <FaEyeSlash className="text-gray-400" aria-hidden="true" /> : <FaEye className="text-gray-400" aria-hidden="true" />}
            </button>
          </div>
        </div>
        <RequiredPass password={formData.password} onStrengthChange={setPasswordStrength} />
        <ReCaptcha sitekey={RECAPTCHA_SITE_KEY} onCaptchaChange={setCaptchaToken} />
        <div className="flex items-center">
          <input
            type="checkbox"
            className="h-4 w-4 text-yellow-500 focus:ring-yellow-400 border-gray-300 rounded"
            checked={showPassword}
            onChange={() => setShowPassword(!showPassword)}
            disabled={isLoading}
          />
          <span className="ml-2 text-sm text-gray-600">Tampilkan kata sandi</span>
        </div>
        <div className="text-center text-sm text-gray-600">
          <ForgotPassword
            email={formData.email}
            setError={setError}
            setAlertConfig={setAlertConfig}
            isLoading={isLoading}
            setIsLoading={setIsLoading}
          />
        </div>
        <motion.button
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 disabled:opacity-50"
          type="submit"
          variants={buttonVariants}
          whileHover={!isLoading ? 'hover' : {}}
          whileTap={!isLoading ? 'tap' : {}}
          disabled={isLoading}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
              Sedang Memproses...
            </span>
          ) : (
            'MASUK'
          )}
        </motion.button>
        <div className="text-center text-sm text-gray-600">
          Belum punya akun?{' '}
          <Link to="/register" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Daftar
          </Link>
        </div>
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center">
            <span className="px-3 bg-white text-sm text-gray-500">Atau masuk dengan</span>
          </div>
        </div>
        <AuthGoogle
          setError={setError}
          setIsLoading={setIsLoading}
          setAlertConfig={setAlertConfig}
          isLoading={isLoading}
        />
      </form>
    </FormAuth>
  );
};

export default Login;
