import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { handleVerify } from '../../utils/Auth/AuthVerifyAccountUtils';

// Custom hook to manage OTP verification state and logic
export const useVerifyAccount = () => {
  // Initialize navigation
  const navigate = useNavigate();

  // State for form data
  const [formData, setFormData] = useState({
    email: localStorage.getItem('email') || '',
    otp: '',
  });

  // State for error messages
  const [error, setError] = useState('');

  // State for loading status
  const [isLoading, setIsLoading] = useState(false);

  // State for alert configuration
  const [alertConfig, setAlertConfig] = useState(null);

  // Retrieve Google OTP flag from localStorage
  const isGoogleOtp = localStorage.getItem('isGoogleOtp') === 'true';

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return {
    formData,
    error,
    isLoading,
    alertConfig,
    setAlertConfig,
    handleChange,
    handleVerify: (e) =>
      handleVerify({
        e,
        email: formData.email,
        otp: formData.otp,
        isGoogleOtp,
        setError,
        setIsLoading,
        setAlertConfig,
        navigate,
      }),
  };
};