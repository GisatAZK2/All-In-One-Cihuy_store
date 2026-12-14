import { motion } from 'framer-motion';
import { FaEnvelope, FaKey, FaSpinner } from 'react-icons/fa';
import FormAuth from '../../Ui/FormAuth';
import { useVerifyAccount } from '../../hooks/Auth/useAuthVerifyAccount';

// VerifyAccount component for OTP verification
const VerifyAccount = () => {
  // Initialize state and handlers from custom hook
  const { formData, error, isLoading, alertConfig, setAlertConfig, handleChange, handleVerify } =
    useVerifyAccount();

  // Define animation variants for button
  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Verifikasi Akun"
      subtitle="Masukkan kode OTP yang dikirim ke email Anda"
    >
      {/* Page title */}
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
      {/* OTP verification form */}
      <form className="space-y-6" onSubmit={handleVerify}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <div className="relative input-icon">
            {/* Email icon */}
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
              disabled
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Kode OTP</label>
          <div className="relative input-icon">
            {/* OTP icon */}
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FaKey className="text-gray-400" aria-hidden="true" />
            </div>
            <input
              className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
              placeholder="Masukkan Kode OTP"
              type="text"
              name="otp"
              value={formData.otp}
              onChange={handleChange}
              required
              disabled={isLoading}
            />
          </div>
        </div>
        {/* Submit button */}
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
            'VERIFIKASI'
          )}
        </motion.button>
      </form>
    </FormAuth>
  );
};

export default VerifyAccount;
