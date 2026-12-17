import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { validateForm, handleSubmit } from '../../utils/Auth/AuthResetPassUtils';

// Custom hook to manage reset password state and logic
export const useResetPassword = () => {
  // Get email from URL search params
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email');

  // Initialize navigation
  const navigate = useNavigate();

  // State for new password
  const [newPassword, setNewPassword] = useState('');

  // State for confirm password
  const [confirmPassword, setConfirmPassword] = useState('');

  // State for error messages
  const [error, setError] = useState('');

  // State for loading status
  const [isLoading, setIsLoading] = useState(false);

  // State for password visibility
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // State for password strength
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: 'Masukkan kata sandi' });

  return {
    email,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    setError,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    passwordStrength,
    setPasswordStrength,
    validateForm: ({ newPassword, confirmPassword }) =>
      validateForm({ newPassword, confirmPassword, setError }),
    handleSubmit: (e) =>
      handleSubmit({
        e,
        email,
        newPassword,
        confirmPassword,
        setError,
        setIsLoading,
        navigate,
      }),
  };
};
