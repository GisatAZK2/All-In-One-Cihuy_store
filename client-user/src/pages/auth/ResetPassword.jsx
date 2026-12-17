import { motion } from 'framer-motion';
import { FaEnvelope, FaEye, FaEyeSlash, FaLock, FaSpinner } from 'react-icons/fa';
import RequiredPass from '../../Ui/RequiredPass';
import FormAuth from '../../Ui/FormAuth';
import { useResetPassword } from '../../hooks/Auth/useAuthResetPass';

// ResetPassword component for resetting user password
const ResetPassword = () => {
  // Initialize state and handlers from custom hook
  const {
    email,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    isLoading,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    passwordStrength,
    setPasswordStrength,
    handleSubmit,
  } = useResetPassword();

  // Define animation variants for button
  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  return (
    <FormAuth
      alertConfig={null}
      setAlertConfig={() => { }}
      title="Reset Kata Sandi"
      subtitle="Masukkan kata sandi baru untuk akun Anda"
    >
      {/* Page title */}
      <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">Reset Kata Sandi</h2>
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
            {/* Email icon */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaEnvelope className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg cursor-not-allowed"
              type="email"
              value={email || ''}
              disabled
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kata Sandi Baru</label>
          <div className="relative input-icon">
            {/* Password icon */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kata Sandi Baru"
              type={showPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isLoading}
            />
            {/* Toggle password visibility */}
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              aria-pressed={showPassword}
            >
              {showPassword ? <FaEyeSlash className="text-gray-400" aria-hidden="true" /> : <FaEye className="text-gray-400" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {/* Password strength indicator */}
        <RequiredPass password={newPassword} onStrengthChange={setPasswordStrength} />
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Konfirmasi Kata Sandi</label>
          <div className="relative input-icon">
            {/* Confirm password icon */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaLock className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Konfirmasi Kata Sandi"
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={isLoading}
              aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
              aria-pressed={showConfirmPassword}
            >
              {showConfirmPassword ? <FaEyeSlash className="text-gray-400" aria-hidden="true" /> : <FaEye className="text-gray-400" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {/* Submit button */}
        <motion.button
          className="w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-[8px] transition-colors disabled:opacity-50 cursor-pointer"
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
            'RESET KATA SANDI'
          )}
        </motion.button>
      </form>
    </FormAuth>
  );
};

export default ResetPassword;
