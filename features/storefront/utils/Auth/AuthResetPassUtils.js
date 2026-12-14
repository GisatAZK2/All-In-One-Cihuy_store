import { resetPassword } from '../../api/AuthGet';
import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

// Initialize SweetAlert2 with React content
const MySwal = withReactContent(Swal);

// Validate password reset form inputs
const validateForm = ({ newPassword, confirmPassword, passwordStrength, setError }) => {
  if (!newPassword || !confirmPassword) {
    setError('Masukkan kata sandi baru dan konfirmasi kata sandi.');
    MySwal.fire({
      icon: 'warning',
      title: 'Peringatan',
      text: 'Masukkan kata sandi baru dan konfirmasi kata sandi.',
      confirmButtonText: 'OK',
    });
    return false;
  }
  if (newPassword !== confirmPassword) {
    setError('Kata sandi dan konfirmasi kata sandi tidak cocok.');
    MySwal.fire({
      icon: 'warning',
      title: 'Peringatan',
      text: 'Kata sandi dan konfirmasi kata sandi tidak cocok.',
      confirmButtonText: 'OK',
    });
    return false;
  }
  if (passwordStrength.score < 4) {
    setError('Kata sandi harus kuat (hijau) untuk melanjutkan.');
    MySwal.fire({
      icon: 'warning',
      title: 'Peringatan',
      text: 'Kata sandi harus kuat (hijau) untuk melanjutkan.',
      confirmButtonText: 'OK',
    });
    return false;
  }
  return true;
};

// Handle password reset submission
const handleSubmit = async ({ e, email, newPassword, passwordStrength, setError, setIsLoading, navigate }) => {
  e.preventDefault();
  setError('');

  // Validate form before proceeding
  if (!validateForm({ newPassword, confirmPassword: newPassword, passwordStrength, setError })) {
    return;
  }

  setIsLoading(true);

  try {
    // Perform password reset API call
    await resetPassword(email, newPassword);
    // Show success alert and navigate to login
    MySwal.fire({
      icon: 'success',
      title: 'Berhasil!',
      text: 'Kata sandi telah direset. Silakan login dengan kata sandi baru.',
      confirmButtonText: 'OK',
      timer: 2000,
      timerProgressBar: true,
      willClose: () => navigate('/login'),
    });
  } catch (err) {
    // Handle errors
    const errorMessage = err.error || 'Gagal mereset kata sandi. Coba lagi.';
    setError(errorMessage);
    MySwal.fire({
      icon: 'error',
      title: 'Gagal',
      text: errorMessage,
      confirmButtonText: 'Coba Lagi',
    });
  } finally {
    setIsLoading(false);
  }
};

export { validateForm, handleSubmit };