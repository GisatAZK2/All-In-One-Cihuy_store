
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// API services
import { updateSellerProfile, getSellerProfile } from '../../api/AuthGet';
import { getProvinces, getRegencies, getDistricts, getVillages } from '../../api/WilayahGet';
import { getBankCodes } from '../../api/FinanceGet';

// UI utilities
import { showSuccess, showError } from '../../ui/SwetAlert';
import { translations } from '../../translations/EditProfileTranslate';
import { fetchSettings } from '../../utils/SettingUtils';

const useEditProfile = () => {
  // Form data state
  const [formData, setFormData] = useState({
    name: '',
    business_name: '',
    phone: '',
    store_name: '',
    store_address: '',
    provinsi: '',
    kabupaten: '',
    kecamatan: '',
    kelurahan: '',
    provinsi_id: '',
    kabupaten_id: '',
    kecamatan_id: '',
    kelurahan_id: '',
    latitude: '',
    longitude: '',
    is_delivery_available: false,
    delivery_fee: '',
    pin: '',
    bank_code: '',
    account_holder_name: '',
    account_number: '',
    store_image_url: null,
    captchaToken: '',
  });

  // UI and data states
  const [email, setEmail] = useState('');
  const [storeImageUrl, setStoreImageUrl] = useState('');
  const [isGoogleLogin, setIsGoogleLogin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [provinces, setProvinces] = useState<any[]>([]);
  const [regencies, setRegencies] = useState<any[]>([]);
  const [districts, setDistricts] = useState<any[]>([]);
  const [villages, setVillages] = useState<any[]>([]);
  const [bankCodes, setBankCodes] = useState<any[]>([]);
  const [bankCodesLoading, setBankCodesLoading] = useState(false);
  const [provinsiId, setProvinsiId] = useState('');
  const [kabupatenId, setKabupatenId] = useState('');
  const [kecamatanId, setKecamatanId] = useState('');
  const [regionLoading, setRegionLoading] = useState({
    provinces: false,
    regencies: false,
    districts: false,
    villages: false,
  });
  const [theme, setTheme] = useState('light');
  const [language, setLanguage] = useState('id');
  const [showPin, setShowPin] = useState(false);

  // Navigation and refs
  const navigate = useNavigate();
  const sellerId = localStorage.getItem('seller_id');
  const fileInputRef = useRef<any>(null);
  const pinInputRef = useRef<any>(null);

  // Load theme and language settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { settings } = await fetchSettings(); 
        setTheme(settings.theme || 'light');
        setLanguage(settings.language || 'id');
        document.documentElement.className = settings.theme || 'light';
      } catch (err) {
        console.error('Failed to load settings:', err);
        setTheme('light'); // Fallback to default theme
        setLanguage('id'); // Fallback to default language
        document.documentElement.className = 'light';
        showError(translations[language].errorMessage, translations[language].errorLoadSettings);
      }
    };
    loadSettings();
  }, [language]);

  // Fetch initial data: seller profile, provinces, and bank codes
  useEffect(() => {
    if (!sellerId) {
      showError(translations[language].errorMessage, translations[language].errorNoSellerId);
      navigate('/login');
      return;
    }

    const fetchInitialData = async () => {
      setLoading(true);
      try {
        // Fetch provinces
        setRegionLoading((prev) => ({ ...prev, provinces: true }));
        const provincesData = await getProvinces();
        setProvinces(provincesData || []);

        // Fetch seller profile
        const response = await getSellerProfile(sellerId);
        if (!response.seller) throw new Error('Seller not found');
        const seller = response.seller;

        // Set Google login status
        const isGoogle = localStorage.getItem('email') === seller.email && seller.store_image_url;
        setIsGoogleLogin(isGoogle);
        setEmail(seller.email || '');
        setStoreImageUrl(seller.store_image_url || '');

        // Resolve region IDs
        let provinsiId = '';
        let kabupatenId = '';
        let kecamatanId = '';
        let kelurahanId = '';

        if (seller.provinsi) {
          const selectedProvince = provincesData.find(
            (prov) => prov.name.toUpperCase() === seller.provinsi.toUpperCase()
          );
          provinsiId = selectedProvince?.id || '';
        }

        if (provinsiId && seller.kabupaten) {
          setRegionLoading((prev) => ({ ...prev, regencies: true }));
          const regenciesData = await getRegencies(provinsiId);
          setRegencies(regenciesData || []);
          const selectedRegency = regenciesData.find(
            (reg) => reg.name.toUpperCase() === seller.kabupaten.toUpperCase()
          );
          kabupatenId = selectedRegency?.id || '';
        }

        if (kabupatenId && seller.kecamatan) {
          setRegionLoading((prev) => ({ ...prev, districts: true }));
          const districtsData = await getDistricts(kabupatenId);
          setDistricts(districtsData || []);
          const selectedDistrict = districtsData.find(
            (dist) => dist.name.toUpperCase() === seller.kecamatan.toUpperCase()
          );
          kecamatanId = selectedDistrict?.id || '';
        }

        if (kecamatanId && seller.kelurahan) {
          setRegionLoading((prev) => ({ ...prev, villages: true }));
          const villagesData = await getVillages(kecamatanId);
          setVillages(villagesData || []);
          const selectedVillage = villagesData.find(
            (vil) => vil.name.toUpperCase() === seller.kelurahan.toUpperCase()
          );
          kelurahanId = selectedVillage?.id || '';
        }

        // Update region IDs
        setProvinsiId(provinsiId);
        setKabupatenId(kabupatenId);
        setKecamatanId(kecamatanId);

        // Update form data
        setFormData((prev) => ({
          ...prev,
          name: seller.name || '',
          business_name: seller.business_name || '',
          phone: seller.phone || '',
          store_name: seller.store_name || '',
          store_address: seller.store_address || '',
          provinsi: seller.provinsi || '',
          kabupaten: seller.kabupaten || '',
          kecamatan: seller.kecamatan || '',
          kelurahan: seller.kelurahan || '',
          provinsi_id: provinsiId,
          kabupaten_id: kabupatenId,
          kecamatan_id: kecamatanId,
          kelurahan_id: kelurahanId,
          latitude: seller.latitude?.toString() || '',
          longitude: seller.longitude?.toString() || '',
          is_delivery_available: seller.is_delivery_available ?? false,
          delivery_fee: seller.delivery_fee?.toString() || '',
          pin: seller.pin || '',
          bank_code: seller.bank_info?.bank_code || '',
          account_holder_name: seller.bank_info?.account_holder_name || '',
          account_number: seller.bank_info?.account_number || '',
          store_image_url: null,
        }));

        // Fetch bank codes
        setBankCodesLoading(true);
        const banks = await getBankCodes();
        setBankCodes(banks || []);
      } catch (err) {
        console.error('Failed to load initial data:', err);
        showError(translations[language].errorMessage, translations[language].errorLoadProfile);
      } finally {
        setLoading(false);
        setRegionLoading({ provinces: false, regencies: false, districts: false, villages: false });
        setBankCodesLoading(false);
      }
    };

    fetchInitialData();
  }, [sellerId, navigate, language]);

  // Fetch regencies when province changes
  useEffect(() => {
    const fetchRegencies = async () => {
      if (!provinsiId) return;
      setRegionLoading((prev) => ({ ...prev, regencies: true }));
      try {
        const response = await getRegencies(provinsiId);
        setRegencies(response || []);
        if (!response.some((reg) => reg.id === formData.kabupaten_id)) {
          setKabupatenId('');
          setDistricts([]);
          setKecamatanId('');
          setVillages([]);
          setFormData((prev) => ({
            ...prev,
            kabupaten: '',
            kecamatan: '',
            kelurahan: '',
            kabupaten_id: '',
            kecamatan_id: '',
            kelurahan_id: '',
          }));
        }
      } catch (err) {
        showError(translations[language].errorMessage, translations[language].errorLoadRegencies);
      } finally {
        setRegionLoading((prev) => ({ ...prev, regencies: false }));
      }
    };
    fetchRegencies();
  }, [provinsiId, formData.kabupaten_id, language]);

  // Fetch districts when regency changes
  useEffect(() => {
    const fetchDistricts = async () => {
      if (!kabupatenId) return;
      setRegionLoading((prev) => ({ ...prev, districts: true }));
      try {
        const response = await getDistricts(kabupatenId);
        setDistricts(response || []);
        if (!response.some((dist) => dist.id === formData.kecamatan_id)) {
          setKecamatanId('');
          setVillages([]);
          setFormData((prev) => ({
            ...prev,
            kecamatan: '',
            kelurahan: '',
            kecamatan_id: '',
            kelurahan_id: '',
          }));
        }
      } catch (err) {
        showError(translations[language].errorMessage, translations[language].errorLoadDistricts);
      } finally {
        setRegionLoading((prev) => ({ ...prev, districts: false }));
      }
    };
    fetchDistricts();
  }, [kabupatenId, formData.kecamatan_id, language]);

  // Fetch villages when district changes
  useEffect(() => {
    const fetchVillages = async () => {
      if (!kecamatanId) return;
      setRegionLoading((prev) => ({ ...prev, villages: true }));
      try {
        const response = await getVillages(kecamatanId);
        setVillages(response || []);
        if (!response.some((vil) => vil.id === formData.kelurahan_id)) {
          setFormData((prev) => ({ ...prev, kelurahan: '', kelurahan_id: '' }));
        }
      } catch (err) {
        showError(translations[language].errorMessage, translations[language].errorLoadVillages);
      } finally {
        setRegionLoading((prev) => ({ ...prev, villages: false }));
      }
    };
    fetchVillages();
  }, [kecamatanId, formData.kecamatan_id, language]);

  // Clean up blob URLs on unmount
  useEffect(() => {
    return () => {
      if (storeImageUrl && storeImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(storeImageUrl);
      }
    };
  }, [storeImageUrl]);

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, files, type, checked } = e.target;
    if (name === 'pin') return; // Prevent direct PIN editing

    if (name === 'store_image_url' && files?.[0]) {
      const file = files[0];
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        showError(translations[language].errorMessage, translations[language].errorInvalidImageFormat);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showError(translations[language].errorMessage, translations[language].errorImageSize);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (!file.name.match(/\.(jpg|jpeg|png)$/i)) {
        showError(translations[language].errorMessage, translations[language].errorInvalidImageName);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (storeImageUrl && storeImageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(storeImageUrl);
      }
      setStoreImageUrl(URL.createObjectURL(file));
      setFormData((prev) => ({ ...prev, store_image_url: file }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }

    // Update region IDs based on selection
    if (name === 'provinsi') {
      const selectedProvince = provinces.find((prov) => prov.name === value);
      setProvinsiId(selectedProvince?.id || '');
      setFormData((prev) => ({ ...prev, provinsi_id: selectedProvince?.id || '' }));
    } else if (name === 'kabupaten') {
      const selectedRegency = regencies.find((reg) => reg.name === value);
      setKabupatenId(selectedRegency?.id || '');
      setFormData((prev) => ({ ...prev, kabupaten_id: selectedRegency?.id || '' }));
    } else if (name === 'kecamatan') {
      const selectedDistrict = districts.find((dist) => dist.name === value);
      setKecamatanId(selectedDistrict?.id || '');
      setFormData((prev) => ({ ...prev, kecamatan_id: selectedDistrict?.id || '' }));
    } else if (name === 'kelurahan') {
      const selectedVillage = villages.find((vil) => vil.name === value);
      setFormData((prev) => ({ ...prev, kelurahan_id: selectedVillage?.id || '' }));
    }
  };

  // Handle CAPTCHA token change
  const handleCaptchaChange = (token) => {
    setFormData((prev) => ({ ...prev, captchaToken: token }));
  };

  // Trigger file input click for image upload
  const handleImageClick = () => {
    if (!loading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle image load error
  const handleImageError = (e) => {
    e.currentTarget.src = '/images/fallback-placeholder.png';
  };

  // Toggle PIN visibility
  const togglePinVisibility = () => {
    setShowPin(!showPin);
  };

  // Navigate to finance page on PIN click
  const handlePinClick = () => {
    navigate('/finance');
  };

  // Validate form data
  const validateForm = () => {
    if (!formData.name.trim()) {
      showError(translations[language].errorMessage, translations[language].errorEmptyOwnerName);
      return false;
    }
    if (!formData.business_name.trim()) {
      showError(translations[language].errorMessage, translations[language].errorEmptyBusinessName);
      return false;
    }
    if (!formData.phone.trim() || !/^\d{10,13}$/.test(formData.phone)) {
      showError(translations[language].errorMessage, translations[language].errorInvalidPhone);
      return false;
    }
    if (!formData.store_name.trim()) {
      showError(translations[language].errorMessage, translations[language].errorEmptyStoreName);
      return false;
    }
    if (!formData.store_address.trim()) {
      showError(translations[language].errorMessage, translations[language].errorEmptyStoreAddress);
      return false;
    }
    if (!formData.provinsi_id || !formData.kabupaten_id || !formData.kecamatan_id || !formData.kelurahan_id) {
      showError(translations[language].errorMessage, translations[language].errorLocationRequired);
      return false;
    }
    const latitude = parseFloat(formData.latitude);
    if (!formData.latitude || isNaN(latitude) || latitude < -90 || latitude > 90) {
      showError(translations[language].errorMessage, translations[language].errorInvalidLatitude);
      return false;
    }
    const longitude = parseFloat(formData.longitude);
    if (!formData.longitude || isNaN(longitude) || longitude < -180 || longitude > 180) {
      showError(translations[language].errorMessage, translations[language].errorInvalidLongitude);
      return false;
    }
    if (formData.is_delivery_available) {
      const deliveryFee = parseInt(formData.delivery_fee);
      if (!formData.delivery_fee || isNaN(deliveryFee) || deliveryFee < 0) {
        showError(translations[language].errorMessage, translations[language].errorInvalidDeliveryFee);
        return false;
      }
    }
    if (formData.pin && !/^\d{4,6}$/.test(formData.pin)) {
      showError(translations[language].errorMessage, translations[language].errorInvalidPin);
      return false;
    }
    const bankFields = [formData.bank_code, formData.account_holder_name, formData.account_number];
    const hasSomeBankData = bankFields.some((field) => field.trim());
    if (hasSomeBankData && !bankFields.every((field) => field.trim())) {
      showError(translations[language].errorMessage, translations[language].errorIncompleteBankData);
      return false;
    }
    if (formData.store_image_url && !(formData.store_image_url instanceof File)) {
      showError(translations[language].errorMessage, translations[language].errorInvalidImage);
      return false;
    }
    if (formData.store_image_url) {
      if (!['image/jpeg', 'image/png'].includes(formData.store_image_url.type)) {
        showError(translations[language].errorMessage, translations[language].errorInvalidImageFormat);
        return false;
      }
      if (formData.store_image_url.size > 5 * 1024 * 1024) {
        showError(translations[language].errorMessage, translations[language].errorImageSize);
        return false;
      }
    }
    if (!formData.captchaToken) {
      showError(translations[language].errorMessage, translations[language].errorCaptcha);
      return false;
    }
    return true;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (!sellerId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sellerId)) {
      showError(translations[language].errorMessage, translations[language].errorInvalidSellerId);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = new FormData();
      data.append('name', formData.name);
      data.append('business_name', formData.business_name);
      data.append('phone', formData.phone);
      data.append('store_name', formData.store_name);
      data.append('store_address', formData.store_address);
      data.append('provinsi', formData.provinsi);
      data.append('kabupaten', formData.kabupaten);
      data.append('kecamatan', formData.kecamatan);
      data.append('kelurahan', formData.kelurahan);
      data.append('provinsi_id', formData.provinsi_id);
      data.append('kabupaten_id', formData.kabupaten_id);
      data.append('kecamatan_id', formData.kecamatan_id);
      data.append('kelurahan_id', formData.kelurahan_id);
      data.append('latitude', formData.latitude);
      data.append('longitude', formData.longitude);
      data.append('is_delivery_available', formData.is_delivery_available.toString());
      if (formData.is_delivery_available && formData.delivery_fee) {
        data.append('delivery_fee', formData.delivery_fee);
      }
      const bankFields = [formData.bank_code, formData.account_holder_name, formData.account_number];
      if (bankFields.every((field) => field.trim())) {
        data.append('bank_code', formData.bank_code);
        data.append('account_holder_name', formData.account_holder_name);
        data.append('account_number', formData.account_number);
      }
      if (formData.pin) data.append('pin', formData.pin);
      data.append('role', 'seller');
      data.append('captchaToken', formData.captchaToken);
      if (formData.store_image_url instanceof File) {
        data.append('store_image_url', formData.store_image_url);
      }

      const response = await updateSellerProfile(sellerId, data);

      if (response.data && response.data.store_image_url) {
        setStoreImageUrl(`${response.data.store_image_url}?t=${Date.now()}`);
      }
      showSuccess(translations[language].successMessage, translations[language].successDescription, () => navigate('/dashboard'));
    } catch (err) {
      showError(translations[language].errorMessage, err.response?.data?.error || translations[language].errorUpdateFailed);
      setError(err.response?.data?.error || translations[language].errorUpdateFailed);
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return {
    formData,
    email,
    storeImageUrl,
    isGoogleLogin,
    error,
    loading,
    provinces,
    regencies,
    districts,
    villages,
    bankCodes,
    bankCodesLoading,
    provinsiId,
    kabupatenId,
    kecamatanId,
    regionLoading,
    theme,
    language,
    showPin,
    sellerId,
    fileInputRef,
    pinInputRef,
    setFormData,
    setStoreImageUrl,
    handleInputChange,
    handleCaptchaChange,
    handleImageClick,
    handleImageError,
    togglePinVisibility,
    handlePinClick,
    handleSubmit,
  };
};

export default useEditProfile;