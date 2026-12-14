import { motion } from 'framer-motion';
import { FaEnvelope, FaEye, FaEyeSlash, FaKey, FaLock, FaSpinner, FaUser } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import RequiredPass from '../../Ui/RequiredPass';
import AuthGoogle from './AuthGoogle';
import FormAuth from '../../Ui/FormAuth';
import { useRegister } from '../../hooks/Auth/useAuthRegister';

const Register = () => {
  const {
    formData,
    setFormData,
    error,
    setError,
    isLoading,
    showPassword,
    setShowPassword,
    alertConfig,
    setAlertConfig,
    passwordStrength,
    setPasswordStrength,
    isUploading,
    fileInputRef,
    handleAvatarClick,
    setIsLoading,
    handleChange,
    handleRegister,
    setIsOtpSent,
    setIsGoogleOtp,
  } = useRegister();

  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  const avatarContainerVariants = {
    hover: {
      scale: 1.03,
      boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Selamat Datang"
      subtitle="PUSAT BERBELANJA ONLINE"
    >
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">DAFTAR</h2>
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
      <form className="space-y-6" onSubmit={handleRegister}>
        <div className="flex justify-center mb-4">
          <motion.div
            className="relative w-28 h-28 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 border-2 border-gray-200 shadow-md hover:shadow-lg transition-shadow duration-300 ease-in-out overflow-hidden"
            variants={avatarContainerVariants}
            whileHover={!isLoading && !isUploading ? 'hover' : {}}
            onClick={handleAvatarClick}
          >
            {formData.avatar ? (
              <img
                src={typeof formData.avatar === 'string' ? formData.avatar : URL.createObjectURL(formData.avatar)}
                alt="Avatar Preview"
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full">
                <svg
                  className="w-12 h-12 text-gray-500 hover:text-gray-700 transition-colors duration-200"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M12 11c2.21 0 4-1.79 4-4s-1.79-4-4-4zm0 2c-3.31 0-6 2.69-6 6v1h12v-1c0-3.31-2.69-6-6-6z"
                  />
                </svg>
                <span className="text-xs font-semibold text-gray-500 mt-1">Unggah Foto</span>
              </div>
            )}
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-200 bg-opacity-75">
                <svg
                  className="w-8 h-8 text-gray-600 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                  />
                </svg>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              name="avatar"
              ref={fileInputRef}
              onChange={handleChange}
              className="hidden"
              disabled={isLoading || isUploading}
            />
          </motion.div>
        </div>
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
          <label className="block text-sm font-medium text-gray-700 mb-1">Nama Pengguna</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaUser className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Nama Pengguna"
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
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
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Konfirmasi Kata Sandi</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Konfirmasi Kata Sandi"
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">PIN (Opsional, 4-6 digit)</label>
          <div className="relative input-icon">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaKey className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan PIN (4-6 digit)"
              type="text"
              name="pin"
              value={formData.pin}
              onChange={handleChange}
              maxLength={6}
              pattern="\d{4,6}"
              disabled={isLoading}
            />
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            className="h-4 w-4 text-yellow-500 focus:ring-yellow-400 border-gray-300 rounded"
            checked={showPassword}
            onChange={() => setShowPassword(!showPassword)}
            disabled={isLoading}
          />
          <span className="ml-2 text-sm text-gray-600">Tampilkan kata sandi dan PIN</span>
        </div>
        <motion.button
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 rounded-lg transition-colors duration-300 disabled:opacity-50"
          type="submit"
          variants={buttonVariants}
          whileHover={!isLoading && passwordStrength.score === 4 ? 'hover' : {}}
          whileTap={!isLoading && passwordStrength.score === 4 ? 'tap' : {}}
          disabled={isLoading || passwordStrength.score < 4}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <FaSpinner className="mr-2 animate-spin" aria-hidden="true" />
              Sedang Memproses...
            </span>
          ) : (
            'DAFTAR'
          )}
        </motion.button>
        <div className="text-center text-sm text-gray-600">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-yellow-500 hover:text-yellow-600 font-medium">
            Masuk
          </Link>
        </div>
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center">
            <span className="px-3 bg-white text-sm text-gray-500">Atau daftar dengan</span>
          </div>
        </div>
        <AuthGoogle
          setError={setError}
          setIsLoading={setIsLoading}
          setIsOtpSent={setIsOtpSent}
          setFormData={setFormData}
          setAlertConfig={setAlertConfig}
          isLoading={isLoading}
          setIsGoogleOtp={setIsGoogleOtp}
        />
      </form>
    </FormAuth>
  );
};

export default Register;
