import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { handleRegister, validateForm } from '../../utils/Auth/AuthRegisterUtils';

export const useRegister = () => {
  const navigate = useNavigate();

  // Buyer registration only creates the account; wallet settings are configured later.
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    avatar: null,
  });

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [alertConfig, setAlertConfig] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  const [isUploading, setIsUploading] = useState(false);
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isGoogleOtp, setIsGoogleOtp] = useState(false);

  const fileInputRef = useRef(null);

  const handleAvatarClick = () => {
    fileInputRef.current.click();
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'avatar') {
      setIsUploading(true);
      setTimeout(() => {
        setFormData((prev) => ({ ...prev, avatar: files[0] }));
        setIsUploading(false);
      }, 500);
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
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
    showConfirmPassword,
    setShowConfirmPassword,
    alertConfig,
    setAlertConfig,
    passwordStrength,
    setPasswordStrength,
    isUploading,
    setIsUploading,
    fileInputRef,
    isOtpSent,
    setIsOtpSent,
    isGoogleOtp,
    setIsGoogleOtp,
    handleAvatarClick,
    handleChange,
    validateForm: ({ username, email, password, confirmPassword }) =>
      validateForm({ username, email, password, confirmPassword, setError }),
    handleRegister: (e) =>
      handleRegister({
        e,
        formData,
        setError,
        setIsLoading,
        setAlertConfig,
        navigate,
      }),
  };
};
