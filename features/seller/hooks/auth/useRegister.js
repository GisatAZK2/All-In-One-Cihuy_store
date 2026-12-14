import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFetchLocationData, startCamera, captureImage } from '../../utils/RegisterUtils';
import { getBankCodes } from '../../api/FinanceGet';

const useRegister = () => {
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    businessName: '',
    phone: '',
    storeName: '',
    storeAddress: '',
    provinsi_id: '',
    kota_id: '',
    kecamatan_id: '',
    kelurahan_id: '',
    latitude: '',
    longitude: '',
    is_delivery_available: true,
    delivery_fee: '',
    storeImage: null,
    password: '',
    confirmPassword: '',
    pin: '',
    bankCode: '',
    accountHolderName: '',
    accountNumber: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  // Updated to match FormAuth's expected structure
  const [alertConfig, setAlertConfig] = useState({
    icon: '', // 'success', 'error', or 'info'
    title: '',
    text: '',
    willClose: null,
  });
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [bankCodes, setBankCodes] = useState([]);
  const [bankCodesLoading, setBankCodesLoading] = useState(false);
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [showImageSourceOptions, setShowImageSourceOptions] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    const storedToken = localStorage.getItem('captchaToken');
    const storedTimestamp = localStorage.getItem('captchaTimestamp');
    const currentTime = Date.now();
    const expiryTime = 300000; // 5 minutes

    if (storedToken && storedTimestamp) {
      const tokenAge = currentTime - parseInt(storedTimestamp, 10);
      if (tokenAge < expiryTime) {
        setIsCaptchaValid(true);
      } else {
        localStorage.removeItem('captchaToken');
        localStorage.removeItem('captchaTimestamp');
        setIsCaptchaValid(false);
      }
    } else {
      setIsCaptchaValid(false);
    }
  }, []);

  useEffect(() => {
    const fetchBankCodes = async () => {
      setBankCodesLoading(true);
      try {
        const response = await getBankCodes();
        if (Array.isArray(response)) {
          const formattedBanks = response.map((bank) => ({
            value: bank.value,
            label: bank.label,
            logo: bank.logo || '/images/fallback-placeholder.png',
          }));
          setBankCodes(formattedBanks);
        } else {
          throw new Error('Invalid bank data format: Expected a flat array of bank objects');
        }
      } catch (err) {
        setError(`Gagal memuat data bank: ${err.message || 'Terjadi kesalahan saat memuat data bank'}`);
        setAlertConfig({
          icon: 'error',
          title: 'Error',
          text: `Gagal memuat data bank: ${err.message || 'Terjadi kesalahan'}`,
          willClose: () => setAlertConfig({ icon: '', title: '', text: '', willClose: null }),
        });
      } finally {
        setBankCodesLoading(false);
      }
    };
    fetchBankCodes();
  }, []);

  useEffect(() => {
    if (formData.storeImage instanceof File) {
      try {
        const previewUrl = URL.createObjectURL(formData.storeImage);
        setImagePreview(previewUrl);
        return () => URL.revokeObjectURL(previewUrl); // Cleanup
      } catch (err) {
        setError('Gagal memuat pratinjau gambar: ' + err.message);
        setAlertConfig({
          icon: 'error',
          title: 'Error',
          text: 'Gagal memuat pratinjau gambar.',
          willClose: () => setAlertConfig({ icon: '', title: '', text: '', willClose: null }),
        });
        setImagePreview(null);
      }
    } else {
      setImagePreview(null);
    }
  }, [formData.storeImage]);

  const { provinceOptions, regencyOptions, districtOptions, villageOptions } = useFetchLocationData({
    formData,
    setFormData,
    provinces,
    setProvinces,
    regencies,
    setRegencies,
    districts,
    setDistricts,
    villages,
    setVillages,
    setError,
    setAlertConfig,
    locationLoading,
    setLocationLoading,
  });

  const handleCaptchaChange = (token) => {
    setIsCaptchaValid(!!token);
    if (token) {
      localStorage.setItem('captchaToken', token);
      localStorage.setItem('captchaTimestamp', Date.now().toString());
    } else {
      localStorage.removeItem('captchaToken');
      localStorage.removeItem('captchaTimestamp');
    }
  };

  const handleDeliveryAvailabilityChange = (value) => {
    setFormData((prev) => ({
      ...prev,
      is_delivery_available: value,
      delivery_fee: value ? prev.delivery_fee : '0',
    }));
  };

  const handleUserRegisterClick = () => {
    window.open('https://cihuy.sytes.net/register', '_blank');
  };

  return {
    formData,
    setFormData,
    fieldErrors,
    setFieldErrors,
    error,
    setError,
    isLoading,
    setIsLoading,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    showPin,
    setShowPin,
    passwordStrength,
    setPasswordStrength,
    alertConfig,
    setAlertConfig,
    provinceOptions,
    regencyOptions,
    districtOptions,
    villageOptions,
    locationLoading,
    setLocationLoading,
    bankCodes,
    bankCodesLoading,
    showImageSourceOptions,
    setShowImageSourceOptions,
    imagePreview,
    fileInputRef,
    videoRef,
    canvasRef,
    navigate,
    handleDeliveryAvailabilityChange,
    handleUserRegisterClick,
    startCamera: () => startCamera({ videoRef, setError, setShowImageSourceOptions, setAlertConfig }),
    captureImage: () => captureImage({ videoRef, canvasRef, setFormData, setError, setAlertConfig }),
    isCaptchaValid,
    handleCaptchaChange,
  };
};

export default useRegister;