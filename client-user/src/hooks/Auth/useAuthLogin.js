import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { handleLogin, validateForm } from '../../utils/Auth/AuthLoginUtils';

// Custom hook to manage login state and logic
export const useLogin = () => {
  // Initialize navigation
  const navigate = useNavigate();

  // State for form data
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  // State for error messages
  const [error, setError] = useState('');

  // State for loading status
  const [isLoading, setIsLoading] = useState(false);

  // State for password visibility
  const [showPassword, setShowPassword] = useState(false);

  // State for alert configuration
  const [alertConfig, setAlertConfig] = useState(null);

  // State for password strength
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });

  // State for reCAPTCHA visibility
  const [showCaptcha, setShowCaptcha] = useState(false);

  // State for reCAPTCHA token
  const [captchaToken, setCaptchaToken] = useState(null);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return {
    formData,
    setFormData,
    error,
    setError,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    alertConfig,
    setAlertConfig,
    passwordStrength,
    setPasswordStrength,
    showCaptcha,
    setShowCaptcha,
    captchaToken,
    setCaptchaToken,
    handleChange,
    validateForm: ({ email, password, captchaToken }) =>
      validateForm({ email, password, captchaToken, setError, setShowCaptcha }),
    handleLogin: (e) =>
      handleLogin({
        e,
        formData,
        captchaToken,
        setError,
        setIsLoading,
        setShowCaptcha,
        setAlertConfig,
        navigate,
      }),
  };
};