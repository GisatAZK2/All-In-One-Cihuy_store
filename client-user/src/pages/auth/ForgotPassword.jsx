
import { forgotPassword } from '../../api/AuthGet';

const ForgotPassword = ({ email, setError, setAlertConfig, isLoading, setIsLoading }) => {

  // Handle forgot password
  const handleForgotPassword = async () => {
    if (!email) {
      setError('Masukkan email terlebih dahulu.');
      setAlertConfig({
        icon: 'warning',
        title: 'Peringatan',
        text: 'Masukkan email terlebih dahulu.',
        confirmButtonText: 'OK',
      });
      return;
    }

    setIsLoading(true);

    // Send Pw reset link
    try {
      const resetLink = `https://cihuy-store-projek-production.up.railway.app/reset-password?email=${encodeURIComponent(email)}`;
      await forgotPassword(email, resetLink);
      setAlertConfig({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Link reset password telah dikirim ke email Anda.',
        confirmButtonText: 'OK',
      });
    } catch (err) {
      const errorMessage = err.error || (err.message?.includes('ERR_CONNECTION_REFUSED') ? 'Tidak dapat terhubung ke server. Pastikan backend aktif di http://localhost:4000.' : 'Gagal mengirim link reset password.');
      setError(errorMessage);
      setAlertConfig({
        icon: 'error',
        title: 'Gagal',
        text: errorMessage,
        confirmButtonText: 'Coba Lagi',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Render button
  return (
    <button
      type="button"
      className="underline hover:text-gray-900"
      onClick={handleForgotPassword}
      disabled={isLoading}
    >
      Lupa Password?
    </button>
  );
};

export default ForgotPassword;
