import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import ReactCrop from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getUser, updateUser, checkPin } from '../../api/AuthGet';
import { getBankList } from '../../api/EventGet';
import { getProvinces, getRegencies, getDistricts, getVillages } from '../../api/WilayahGet';
import RequiredPass from '../../Ui/RequiredPass';
import SweetAlert from '../../Ui/SweetAlert';
import { User, Mail, Lock, Eye, EyeOff, Image, MapPin, Phone, Building, CreditCard, Save, X, Loader2, Camera } from 'lucide-react';

const DEFAULT_AVATAR = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"%3E%3Cpath stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 11c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-3.31 0-6 2.69-6 6v1h12v-1c0-3.31-2.69-6-6-6z"/%3E%3C/svg%3E';
const DEFAULT_BANK_LOGO = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"%3E%3Cpath stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/%3E%3C/svg%3E';

export default function EditProfile() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState({
    username: '',
    email: '',
    avatar: null,
    id: '',
    nama_penerima: '',
    no_telepon: '',
    alamat_lengkap: '',
    kode_pos: '',
    provinsi_id: '',
    kota_id: '',
    kecamatan_id: '',
    kelurahan_id: '',
    bank_code: '',
    account_holder_name: '',
    account_number: '',
  });
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    avatar: null,
    nama_penerima: '',
    no_telepon: '',
    alamat_lengkap: '',
    kode_pos: '',
    provinsi_id: '',
    kota_id: '',
    kecamatan_id: '',
    kelurahan_id: '',
    bank_code: '',
    account_holder_name: '',
    account_number: '',
  });
  const [hasPin, setHasPin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isProfileImageLoading, setIsProfileImageLoading] = useState(true);
  const [isPreviewImageLoading, setIsPreviewImageLoading] = useState(false);
  const [showCropModal, setShowCropModal] = useState(false);
  const [showImagePreview, setShowImagePreview] = useState(false);
  const [crop, setCrop] = useState({ aspect: 1 });
  const [imageSrc, setImageSrc] = useState(null);
  const [originalFile, setOriginalFile] = useState(null);
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [banks, setBanks] = useState([]);
  const [isBankLoading, setIsBankLoading] = useState(true);
  const [showBankDropdown, setShowBankDropdown] = useState(false);
  const fileInputRef = useRef(null);
  const imgRef = useRef(null);
  const detailsSectionRef = useRef(null);
  const imageLoadTimeoutRef = useRef(null);
  const bankDropdownRef = useRef(null);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const userIdFromUrl = queryParams.get('id');
    const userIdFromLocalStorage = localStorage.getItem('userId');

    if (!userIdFromUrl || !userIdFromLocalStorage) {
      setError('Tidak ada sesi login atau ID pengguna tidak valid');
      setLoading(false);
      setIsProfileImageLoading(false);
      navigate('/login');
      return;
    }

    if (userIdFromUrl !== userIdFromLocalStorage) {
      setError('Anda tidak diizinkan mengedit profil pengguna lain');
      setLoading(false);
      setIsProfileImageLoading(false);
      navigate('/home');
      return;
    }

    const fetchData = async () => {
      try {
        const userData = await getUser(userIdFromUrl);
        const data = userData.user || userData;

        if (!data || !data.id || !data.username || !data.email) {
          throw new Error('Data pengguna tidak lengkap atau tidak valid');
        }

        if (data.id !== userIdFromUrl) {
          throw new Error('ID pengguna dari respons tidak cocok dengan ID yang diminta');
        }

        const pinStatus = await checkPin(userIdFromUrl);
        setHasPin(pinStatus.hasPin);

        const provinceData = await getProvinces();
        setProvinces(provinceData);

        setIsBankLoading(true);
        try {
          const bankData = await getBankList();
          if (!Array.isArray(bankData)) {
            setError('Daftar bank tidak valid. Silakan coba lagi nanti.');
            setBanks([]);
          } else if (bankData.length === 0) {
            setBanks([]);
          } else {
            const validBanks = bankData.filter(bank => bank.code && bank.name && bank.logo);
            setBanks(validBanks);
          }
        } catch (bankError) {
          setError('Gagal memuat daftar bank: ' + bankError.message);
          setBanks([]);
        } finally {
          setIsBankLoading(false);
        }

        let provinsi_id = '';
        let kota_id = '';
        let kecamatan_id = '';
        let kelurahan_id = '';

        if (data.provinsi) {
          const provinceMatch = provinceData.find(prov => prov.name.toUpperCase() === data.provinsi.toUpperCase());
          if (provinceMatch) {
            provinsi_id = provinceMatch.id;
          }
        }

        if (provinsi_id && data.kota_kabupaten) {
          const regencyData = await getRegencies(provinsi_id);
          setRegencies(regencyData);
          const regencyMatch = regencyData.find(reg => reg.name.toUpperCase() === data.kota_kabupaten.toUpperCase());
          if (regencyMatch) {
            kota_id = regencyMatch.id;
          }
        }

        if (kota_id && data.kecamatan) {
          const districtData = await getDistricts(kota_id);
          setDistricts(districtData);
          const districtMatch = districtData.find(dist => dist.name.toUpperCase() === data.kecamatan.toUpperCase());
          if (districtMatch) {
            kecamatan_id = districtMatch.id;
          }
        }

        if (kecamatan_id && data.kelurahan) {
          const villageData = await getVillages(kecamatan_id);
          setVillages(villageData);
          const villageMatch = villageData.find(vil => vil.name.toUpperCase() === data.kelurahan.toUpperCase());
          if (villageMatch) {
            kelurahan_id = villageMatch.id;
          }
        }

        const userAvatar = data.avatar || localStorage.getItem('avatar') || null;
        const sanitizedUserData = {
          id: data.id || '',
          username: data.username || '',
          email: data.email || '',
          avatar: userAvatar,
          nama_penerima: data.nama_penerima || '',
          no_telepon: data.no_telepon || '',
          alamat_lengkap: data.alamat_lengkap || '',
          kode_pos: data.kode_pos || '',
          provinsi_id,
          kota_id,
          kecamatan_id,
          kelurahan_id,
          bank_code: data.balance?.bank_code || '',
          account_holder_name: data.balance?.account_holder_name || '',
          account_number: data.balance?.account_number || '',
        };

        setUser(sanitizedUserData);
        setFormData({
          ...sanitizedUserData,
          password: '',
        });

        setLoading(false);
        imageLoadTimeoutRef.current = setTimeout(() => {
          setIsProfileImageLoading(false);
        }, 5000);
      } catch (err) {
        setError(err.message || 'Gagal memuat data profil, wilayah, atau bank');
        setLoading(false);
        setIsProfileImageLoading(false);
        setIsBankLoading(false);
        if (err.status === 401) {
          localStorage.clear();
          navigate('/login');
        }
      }
    };
    fetchData();

    return () => {
      if (imageLoadTimeoutRef.current) {
        clearTimeout(imageLoadTimeoutRef.current);
      }
    };
  }, [navigate, location.search]);

  useEffect(() => {
    if (formData.provinsi_id) {
      getRegencies(formData.provinsi_id)
        .then((data) => setRegencies(data))
        .catch((err) => {
          setError(err.message);
        });
    } else {
      setRegencies([]);
      setFormData(prev => ({
        ...prev,
        kota_id: '',
        kecamatan_id: '',
        kelurahan_id: ''
      }));
    }
  }, [formData.provinsi_id]);

  useEffect(() => {
    if (formData.kota_id) {
      getDistricts(formData.kota_id)
        .then((data) => setDistricts(data))
        .catch((err) => {
          setError(err.message);
        });
    } else {
      setDistricts([]);
      setFormData(prev => ({
        ...prev,
        kecamatan_id: '',
        kelurahan_id: ''
      }));
    }
  }, [formData.kota_id]);

  useEffect(() => {
    if (formData.kecamatan_id) {
      getVillages(formData.kecamatan_id)
        .then((data) => setVillages(data))
        .catch((err) => {
          setError(err.message);
        });
    } else {
      setVillages([]);
      setFormData(prev => ({
        ...prev,
        kelurahan_id: ''
      }));
    }
  }, [formData.kecamatan_id]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(event.target)) {
        setShowBankDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAvatarClick = () => {
    fileInputRef.current.click();
  };

  const handleAvatarPreview = () => {
    if (formData.avatar) {
      setShowImagePreview(true);
      setIsPreviewImageLoading(true);
    }
  };

  const onSelectFile = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];

      if (!validTypes.includes(file.type)) {
        setError('Hanya file JPEG atau PNG yang diizinkan.');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError('Ukuran file maksimum adalah 5MB.');
        return;
      }

      setOriginalFile(file);

      const reader = new FileReader();
      reader.addEventListener('load', () => {
        console.log('EditProfile: Image selected for cropping', file.name);
        setImageSrc(reader.result);
        setShowCropModal(true);
      });
      reader.readAsDataURL(file);
    }
  };

  const onImageLoad = (e) => {
    imgRef.current = e.currentTarget;
    setIsProfileImageLoading(false);
    console.log('EditProfile: Image loaded for cropping');
  };

  const getCroppedImg = (image, crop) => {
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    canvas.width = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      crop.width,
      crop.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        resolve(blob);
      }, 'image/jpeg', 0.9);
    });
  };

  const handleCropComplete = async () => {
    if (imgRef.current && crop.width && crop.height) {
      try {
        setIsProfileImageLoading(true);
        const croppedImage = await getCroppedImg(imgRef.current, crop);
        setFormData((prev) => {
          console.log('EditProfile: Setting cropped avatar in formData');
          return { ...prev, avatar: croppedImage };
        });
        setShowCropModal(false);
        setIsProfileImageLoading(false);
      } catch (error) {
        console.log('EditProfile: Error cropping image', error);
        setError('Gagal memotong gambar. Silakan coba lagi.');
        setShowCropModal(false);
        setIsProfileImageLoading(false);
      }
    } else {
      console.log('EditProfile: Invalid crop or image reference');
      setError('Gagal memotong gambar. Pastikan area pemotongan valid.');
      setShowCropModal(false);
      setIsProfileImageLoading(false);
    }
  };

  const handleBankSelect = (bank) => {
    setFormData(prev => ({ ...prev, bank_code: bank.code }));
    setShowBankDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsUploading(true);

    const userId = localStorage.getItem('userId');
    if (!userId) {
      setError('Tidak ada sesi login');
      setIsUploading(false);
      navigate('/login');
      return;
    }
    if (formData.password && passwordStrength.score < 4) {
      setError('Kata sandi harus kuat (hijau) untuk melanjutkan.');
      setIsUploading(false);
      return;
    }
    if (!formData.provinsi_id) {
      setError('Provinsi wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!formData.kota_id) {
      setError('Kabupaten/Kota wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!formData.kecamatan_id) {
      setError('Kecamatan wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!formData.kelurahan_id) {
      setError('Kelurahan wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!formData.alamat_lengkap) {
      setError('Alamat lengkap wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (!formData.kode_pos) {
      setError('Kode pos wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (
      (formData.bank_code || formData.account_holder_name || formData.account_number) &&
      (!formData.bank_code || !formData.account_holder_name || !formData.account_number)
    ) {
      setError('Jika salah satu bidang bank diisi, semua bidang bank wajib diisi.');
      setIsUploading(false);
      detailsSectionRef.current.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    try {
      const formDataToSend = new FormData();
      let hasChanges = false;

      if (formData.avatar instanceof File) {
        formDataToSend.append('avatar', formData.avatar);
        hasChanges = true;
      }

      const fields = [
        'username', 'password', 'nama_penerima', 'no_telepon',
        'alamat_lengkap', 'kode_pos', 'provinsi_id', 'kota_id', 'kecamatan_id',
        'kelurahan_id', 'bank_code', 'account_holder_name', 'account_number'
      ];

      fields.forEach(field => {
        if (formData[field] && formData[field] !== user[field]) {
          formDataToSend.append(field, formData[field]);
          hasChanges = true;
        }
      });

      // Handle avatar separately since it's a Blob
      if (formData.avatar && formData.avatar !== user.avatar) {
        console.log('EditProfile: Appending avatar to FormData');
        formDataToSend.append('avatar', formData.avatar, 'avatar.jpg');
        hasChanges = true;
      }

      if (!hasChanges) {
        setError('Tidak ada perubahan untuk disimpan');
        setIsUploading(false);
        return;
      }

      setIsProfileImageLoading(true);
      const data = await updateUser(userId, formDataToSend);
      const userData = data.user || data || {};

      const updatedFields = {};
      fields.forEach(field => {
        updatedFields[field] = userData[field] || formData[field] || user[field];
      });

      // Handle avatar update
      if (userData.avatar) {
        updatedFields.avatar = userData.avatar;
        localStorage.setItem('avatar', userData.avatar);
        console.log('EditProfile: Avatar updated in localStorage', userData.avatar);
      } else if (formData.avatar && !userData.avatar) {
        // If server doesn't return an avatar URL, use the local Blob temporarily
        updatedFields.avatar = formData.avatar;
        console.log('EditProfile: Using local Blob as avatar');
      } else {
        localStorage.removeItem('avatar');
        updatedFields.avatar = null;
        console.log('EditProfile: No avatar returned, cleared localStorage');
      }

      setUser({ ...user, ...updatedFields });
      localStorage.setItem('username', updatedFields.username);

      setSuccess('Profil berhasil diperbarui');
      setFormData({
        ...formData,
        password: '',
        ...updatedFields
      });
      setIsUploading(false);
      setIsProfileImageLoading(false);
    } catch (err) {
      console.log('EditProfile: Update error', err);
      setError(err.message || 'Gagal memperbarui profil. Coba lagi.');
      setIsUploading(false);
      setIsProfileImageLoading(false);
      if (err.status === 401) {
        localStorage.clear();
        navigate('/login');
      }
    }
  };

  const handleAlertClose = () => {
    setError(null);
    setSuccess(null);
    if (error === 'Tidak ada sesi login') {
      navigate('/login');
    }
  };

  if (loading) {
    return (
      <div className="mt-10 min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6">
        <main className="max-w-7xl w-full flex flex-col lg:flex-row gap-6">
          <section className="bg-white rounded-2xl shadow-lg w-full lg:w-80 flex flex-col">
            <div className="p-6">
              <div className="animate-pulse">
                <div className="h-8 w-32 bg-gray-200 rounded-md mb-4"></div>
                <div className="w-32 h-32 rounded-full bg-gray-200 mx-auto"></div>
                <div className="h-4 w-40 bg-gray-200 rounded-md mx-auto mt-4"></div>
                <div className="h-10 w-40 bg-gray-200 rounded-md mx-auto mt-4"></div>
              </div>
            </div>
          </section>
          <section className="bg-white rounded-2xl shadow-lg w-full lg:flex-1 flex flex-col">
            <div className="p-6">
              <div className="animate-pulse">
                <div className="h-8 w-32 bg-gray-200 rounded-md mb-6"></div>
                <div className="space-y-6">
                  {Array(11).fill().map((_, index) => (
                    <div key={index}>
                      <div className="h-4 w-24 bg-gray-200 rounded-md mb-2"></div>
                      <div className="h-10 w-full bg-gray-200 rounded-md"></div>
                    </div>
                  ))}
                  <div className="flex space-x-4">
                    <div className="h-10 w-32 bg-gray-200 rounded-md"></div>
                    <div className="h-10 w-32 bg-gray-200 rounded-md"></div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="mt-10 min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6">
      {success && (
        <SweetAlert
          icon="success"
          title="Sukses"
          text={success}
          confirmButtonText="OK"
          onClose={handleAlertClose}
        />
      )}
      {error && (
        <SweetAlert
          icon="error"
          title="Error"
          text={error}
          confirmButtonText="OK"
          onClose={handleAlertClose}
        />
      )}
      {showCropModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <Image className="w-5 h-5 mr-2 text-yellow-500" /> Edit Foto Profil
              </h2>
              <button
                onClick={() => setShowCropModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {imageSrc && (
              <ReactCrop
                crop={crop}
                onChange={(c) => setCrop(c)}
                aspect={1}
                circularCrop
              >
                <img
                  ref={imgRef}
                  src={imageSrc}
                  onLoad={onImageLoad}
                  onError={() => {
                    setIsProfileImageLoading(false);
                    console.log('EditProfile: Image load error');
                  }}
                  alt="Preview untuk crop"
                  className="max-h-[60vh] w-full object-contain rounded-lg"
                />
              </ReactCrop>
            )}
            <div className="flex justify-between mt-6">
              <button
                onClick={() => {
                  if (imgRef.current) {
                    setCrop({
                      unit: 'px',
                      x: 0,
                      y: 0,
                      width: imgRef.current.width,
                      height: imgRef.current.width,
                      aspect: 1
                    });
                  }
                }}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition flex items-center"
              >
                <Image className="w-4 h-4 mr-2 text-yellow-500" /> Auto Crop
              </button>
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowCropModal(false)}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition flex items-center"
                >
                  <X className="w-4 h-4 mr-2" /> Batal
                </button>
                <button
                  onClick={handleCropComplete}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" /> Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showImagePreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-60 backdrop-blur-sm"
          onClick={() => setShowImagePreview(false)}
        >
          <div className="relative max-w-3xl w-full">
            <button
              className="absolute -top-8 right-0 text-white bg-yellow-500 rounded-full p-2 hover:bg-yellow-600 transition"
              onClick={() => setShowImagePreview(false)}
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative">
              <img
                src={typeof formData.avatar === 'string' ? formData.avatar : URL.createObjectURL(formData.avatar)}
                onLoad={() => {
                  setIsPreviewImageLoading(false);
                  console.log('EditProfile: Preview image loaded');
                }}
                onError={() => {
                  setIsPreviewImageLoading(false);
                  console.log('EditProfile: Preview image load error');
                }}
                alt="Pratinjau Avatar"
                className="max-h-[80vh] w-full object-contain rounded-lg shadow-2xl"
                loading="lazy"
              />
              {isPreviewImageLoading && (
                <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center rounded-lg z-10">
                  <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
                  <span className="text-gray-700 text-sm font-medium ml-2">Memuat...</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl w-full flex flex-col lg:flex-row gap-8">
        <div className="lg:sticky lg:top-8 lg:h-fit">
          <section className="bg-white rounded-2xl shadow-lg w-full lg:w-80 flex flex-col">
            <header className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <User className="w-5 h-5 mr-2 text-yellow-500" /> Foto Profil
              </h2>
            </header>
            <div className="flex flex-col items-center p-6">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="relative cursor-pointer"
                onClick={handleAvatarPreview}
              >
                {formData.avatar ? (
                  <div className="relative w-32 h-32">
                    <img
                      src={typeof formData.avatar === 'string' ? formData.avatar : URL.createObjectURL(formData.avatar)}
                      onLoad={() => {
                        setIsProfileImageLoading(false);
                        if (imageLoadTimeoutRef.current) {
                          clearTimeout(imageLoadTimeoutRef.current);
                        }
                        console.log('EditProfile: Profile image loaded');
                      }}
                      onError={() => {
                        setIsProfileImageLoading(false);
                        if (imageLoadTimeoutRef.current) {
                          clearTimeout(imageLoadTimeoutRef.current);
                        }
                        console.log('EditProfile: Profile image load error');
                      }}
                      alt="Pratinjau Avatar"
                      className="rounded-full w-32 h-32 object-cover border-4 border-yellow-100"
                      loading="lazy"
                    />
                    {isProfileImageLoading && (
                      <div className="absolute inset-0 bg-gray-200 animate-pulse flex items-center justify-center rounded-full z-10">
                        <Loader2 className="w-6 h-6 text-yellow-500 animate-spin" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="w-32 h-32 rounded-full bg-gray-100 flex items-center justify-center border-4 border-yellow-100">
                    <User className="w-12 h-12 text-gray-400" />
                  </div>
                )}
                {isUploading && !isProfileImageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75 rounded-full z-10">
                    <Loader2 className="w-8 h-8 text-yellow-500 animate-spin" />
                  </div>
                )}
              </motion.div>
              <p className="text-gray-500 text-sm mt-4 mb-6 text-center">Format JPG atau PNG, maksimal 5 MB</p>
              <button
                className="bg-yellow-500 text-white text-sm font-medium px-6 py-2.5 rounded-lg hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition disabled:opacity-50 flex items-center"
                type="button"
                onClick={handleAvatarClick}
                disabled={isUploading}
              >
                <Camera className="w-4 h-4 mr-2" /> Unggah Foto
              </button>
              <input
                type="file"
                accept="image/jpeg,image/png"
                name="avatar"
                ref={fileInputRef}
                onChange={onSelectFile}
                className="hidden"
                disabled={loading || isUploading}
              />
            </div>
          </section>
        </div>

        <div className="flex-1" ref={detailsSectionRef}>
          <section className="bg-white rounded-2xl shadow-lg w-full flex flex-col">
            <header className="border-b border-gray-200 px-6 py-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center">
                <User className="w-5 h-5 mr-2 text-yellow-500" /> Detail Akun
              </h2>
            </header>
            <form className="p-6 space-y-6" onSubmit={handleSubmit}>
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="username">
                  <User className="w-4 h-4 mr-2 text-yellow-500" /> Username
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
                  placeholder="Masukkan username"
                  type="text"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="email">
                  <Mail className="w-4 h-4 mr-2 text-yellow-500" /> Alamat Email
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm bg-gray-100 cursor-not-allowed"
                  id="email"
                  value={user.email}
                  type="email"
                  readOnly
                  disabled
                />
                <p className="text-xs text-gray-500 mt-1.5">Email tidak dapat diubah</p>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="password">
                  <Lock className="w-4 h-4 mr-2 text-yellow-500" /> Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder="Masukkan kata sandi baru"
                    type={showPassword ? 'text' : 'password'}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <RequiredPass password={formData.password} onStrengthChange={setPasswordStrength} />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="nama_penerima">
                  <User className="w-4 h-4 mr-2 text-yellow-500" /> Nama Penerima
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="nama_penerima"
                  name="nama_penerima"
                  value={formData.nama_penerima}
                  onChange={(e) => setFormData((prev) => ({ ...prev, nama_penerima: e.target.value }))}
                  placeholder="Masukkan nama penerima"
                  type="text"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="no_telepon">
                  <Phone className="w-4 h-4 mr-2 text-yellow-500" /> Nomor Telepon
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="no_telepon"
                  name="no_telepon"
                  value={formData.no_telepon}
                  onChange={(e) => setFormData((prev) => ({ ...prev, no_telepon: e.target.value }))}
                  placeholder="Masukkan nomor telepon"
                  type="tel"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="provinsi_id">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Provinsi {formData.provinsi_id === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="provinsi_id"
                  name="provinsi_id"
                  value={formData.provinsi_id}
                  onChange={(e) => {
                    setFormData(prev => ({
                      ...prev,
                      provinsi_id: e.target.value,
                      kota_id: '',
                      kecamatan_id: '',
                      kelurahan_id: ''
                    }));
                  }}
                >
                  <option value="">Pilih Provinsi</option>
                  {provinces.map((prov) => (
                    <option key={prov.id} value={prov.id}>
                      {prov.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="kota_id">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Kabupaten/Kota {formData.kota_id === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition disabled:bg-gray-100"
                  id="kota_id"
                  name="kota_id"
                  value={formData.kota_id}
                  onChange={(e) => {
                    setFormData(prev => ({
                      ...prev,
                      kota_id: e.target.value,
                      kecamatan_id: '',
                      kelurahan_id: ''
                    }));
                  }}
                  disabled={!formData.provinsi_id}
                >
                  <option value="">{formData.provinsi_id ? 'Pilih Kabupaten/Kota' : 'Pilih Provinsi terlebih dahulu'}</option>
                  {regencies.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {reg.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="kecamatan_id">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Kecamatan {formData.kecamatan_id === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition disabled:bg-gray-100"
                  id="kecamatan_id"
                  name="kecamatan_id"
                  value={formData.kecamatan_id}
                  onChange={(e) => {
                    setFormData(prev => ({
                      ...prev,
                      kecamatan_id: e.target.value,
                      kelurahan_id: ''
                    }));
                  }}
                  disabled={!formData.kota_id}
                >
                  <option value="">{formData.kota_id ? 'Pilih Kecamatan' : 'Pilih Kabupaten/Kota terlebih dahulu'}</option>
                  {districts.map((dist) => (
                    <option key={dist.id} value={dist.id}>
                      {dist.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="kelurahan_id">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Kelurahan {formData.kelurahan_id === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition disabled:bg-gray-100"
                  id="kelurahan_id"
                  name="kelurahan_id"
                  value={formData.kelurahan_id}
                  onChange={(e) => setFormData((prev) => ({ ...prev, kelurahan_id: e.target.value }))}
                  disabled={!formData.kecamatan_id}
                >
                  <option value="">{formData.kecamatan_id ? 'Pilih Kelurahan' : 'Pilih Kecamatan terlebih dahulu'}</option>
                  {villages.map((vil) => (
                    <option key={vil.id} value={vil.id}>
                      {vil.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="alamat_lengkap">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Alamat Lengkap {formData.alamat_lengkap === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <textarea
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="alamat_lengkap"
                  name="alamat_lengkap"
                  value={formData.alamat_lengkap}
                  onChange={(e) => setFormData((prev) => ({ ...prev, alamat_lengkap: e.target.value }))}
                  placeholder="Masukkan alamat lengkap (Misal: Perum. Pesona Gading Blok K.02 No.20 RW07,RT17)"
                  rows="4"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="kode_pos">
                  <MapPin className="w-4 h-4 mr-2 text-yellow-500" /> Kode Pos {formData.kode_pos === '' && <span className="text-red-500 ml-1">(Wajib)</span>}
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="kode_pos"
                  name="kode_pos"
                  value={formData.kode_pos}
                  onChange={(e) => setFormData((prev) => ({ ...prev, kode_pos: e.target.value }))}
                  placeholder="Masukkan kode pos"
                  type="text"
                />
              </div>

              <div ref={bankDropdownRef}>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="bank_code">
                  <Building className="w-4 h-4 mr-2 text-yellow-500" /> Kode Bank
                </label>
                <div
                  className={`w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition flex items-center cursor-pointer ${isBankLoading || banks.length === 0 ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                  onClick={() => {
                    if (!isBankLoading && banks.length > 0) {
                      setShowBankDropdown(!showBankDropdown);
                    }
                  }}
                >
                  {isBankLoading ? (
                    <span className="text-gray-400 flex items-center">
                      <Loader2 className="w-4 h-4 mr-2 text-yellow-500 animate-spin" /> Memuat daftar bank...
                    </span>
                  ) : banks.length === 0 ? (
                    <span className="text-gray-400">Tidak ada bank tersedia</span>
                  ) : formData.bank_code ? (
                    <div className="flex items-center">
                      <img
                        src={banks.find(bank => bank.code === formData.bank_code)?.logo || DEFAULT_BANK_LOGO}
                        alt={banks.find(bank => bank.code === formData.bank_code)?.name || 'Bank logo'}
                        className="w-6 h-6 mr-2 object-contain"
                        onError={(e) => { e.target.src = DEFAULT_BANK_LOGO; }}
                      />
                      <span>{banks.find(bank => bank.code === formData.bank_code)?.name || 'Pilih Bank'}</span>
                    </div>
                  ) : (
                    <span className="text-gray-400">Pilih Bank</span>
                  )}
                </div>
                {showBankDropdown && banks.length > 0 && (
                  <div className="absolute z-10 w-full max-w-md bg-white border border-gray-300 rounded-lg shadow-lg mt-1 max-h-60 overflow-y-auto">
                    {banks.map((bank) => (
                      <div
                        key={bank.code}
                        className="flex items-center px-4 py-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => handleBankSelect(bank)}
                      >
                        <img
                          src={bank.logo}
                          alt={`${bank.name} logo`}
                          className="w-6 h-6 mr-2 object-contain"
                          onError={(e) => { e.target.src = DEFAULT_BANK_LOGO; }}
                        />
                        <span>{bank.name}</span>
                      </div>
                    ))}
                  </div>
                )}
                {isBankLoading && (
                  <p className="text-xs text-gray-500 mt-1.5">Memuat daftar bank...</p>
                )}
                {!isBankLoading && banks.length === 0 && (
                  <p className="text-xs text-red-500 mt-1.5">Daftar bank tidak tersedia. Silakan coba lagi nanti.</p>
                )}
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="account_holder_name">
                  <User className="w-4 h-4 mr-2 text-yellow-500" /> Nama Pemegang Rekening
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="account_holder_name"
                  name="account_holder_name"
                  value={formData.account_holder_name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, account_holder_name: e.target.value }))}
                  placeholder="Masukkan nama pemegang rekening"
                  type="text"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center" htmlFor="account_number">
                  <CreditCard className="w-4 h-4 mr-2 text-yellow-500" /> Nomor Rekening
                </label>
                <input
                  className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-gray-700 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition"
                  id="account_number"
                  name="account_number"
                  value={formData.account_number}
                  onChange={(e) => setFormData((prev) => ({ ...prev, account_number: e.target.value }))}
                  placeholder="Masukkan nomor rekening"
                  type="text"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-2 flex items-center">
                  <Lock className="w-4 h-4 mr-2 text-yellow-500" /> PIN Bank Anda
                </label>
                <button
                  type="button"
                  onClick={() => navigate('/finance')}
                  className="bg-yellow-500 text-white text-sm font-medium px-6 py-2.5 rounded-lg hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition disabled:opacity-50 flex items-center"
                  disabled={isUploading}
                >
                  <Lock className="w-4 h-4 mr-2" /> {hasPin ? 'Ubah PIN' : 'Buat PIN'}
                </button>
                <p className="text-xs text-gray-500 mt-1.5">
                  {hasPin ? 'PIN sudah diatur. Klik untuk mengubah.' : 'Belum ada PIN. Klik untuk membuat PIN baru.'}
                </p>
              </div>

              <div className="flex space-x-4">
                <button
                  className="bg-yellow-500 text-white text-sm font-medium px-6 py-2.5 rounded-lg hover:bg-yellow-600 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition disabled:opacity-50 flex items-center"
                  type="submit"
                  disabled={isUploading}
                >
                  <Save className="w-4 h-4 mr-2" /> Simpan Perubahan
                </button>
                <button
                  className="bg-gray-200 text-gray-700 text-sm font-medium px-6 py-2.5 rounded-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-300 transition flex items-center"
                  type="button"
                  onClick={() => navigate('/home')}
                >
                  <X className="w-4 h-4 mr-2" /> Batal
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}