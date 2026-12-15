import { useEffect, useMemo } from 'react';
import { debounce } from 'lodash';
import Swal from 'sweetalert2';
import { registerSeller } from '../api/AuthGet';
import { getProvinces, getRegencies, getDistricts, getVillages } from '../api/WilayahGet';
import { showSuccess, showError } from '../ui/SwetAlert';

export const handleInputChange = (e, { setFormData, setFieldErrors, formData }) => {
  const { name, value, files } = e.target;
  setFormData((prev) => ({
    ...prev,
    [name]: files ? files[0] : value,
  }));

  setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  if (name === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    setFieldErrors((prev) => ({ ...prev, email: 'Email tidak valid.' }));
  } else if (name === 'phone' && value && !/^\d{10,13}$/.test(value)) {
    setFieldErrors((prev) => ({ ...prev, phone: 'Nomor telepon harus berupa angka dan antara 10-13 digit.' }));
  } else if (name === 'password' && value && value.length < 8) {
    setFieldErrors((prev) => ({ ...prev, password: 'Kata sandi harus minimal 8 karakter.' }));
  } else if (
    name === 'password' &&
    value &&
    !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(value)
  ) {
    setFieldErrors((prev) => ({
      ...prev,
      password: 'Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.',
    }));
  } else if (name === 'confirmPassword' && value !== formData.password) {
    setFieldErrors((prev) => ({ ...prev, confirmPassword: 'Kata sandi dan konfirmasi kata sandi tidak cocok.' }));
  } else if (name === 'name' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, name: 'Nama pemilik wajib diisi.' }));
  } else if (name === 'businessName' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, businessName: 'Nama bisnis wajib diisi.' }));
  } else if (name === 'storeName' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, storeName: 'Nama toko wajib diisi.' }));
  } else if (name === 'storeAddress' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, storeAddress: 'Alamat toko wajib diisi.' }));
  } else if (name === 'provinsi_id' && !value) {
    setFieldErrors((prev) => ({ ...prev, provinsi_id: 'Provinsi wajib dipilih.' }));
  } else if (name === 'kota_id' && !value) {
    setFieldErrors((prev) => ({ ...prev, kota_id: 'Kabupaten/Kota wajib dipilih.' }));
  } else if (name === 'kecamatan_id' && !value) {
    setFieldErrors((prev) => ({ ...prev, kecamatan_id: 'Kecamatan wajib dipilih.' }));
  } else if (name === 'kelurahan_id' && !value) {
    setFieldErrors((prev) => ({ ...prev, kelurahan_id: 'Kelurahan wajib dipilih.' }));
  } else if (name === 'latitude' && (isNaN(value) || value < -90 || value > 90)) {
    setFieldErrors((prev) => ({ ...prev, latitude: 'Latitude harus berupa angka antara -90 dan 90.' }));
  } else if (name === 'longitude' && (isNaN(value) || value < -180 || value > 180)) {
    setFieldErrors((prev) => ({ ...prev, longitude: 'Longitude harus berupa angka antara -180 dan 180.' }));
  } else if (name === 'delivery_fee' && formData.is_delivery_available && (isNaN(value) || value < 0)) {
    setFieldErrors((prev) => ({ ...prev, delivery_fee: 'Biaya pengiriman harus berupa angka non-negatif.' }));
  } else if (name === 'storeImage' && files && files[0] && !['image/jpeg', 'image/png'].includes(files[0].type)) {
    setFieldErrors((prev) => ({ ...prev, storeImage: 'Gambar toko harus berupa file JPEG atau PNG.' }));
  } else if (name === 'storeImage' && files && files[0] && files[0].size > 5 * 1024 * 1024) {
    setFieldErrors((prev) => ({ ...prev, storeImage: 'Gambar toko tidak boleh lebih besar dari 5MB.' }));
  } else if (name === 'pin' && value && !/^\d{4,6}$/.test(value)) {
    setFieldErrors((prev) => ({ ...prev, pin: 'PIN harus berupa 4-6 digit angka.' }));
  } else if (name === 'bankCode' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, bankCode: 'Kode bank wajib diisi.' }));
  } else if (name === 'accountHolderName' && !value.trim()) {
    setFieldErrors((prev) => ({ ...prev, accountHolderName: 'Nama pemilik rekening wajib diisi.' }));
  } else if (name === 'accountNumber' && value && !/^\d{8,20}$/.test(value)) {
    setFieldErrors((prev) => ({ ...prev, accountNumber: 'Nomor rekening harus berupa angka dan antara 8-20 digit.' }));
  }
};

export const handlePasswordStrengthChange = (strength, setPasswordStrength) => {
  setPasswordStrength(strength);
};

export const startCamera = async ({ videoRef, setError, setShowImageSourceOptions }: any) => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
    setShowImageSourceOptions(false);
  } catch (err) {
    setError('Gagal mengakses kamera. Silakan pilih file secara manual.');
    showError('Error', 'Gagal mengakses kamera. Silakan pilih file secara manual.');
  }
};

export const captureImage = ({ videoRef, canvasRef, setFormData, setError }: any) => {
  if (videoRef.current && canvasRef.current) {
    const context = canvasRef.current.getContext('2d');
    context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'store-image.jpg', { type: 'image/jpeg' });
        setFormData((prev) => ({ ...prev, storeImage: file }));
        const stream = videoRef.current.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      } else {
        setError('Gagal menangkap gambar dari kamera. Silakan coba lagi.');
        showError('Error', 'Gagal menangkap gambar dari kamera. Silakan coba lagi.');
      }
    }, 'image/jpeg');
  }
};

export const getLocationAndAddress = ({ setFormData, setError, setLocationLoading }) => {
  Swal.fire({
    icon: 'info',
    title: 'Akses Lokasi',
    text: 'Kami akan mengakses lokasi Anda untuk mengisi alamat dan koordinat secara otomatis. Izinkan akses lokasi di browser Anda.',
    showCancelButton: true,
    confirmButtonText: 'Izinkan',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#facc15',
    cancelButtonColor: '#d1d5db',
  }).then((result) => {
    if (result.isConfirmed) {
      if (!navigator.geolocation) {
        setError('Geolocation tidak didukung oleh browser Anda.');
        showError('Error', 'Geolocation tidak didukung oleh browser Anda.');
        return;
      }

      setLocationLoading(true);
      setError('');

      const getPosition = () =>
        new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0,
          });
        });

      getPosition()
        .then(async (position: any) => {
          const { latitude, longitude } = position.coords;
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
              {
                headers: {
                  'User-Agent': 'YourAppName/1.0 (your.email@example.com)',
                },
              }
            );
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            if (data.address) {
              const address = data.display_name || 'Alamat tidak ditemukan';
              setFormData((prev) => ({
                ...prev,
                storeAddress: address,
                latitude: latitude.toString(),
                longitude: longitude.toString(),
              }));
              showSuccess('Lokasi Berhasil Diambil', 'Alamat dan koordinat telah diisi secara otomatis.', {
                timer: 2000,
                timerProgressBar: true,
              });
            } else {
              throw new Error('Alamat tidak ditemukan untuk koordinat tersebut.');
            }
          } catch (err) {
            setError('Gagal mengambil data alamat. Silakan masukkan alamat secara manual.');
            showError('Error', 'Gagal mengambil data alamat. Silakan masukkan alamat secara manual.');
          } finally {
            setLocationLoading(false);
          }
        })
        .catch((err) => {
          let errorMessage = 'Gagal mendapatkan lokasi: ' + err.message;
          if (err.code === 1) {
            errorMessage = 'Akses lokasi ditolak. Silakan izinkan akses lokasi di pengaturan browser Anda.';
          } else if (err.code === 2) {
            errorMessage = 'Lokasi tidak tersedia. Pastikan GPS atau layanan lokasi diaktifkan.';
          } else if (err.code === 3) {
            errorMessage = 'Waktu habis untuk mengambil lokasi. Silakan coba lagi.';
          }
          setError(errorMessage);
          showError('Error', errorMessage);
          setLocationLoading(false);
        });
    }
  });
};

export const validateForm = (formData, setError, passwordStrength) => {
  let isValid = true;
  const newErrors: Record<string, any> = {};

  if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
    setError('Email tidak valid.');
    newErrors.email = 'Email tidak valid.';
    isValid = false;
  }
  if (!formData.name.trim()) {
    setError('Nama pemilik wajib diisi.');
    newErrors.name = 'Nama pemilik wajib diisi.';
    isValid = false;
  }
  if (!formData.businessName.trim()) {
    setError('Nama bisnis wajib diisi.');
    newErrors.businessName = 'Nama bisnis wajib diisi.';
    isValid = false;
  }
  if (!formData.phone.trim() || !/^\d{10,13}$/.test(formData.phone)) {
    setError('Nomor telepon harus berupa angka dan antara 10-13 digit.');
    newErrors.phone = 'Nomor telepon harus berupa angka dan antara 10-13 digit.';
    isValid = false;
  }
  if (!formData.storeName.trim()) {
    setError('Nama toko wajib diisi.');
    newErrors.storeName = 'Nama toko wajib diisi.';
    isValid = false;
  }
  if (!formData.storeAddress.trim()) {
    setError('Alamat toko wajib diisi.');
    newErrors.storeAddress = 'Alamat toko wajib diisi.';
    isValid = false;
  }
  if (!formData.provinsi_id) {
    setError('Provinsi wajib dipilih.');
    newErrors.provinsi_id = 'Provinsi wajib dipilih.';
    isValid = false;
  }
  if (!formData.kota_id) {
    setError('Kabupaten/Kota wajib dipilih.');
    newErrors.kota_id = 'Kabupaten/Kota wajib dipilih.';
    isValid = false;
  }
  if (!formData.kecamatan_id) {
    setError('Kecamatan wajib dipilih.');
    newErrors.kecamatan_id = 'Kecamatan wajib dipilih.';
    isValid = false;
  }
  if (!formData.kelurahan_id) {
    setError('Kelurahan wajib dipilih.');
    newErrors.kelurahan_id = 'Kelurahan wajib dipilih.';
    isValid = false;
  }
  if (!formData.latitude || isNaN(formData.latitude) || formData.latitude < -90 || formData.latitude > 90) {
    setError('Latitude harus berupa angka antara -90 dan 90.');
    newErrors.latitude = 'Latitude harus berupa angka antara -90 dan 90.';
    isValid = false;
  }
  if (!formData.longitude || isNaN(formData.longitude) || formData.longitude < -180 || formData.longitude > 180) {
    setError('Longitude harus berupa angka antara -180 dan 180.');
    newErrors.longitude = 'Longitude harus berupa angka antara -180 dan 180.';
    isValid = false;
  }
  if (formData.is_delivery_available && (!formData.delivery_fee || isNaN(formData.delivery_fee) || formData.delivery_fee < 0)) {
    setError('Biaya pengiriman harus berupa angka non-negatif.');
    newErrors.delivery_fee = 'Biaya pengiriman harus berupa angka non-negatif.';
    isValid = false;
  }
  if (!formData.storeImage) {
    setError('Gambar toko wajib diunggah.');
    newErrors.storeImage = 'Gambar toko wajib diunggah.';
    isValid = false;
  } else if (!['image/jpeg', 'image/png'].includes(formData.storeImage.type)) {
    setError('Gambar toko harus berupa file JPEG atau PNG.');
    newErrors.storeImage = 'Gambar toko harus berupa file JPEG atau PNG.';
    isValid = false;
  } else if (formData.storeImage.size > 5 * 1024 * 1024) {
    setError('Gambar toko tidak boleh lebih besar dari 5MB.');
    newErrors.storeImage = 'Gambar toko tidak boleh lebih besar dari 5MB.';
    isValid = false;
  }
  if (!formData.password || formData.password.length < 8) {
    setError('Kata sandi harus minimal 8 karakter.');
    newErrors.password = 'Kata sandi harus minimal 8 karakter.';
    isValid = false;
  }
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/.test(formData.password)) {
    setError('Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.');
    newErrors.password = 'Kata sandi harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus.';
    isValid = false;
  }
  if (formData.password !== formData.confirmPassword) {
    setError('Kata sandi dan konfirmasi kata sandi tidak cocok.');
    newErrors.confirmPassword = 'Kata sandi dan konfirmasi kata sandi tidak cocok.';
    isValid = false;
  }
  if (passwordStrength.score < 2) {
    setError('Kata sandi terlalu lemah. Gunakan kata sandi yang lebih kuat.');
    newErrors.password = 'Kata sandi terlalu lemah. Gunakan kata sandi yang lebih kuat.';
    isValid = false;
  }
  if (!formData.pin || !/^\d{4,6}$/.test(formData.pin)) {
    setError('PIN harus berupa 4-6 digit angka.');
    newErrors.pin = 'PIN harus berupa 4-6 digit angka.';
    isValid = false;
  }
  if (!formData.bankCode.trim()) {
    setError('Kode bank wajib diisi.');
    newErrors.bankCode = 'Kode bank wajib diisi.';
    isValid = false;
  }
  if (!formData.accountHolderName.trim()) {
    setError('Nama pemilik rekening wajib diisi.');
    newErrors.accountHolderName = 'Nama pemilik rekening wajib diisi.';
    isValid = false;
  }
  if (!formData.accountNumber || !/^\d{8,20}$/.test(formData.accountNumber)) {
    setError('Nomor rekening harus berupa angka dan antara 8-20 digit.');
    newErrors.accountNumber = 'Nomor rekening harus berupa angka dan antara 8-20 digit.';
    isValid = false;
  }

  return { isValid, errors: newErrors };
};

export const handleSubmit = async (e, { formData, setAlertConfig, setError, setIsLoading, validateForm, navigate, passwordStrength, setFieldErrors }) => {
  e.preventDefault();

  const { isValid, errors } = validateForm(formData, setError, passwordStrength);
  if (!isValid) {
    setFieldErrors(errors);
    showError('Validasi Gagal', setError.__lastError || 'Silakan periksa kembali semua field yang diisi.');
    return;
  }

  setIsLoading(true);
  setError('');
  try {
    const response = await registerSeller({
      email: formData.email,
      name: formData.name,
      businessName: formData.businessName,
      phone: formData.phone,
      storeName: formData.storeName,
      storeAddress: formData.storeAddress,
      provinsi_id: formData.provinsi_id.toString(),
      kota_id: formData.kota_id.toString(),
      kecamatan_id: formData.kecamatan_id.toString(),
      kelurahan_id: formData.kelurahan_id.toString(),
      latitude: parseFloat(formData.latitude).toString(),
      longitude: parseFloat(formData.longitude).toString(),
      is_delivery_available: formData.is_delivery_available.toString(),
      delivery_fee: formData.is_delivery_available ? parseInt(formData.delivery_fee, 10).toString() : '0',
      storeImage: formData.storeImage,
      password: formData.password,
      pin: formData.pin,
      bankCode: formData.bankCode,
      accountHolderName: formData.accountHolderName,
      accountNumber: formData.accountNumber,
    });
    setAlertConfig({
      icon: 'success',
      title: 'Pendaftaran Berhasil',
      text: 'Silakan verifikasi OTP yang telah dikirim ke email Anda. Periksa folder spam/junk jika tidak ditemukan di kotak masuk.',
      confirmButtonText: 'OK',
      timer: 3000,
      timerProgressBar: true,
      willClose: () =>
        navigate('/verify-otp', {
          state: {
            email: formData.email,
            mode: 'email',
            name: formData.name,
          },
        }),
    });
  } catch (err) {
    let errorMsg = err.error || err.message || 'Pendaftaran seller gagal. Periksa data atau koneksi.';
    if (err.status === 400 && err.error?.toLowerCase().includes('email sudah terdaftar')) {
      errorMsg = 'Email sudah terdaftar sebagai seller. Silakan gunakan email lain atau masuk.';
      setFieldErrors((prev) => ({ ...prev, email: errorMsg }));
    } else if (err.status === 500) {
      errorMsg = 'Kesalahan server. Silakan coba lagi nanti atau hubungi dukungan.';
    }
    setError(errorMsg);
    showError('Error', errorMsg);
  } finally {
    setIsLoading(false);
  }
};

export const useFetchLocationData = ({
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
}) => {
  useEffect(() => {
    const fetchProvinces = async () => {
      setLocationLoading(true);
      try {
        const data = await getProvinces();
        setProvinces(data);
      } catch (err) {
        setError('Gagal memuat data provinsi. Silakan coba lagi.');
        showError('Error', 'Gagal memuat data provinsi. Silakan coba lagi.');
      } finally {
        setLocationLoading(false);
      }
    };
    fetchProvinces();
  }, [setProvinces, setError, setLocationLoading]);

  const fetchRegenciesDebounced = useMemo(
    () =>
      debounce(async (provinsi_id) => {
        setLocationLoading(true);
        try {
          const data = await getRegencies(provinsi_id);
          setRegencies(data);
          setFormData((prev) => ({ ...prev, kota_id: '', kecamatan_id: '', kelurahan_id: '' }));
          setDistricts([]);
          setVillages([]);
        } catch (err) {
          setError('Gagal memuat data kabupaten. Silakan coba lagi.');
          showError('Error', 'Gagal memuat data kabupaten. Silakan coba lagi.');
        } finally {
          setLocationLoading(false);
        }
      }, 300),
    [setRegencies, setFormData, setDistricts, setVillages, setError, setLocationLoading]
  );

  useEffect(() => {
    if (formData.provinsi_id) {
      fetchRegenciesDebounced(formData.provinsi_id);
    }
  }, [formData.provinsi_id, fetchRegenciesDebounced]);

  const fetchDistrictsDebounced = useMemo(
    () =>
      debounce(async (kota_id) => {
        setLocationLoading(true);
        try {
          const data = await getDistricts(kota_id);
          setDistricts(data);
          setFormData((prev) => ({ ...prev, kecamatan_id: '', kelurahan_id: '' }));
          setVillages([]);
        } catch (err) {
          setError('Gagal memuat data kecamatan. Silakan coba lagi.');
          showError('Error', 'Gagal memuat data kecamatan. Silakan coba lagi.');
        } finally {
          setLocationLoading(false);
        }
      }, 300),
    [setDistricts, setFormData, setVillages, setError, setLocationLoading]
  );

  useEffect(() => {
    if (formData.kota_id) {
      fetchDistrictsDebounced(formData.kota_id);
    }
  }, [formData.kota_id, fetchDistrictsDebounced]);

  const fetchVillagesDebounced = useMemo(
    () =>
      debounce(async (kecamatan_id) => {
        setLocationLoading(true);
        try {
          const data = await getVillages(kecamatan_id);
          setVillages(data);
          setFormData((prev) => ({ ...prev, kelurahan_id: '' }));
        } catch (err) {
          setError('Gagal memuat data kelurahan. Silakan coba lagi.');
          showError('Error', 'Gagal memuat data kelurahan. Silakan coba lagi.');
        } finally {
          setLocationLoading(false);
        }
      }, 300),
    [setVillages, setFormData, setError, setLocationLoading]
  );

  useEffect(() => {
    if (formData.kecamatan_id) {
      fetchVillagesDebounced(formData.kecamatan_id);
    }
  }, [formData.kecamatan_id, fetchVillagesDebounced]);

  const provinceOptions = useMemo(
    () => [
      { key: 'placeholder', value: '', label: locationLoading ? 'Memuat Provinsi...' : 'Pilih Provinsi' },
      ...(provinces || []).map((province) => ({
        key: province.id,
        value: province.id,
        label: province.name,
      })),
    ],
    [provinces, locationLoading]
  );

  const regencyOptions = useMemo(
    () => [
      { key: 'placeholder', value: '', label: locationLoading ? 'Memuat Kabupaten...' : 'Pilih Kabupaten/Kota' },
      ...(regencies || []).map((regency) => ({
        key: regency.id,
        value: regency.id,
        label: regency.name,
      })),
    ],
    [regencies, locationLoading]
  );

  const districtOptions = useMemo(
    () => [
      { key: 'placeholder', value: '', label: locationLoading ? 'Memuat Kecamatan...' : 'Pilih Kecamatan' },
      ...(districts || []).map((district) => ({
        key: district.id,
        value: district.id,
        label: district.name,
      })),
    ],
    [districts, locationLoading]
  );

  const villageOptions = useMemo(
    () => [
      { key: 'placeholder', value: '', label: locationLoading ? 'Memuat Kelurahan...' : 'Pilih Kelurahan' },
      ...(villages || []).map((village) => ({
        key: village.id,
        value: village.id,
        label: village.name,
      })),
    ],
    [villages, locationLoading]
  );

  return { provinceOptions, regencyOptions, districtOptions, villageOptions };
};