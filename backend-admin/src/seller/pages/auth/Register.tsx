
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Mail, User, Lock, Briefcase, Phone, Store, MapPin, DollarSign, CreditCard } from 'lucide-react';
import FormAuth from '../../ui/FormAuth';
import RequiredPass from '../../ui/RequiredPass';
import Select from 'react-select';
import { handleInputChange, handlePasswordStrengthChange, validateForm, handleSubmit, getLocationAndAddress } from '../../utils/RegisterUtils';
import useRegister from '../../hooks/auth/useRegister';

const RegisterSeller = () => {
  const {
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
    startCamera,
    captureImage,
    isCaptchaValid,
    setLocationLoading,
    handleCaptchaChange,
  } = useRegister();

  const buttonVariants: any = {
    hover: { scale: 1.05, transition: { duration: 0.2, ease: 'easeOut' } },
    tap: { scale: 0.95 },
  };

  // Custom Option component for react-select to display bank logo and name
  const CustomOption = ({ innerProps, label, data }) => (
    <div {...innerProps} className="flex items-center p-2 hover:bg-gray-100 cursor-pointer">
      {data.logo && (
        <img
          src={data.logo}
          alt={`${label} logo`}
          className="w-6 h-6 mr-2 object-contain"
          onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
        />
      )}
      <span>{label}</span>
    </div>
  );

  // Custom SingleValue component for react-select to display selected bank logo and name
  const CustomSingleValue = ({ data }) => (
    <div className="flex items-center">
      {data.logo && (
        <img
          src={data.logo}
          alt={`${data.label} logo`}
          className="w-6 h-6 mr-2 object-contain"
          onError={(e) => (e.currentTarget.src = '/images/fallback-placeholder.png')}
        />
      )}
      <span>{data.label}</span>
    </div>
  );

  // Custom styles for react-select
  const selectStyles = {
    control: (provided) => ({
      ...provided,
      borderRadius: '0.5rem',
      borderColor: '#d1d5db',
      paddingLeft: '2.5rem',
      paddingRight: '0.75rem',
      paddingTop: '0.5rem',
      paddingBottom: '0.5rem',
      fontSize: '0.875rem',
      lineHeight: '1.25rem',
      '&:hover': {
        borderColor: '#facc15',
      },
      boxShadow: 'none',
    }),
    menu: (provided) => ({
      ...provided,
      backgroundColor: '#fff',
      zIndex: 20,
    }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected ? '#fef08a' : '#fff',
      color: '#1f2937',
      '&:hover': {
        backgroundColor: '#f3f4f6',
      },
    }),
    singleValue: (provided) => ({
      ...provided,
      color: '#1f2937',
    }),
    placeholder: (provided) => ({
      ...provided,
      color: '#9ca3af',
    }),
  };

  // Handle bank code selection
  const handleBankCodeChange = (selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      bankCode: selectedOption ? selectedOption.value : '',
    }));
    setFieldErrors((prev) => ({ ...prev, bankCode: '' }));
  };

  return (
    <FormAuth
      alertConfig={alertConfig}
      setAlertConfig={setAlertConfig}
      title="Daftar Seller Baru"
      subtitle="MULAI BISNIS ONLINE ANDA"
      className="max-w-3xl mx-auto p-6 sm:p-8 bg-white rounded-xl shadow-lg"
      isLoading={isLoading}
      isCaptchaValid={isCaptchaValid}
      onCaptchaChange={handleCaptchaChange}
    >
      <div className="space-y-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Daftar Seller</h2>
          <p className="mt-2 text-sm text-gray-600">Lengkapi informasi untuk memulai bisnis Anda</p>
        </div>

        {error && (
          <motion.p
            className="text-red-500 text-sm text-center bg-red-50 p-3 rounded-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {error}
          </motion.p>
        )}

        <div className="relative">
          <div className="sticky top-0 bg-white z-10 p-4 text-center border-b border-gray-200">
            <p className="text-sm text-gray-600 font-medium">
              Gulir ke bawah untuk melengkapi semua field
            </p>
          </div>
          <div className="max-h-[350px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 pr-2">
            <form
              className="space-y-6 p-4"
              onSubmit={(e) =>
                handleSubmit(e, {
                  formData,
                  setAlertConfig,
                  setError,
                  setIsLoading,
                  validateForm,
                  navigate,
                  passwordStrength,
                  setFieldErrors,
                })
              }
            >
              {/* Profile Section */}
              <div className="flex flex-col items-center space-y-4">
                <div className="relative w-32 h-32">
                  <img
                    src={imagePreview || 'https://placehold.co/200x200?text=Gambar+Toko'}
                    alt="Pratinjau toko"
                    className="w-full h-full object-cover rounded-full border-2 border-gray-200"
                  />
                  <motion.button
                    type="button"
                    className="absolute bottom-0 right-0 bg-[#F47321] hover:bg-[#D96218] text-white rounded-full p-2 transition-colors cursor-pointer"
                    onClick={() => setShowImageSourceOptions(!showImageSourceOptions)}
                    variants={buttonVariants}
                    whileHover={!(isLoading || locationLoading || !isCaptchaValid) ? 'hover' : {}}
                    whileTap={!(isLoading || locationLoading || !isCaptchaValid) ? 'tap' : {}}
                    disabled={isLoading || locationLoading || !isCaptchaValid}
                    aria-label="Pilih sumber gambar toko"
                  >
                    <Camera size={20} />
                  </motion.button>
                </div>
                <p className="text-sm text-gray-600 font-medium text-center">Gambar Toko</p>
                {showImageSourceOptions && (
                  <motion.div
                    className="bg-white shadow-lg rounded-lg p-4 w-48 z-10"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    <button
                      type="button"
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded"
                      onClick={() => {
                        fileInputRef.current.click();
                        setShowImageSourceOptions(false);
                      }}
                      disabled={isLoading || locationLoading || !isCaptchaValid}
                    >
                      Pilih dari File
                    </button>
                    <button
                      type="button"
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded"
                      onClick={startCamera}
                      disabled={isLoading || locationLoading || !isCaptchaValid}
                    >
                      Tangkap dari Kamera
                    </button>
                  </motion.div>
                )}
                <input
                  ref={fileInputRef}
                  className="hidden"
                  type="file"
                  name="storeImage"
                  accept="image/jpeg,image/png"
                  onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                  disabled={isLoading || locationLoading || !isCaptchaValid}
                />
                {videoRef.current?.srcObject && (
                  <div className="mt-4 space-y-2">
                    <video ref={videoRef} autoPlay className="w-64 h-48 rounded-lg border border-gray-200" />
                    <motion.button
                      type="button"
                      className="w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-2.5 rounded-[8px] transition-colors cursor-pointer"
                      onClick={captureImage}
                      variants={buttonVariants}
                      whileHover={!(isLoading || locationLoading || !isCaptchaValid) ? 'hover' : {}}
                      whileTap={!(isLoading || locationLoading || !isCaptchaValid) ? 'tap' : {}}
                      disabled={isLoading || locationLoading || !isCaptchaValid}
                    >
                      Tangkap Gambar
                    </motion.button>
                  </div>
                )}
                <canvas ref={canvasRef} className="hidden" width="640" height="480" />
                {fieldErrors.storeImage && (
                  <p className="text-xs text-red-500">{fieldErrors.storeImage}</p>
                )}
              </div>

              {/* Informasi Akun */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Informasi Akun</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Mail size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="contoh@domain.com"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                      />
                      {fieldErrors.email && (
                        <p id="email-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                      Nama Pemilik <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <User size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="name"
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="Nama Lengkap"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      />
                      {fieldErrors.name && (
                        <p id="name-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                      Kata Sandi <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Lock size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        value={formData.password}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="********"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      >
                        {showPassword ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.418 0-8-3.582-8-8s3.582-8 8-8c1.263 0 2.45.234 3.525.625M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p id="password-error" className="mt-1 text-xs text-red-500">
                        {fieldErrors.password}
                      </p>
                    )}
                    <RequiredPass
                      password={formData.password}
                      onStrengthChange={(strength) => handlePasswordStrengthChange(strength, setPasswordStrength)}
                    />
                  </div>
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                      Konfirmasi Kata Sandi <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Lock size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="confirmPassword"
                        type={showConfirmPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="********"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      >
                        {showConfirmPassword ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.418 0-8-3.582-8-8s3.582-8 8-8c1.263 0 2.45.234 3.525.625M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword && (
                      <p id="confirmPassword-error" className="mt-1 text-xs text-red-500">
                        {fieldErrors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Informasi Bisnis */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Informasi Bisnis</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="businessName" className="block text-sm font-medium text-gray-700">
                      Nama Bisnis <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Briefcase size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="businessName"
                        type="text"
                        name="businessName"
                        value={formData.businessName}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="Nama Bisnis Anda"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      />
                      {fieldErrors.businessName && (
                        <p id="businessName-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.businessName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                      Nomor Telepon <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Phone size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="081234567890"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                      />
                      {fieldErrors.phone && (
                        <p id="phone-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="storeName" className="block text-sm font-medium text-gray-700">
                      Nama Toko <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Store size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="storeName"
                        type="text"
                        name="storeName"
                        value={formData.storeName}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="Nama Toko Anda"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      />
                      {fieldErrors.storeName && (
                        <p id="storeName-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.storeName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="storeAddress" className="block text-sm font-medium text-gray-700">
                      Alamat Toko <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-4 text-gray-400" />
                      <textarea
                        id="storeAddress"
                        name="storeAddress"
                        value={formData.storeAddress}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300 resize-none"
                        placeholder="Alamat lengkap toko Anda"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        rows={3}
                      />
                      {fieldErrors.storeAddress && (
                        <p id="storeAddress-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.storeAddress}
                        </p>
                      )}
                    </div>
                    <motion.button
                      type="button"
                      className="mt-2 w-full bg-[#24333C] hover:bg-[#1B272E] text-[#FFEEB3] font-bold py-2.5 rounded-[8px] transition-colors cursor-pointer"
                      onClick={() => getLocationAndAddress({ setFormData, setError, setLocationLoading })}
                      variants={buttonVariants}
                      whileHover={!(isLoading || locationLoading || !isCaptchaValid) ? 'hover' : {}}
                      whileTap={!(isLoading || locationLoading || !isCaptchaValid) ? 'tap' : {}}
                      disabled={isLoading || locationLoading || !isCaptchaValid}
                    >
                      {locationLoading ? (
                        <span className="flex items-center justify-center">
                          <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Memuat Lokasi...
                        </span>
                      ) : (
                        'Isi Otomatis Alamat & Koordinat'
                      )}
                    </motion.button>
                  </div>
                  <div>
                    <label htmlFor="provinsi_id" className="block text-sm font-medium text-gray-700">
                      Provinsi <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <select
                        id="provinsi_id"
                        name="provinsi_id"
                        value={formData.provinsi_id}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        required
                        disabled={isLoading || locationLoading || provinceOptions.length === 0 || !isCaptchaValid}
                      >
                        {provinceOptions.map((option) => (
                          <option key={option.key} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.provinsi_id && (
                        <p id="provinsi_id-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.provinsi_id}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="kota_id" className="block text-sm font-medium text-gray-700">
                      Kabupaten/Kota <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <select
                        id="kota_id"
                        name="kota_id"
                        value={formData.kota_id}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        required
                        disabled={isLoading || locationLoading || regencyOptions.length === 0 || !isCaptchaValid}
                      >
                        {regencyOptions.map((option) => (
                          <option key={option.key} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.kota_id && (
                        <p id="kota_id-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.kota_id}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="kecamatan_id" className="block text-sm font-medium text-gray-700">
                      Kecamatan <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <select
                        id="kecamatan_id"
                        name="kecamatan_id"
                        value={formData.kecamatan_id}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        required
                        disabled={isLoading || locationLoading || districtOptions.length === 0 || !isCaptchaValid}
                      >
                        {districtOptions.map((option) => (
                          <option key={option.key} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.kecamatan_id && (
                        <p id="kecamatan_id-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.kecamatan_id}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="kelurahan_id" className="block text-sm font-medium text-gray-700">
                      Kelurahan <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <select
                        id="kelurahan_id"
                        name="kelurahan_id"
                        value={formData.kelurahan_id}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        required
                        disabled={isLoading || locationLoading || villageOptions.length === 0 || !isCaptchaValid}
                      >
                        {villageOptions.map((option) => (
                          <option key={option.key} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.kelurahan_id && (
                        <p id="kelurahan_id-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.kelurahan_id}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="latitude" className="block text-sm font-medium text-gray-700">
                      Latitude <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="latitude"
                        type="number"
                        name="latitude"
                        value={formData.latitude}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="-12.345678"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      />
                      {fieldErrors.latitude && (
                        <p id="latitude-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.latitude}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="longitude" className="block text-sm font-medium text-gray-700">
                      Longitude <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <MapPin size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="longitude"
                        type="number"
                        name="longitude"
                        value={formData.longitude}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="123.456789"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      />
                      {fieldErrors.longitude && (
                        <p id="longitude-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.longitude}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Pengiriman Tersedia <span className="text-red-500">*</span>
                    </label>
                    <div className="mt-2 flex space-x-6">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="delivery"
                          className="h-5 w-5 text-yellow-400 focus:ring-yellow-400"
                          checked={formData.is_delivery_available === true}
                          onChange={() => handleDeliveryAvailabilityChange(true)}
                          disabled={isLoading || locationLoading || !isCaptchaValid}
                        />
                        <span className="ml-2 text-sm text-gray-700">Bersedia Mengirim Paket</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="delivery"
                          className="h-5 w-5 text-yellow-400 focus:ring-yellow-400"
                          checked={formData.is_delivery_available === false}
                          onChange={() => handleDeliveryAvailabilityChange(false)}
                          disabled={isLoading || locationLoading || !isCaptchaValid}
                        />
                        <span className="ml-2 text-sm text-gray-700">Tidak Bersedia Mengirim Paket</span>
                      </label>
                    </div>
                  </div>
                  {formData.is_delivery_available && (
                    <div>
                      <label htmlFor="delivery_fee" className="block text-sm font-medium text-gray-700">
                        Biaya Pengiriman <span className="text-red-500">*</span>
                      </label>
                      <div className="relative mt-1">
                        <DollarSign size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                          id="delivery_fee"
                          type="number"
                          name="delivery_fee"
                          value={formData.delivery_fee}
                          onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                          className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                          placeholder="50000"
                          required
                          disabled={isLoading || locationLoading || !isCaptchaValid}
                        />
                        {fieldErrors.delivery_fee && (
                          <p id="delivery_fee-error" className="mt-1 text-xs text-red-500">
                            {fieldErrors.delivery_fee}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Informasi Rekening Bank */}
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Informasi Rekening Bank</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pin" className="block text-sm font-medium text-gray-700">
                      PIN <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-1">
                      <Lock size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="pin"
                        type={showPin ? 'text' : 'password'}
                        name="pin"
                        value={formData.pin}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="123456"
                        required
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        maxLength={6}
                        aria-describedby={fieldErrors.pin ? 'pin-error' : undefined}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                      >
                        {showPin ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.418 0-8-3.582-8-8s3.582-8 8-8c1.263 0 2.45.234 3.525.625M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3l18 18" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {fieldErrors.pin && (
                      <p id="pin-error" className="mt-1 text-xs text-red-500">
                        {fieldErrors.pin}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="bankCode" className="block text-sm font-medium text-gray-700">
                      Kode Bank
                    </label>
                    <div className="relative mt-1">
                      <CreditCard size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <Select
                        id="bankCode"
                        name="bankCode"
                        value={bankCodes.find((bank) => bank.value === formData.bankCode) || null}
                        onChange={handleBankCodeChange}
                        options={bankCodes}
                        components={{ Option: CustomOption, SingleValue: CustomSingleValue }}
                        styles={selectStyles}
                        isDisabled={isLoading || locationLoading || bankCodesLoading || !isCaptchaValid}
                        placeholder={bankCodesLoading ? 'Memuat bank...' : 'Pilih Bank'}
                        isClearable
                        isLoading={bankCodesLoading}
                        noOptionsMessage={() => 'Tidak ada bank tersedia'}
                        className="w-full"
                        aria-describedby={fieldErrors.bankCode ? 'bankCode-error' : undefined}
                      />
                      {fieldErrors.bankCode && (
                        <p id="bankCode-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.bankCode}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="accountHolderName" className="block text-sm font-medium text-gray-700">
                      Nama Pemilik Rekening
                    </label>
                    <div className="relative mt-1">
                      <User size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="accountHolderName"
                        type="text"
                        name="accountHolderName"
                        value={formData.accountHolderName}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="Nama Pemilik Rekening"
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.accountHolderName ? 'accountHolderName-error' : undefined}
                      />
                      {fieldErrors.accountHolderName && (
                        <p id="accountHolderName-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.accountHolderName}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="accountNumber" className="block text-sm font-medium text-gray-700">
                      Nomor Rekening
                    </label>
                    <div className="relative mt-1">
                      <CreditCard size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        id="accountNumber"
                        type="text"
                        name="accountNumber"
                        value={formData.accountNumber}
                        onChange={(e) => handleInputChange(e, { setFormData, setFieldErrors, formData })}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all duration-300"
                        placeholder="1234567890"
                        disabled={isLoading || locationLoading || !isCaptchaValid}
                        aria-describedby={fieldErrors.accountNumber ? 'accountNumber-error' : undefined}
                      />
                      {fieldErrors.accountNumber && (
                        <p id="accountNumber-error" className="mt-1 text-xs text-red-500">
                          {fieldErrors.accountNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tombol Submit */}
              <motion.button
                type="submit"
                className={`w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer ${
                  isLoading || locationLoading || !isCaptchaValid ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                variants={buttonVariants}
                whileHover={!(isLoading || locationLoading || !isCaptchaValid) ? 'hover' : {}}
                whileTap={!(isLoading || locationLoading || !isCaptchaValid) ? 'tap' : {}}
                disabled={isLoading || locationLoading || !isCaptchaValid}
              >
                {isLoading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Mendaftar...
                  </span>
                ) : (
                  'Daftar Sekarang'
                )}
              </motion.button>
            </form>
          </div>
        </div>

        {/* Footer Links */}
        <div className="text-center space-y-4">
          <p className="text-sm text-gray-600">
            Ingin mendaftar sebagai pengguna biasa?{' '}
            <button
              onClick={handleUserRegisterClick}
              className="text-yellow-500 hover:text-yellow-600 font-semibold"
              disabled={isLoading || locationLoading || !isCaptchaValid}
            >
              Daftar di sini
            </button>
          </p>
          <p className="text-sm text-gray-600">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-yellow-500 hover:text-yellow-600 font-semibold">
              Masuk
            </Link>
          </p>
        </div>
      </div>
    </FormAuth>
  );
};

export default RegisterSeller;