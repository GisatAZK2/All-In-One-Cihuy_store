import { motion } from 'framer-motion';
import { GoogleSignInButton } from '@/components/google-auth';
import { useAuth } from '../../hooks/Auth/useAuthGoogle';

const AuthGoogle = ({ setError, setIsLoading, setIsOtpSent, setFormData, setAlertConfig, isLoading }) => {
  const { isButtonLoading, handleGoogleLogin } = useAuth({
    setError,
    setIsLoading,
    setIsOtpSent,
    setFormData,
    setAlertConfig,
  });

  const buttonVariants = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  const loaderVariants = {
    spin: {
      rotate: 360,
      transition: {
        rotate: { duration: 1, repeat: Infinity, ease: 'linear' },
      },
    },
  };

  return (
    <motion.div
      className={`flex justify-center items-center space-x-2 p-2 bg-white hover:bg-gray-100 text-black font-sans font-medium rounded-md shadow-sm transition-colors ${
        isLoading || isButtonLoading ? 'opacity-50 pointer-events-none' : ''
      }`}
      variants={buttonVariants}
      whileHover={!(isLoading || isButtonLoading) ? 'hover' : {}}
      whileTap={!(isLoading || isButtonLoading) ? 'tap' : {}}
    >
      {isButtonLoading ? (
        <motion.svg
          className="w-5 h-5 text-blue-500"
          variants={loaderVariants}
          animate="spin"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </motion.svg>
      ) : (
        <GoogleSignInButton
          onSuccess={handleGoogleLogin}
          onError={() => {
            setIsLoading(false);
            const errorMsg = 'Google login gagal. Silakan coba lagi.';
            setError(errorMsg);
            setAlertConfig({
              icon: 'error',
              title: 'Gagal Masuk',
              text: errorMsg,
              confirmButtonText: 'OK',
            });
          }}
          theme="outline"
          size="large"
          text="signin_with"
          shape="rectangular"
          logo_alignment="left"
        />
      )}
    </motion.div>
  );
};

export default AuthGoogle;