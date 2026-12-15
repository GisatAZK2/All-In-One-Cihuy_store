import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { handleGoogleLogin } from '../../utils/Auth/AuthGoogleUtils';

export const useAuth = ({ setError, setIsLoading, setIsOtpSent, setFormData, setAlertConfig }) => {
  const [isButtonLoading, setIsButtonLoading] = useState(false);
  const navigate = useNavigate();

  return {
    isButtonLoading,
    handleGoogleLogin: (credentialResponse) =>
      handleGoogleLogin({
        credentialResponse,
        setIsButtonLoading,
        setIsLoading,
        setError,
        setIsOtpSent,
        setFormData,
        setAlertConfig,
        navigate,
      }),
  };
};