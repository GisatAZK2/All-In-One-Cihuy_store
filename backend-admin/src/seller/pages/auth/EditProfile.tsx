
import { Link, useNavigate } from 'react-router-dom';
import { Camera, Edit, Eye, EyeOff, Loader2, Save, X } from 'lucide-react';

// Components and hooks
import Select from 'react-select';
import useEditProfile from '../../hooks/auth/useEditProfile';
import { translations } from '../../translations/EditProfileTranslate';
import ReCaptcha from '../../ui/ReCaptcha';

const EditProfile = () => {
  // Destructure hook values
  const {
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
    regionLoading,
    theme,
    language,
    showPin,
    togglePinVisibility,
    fileInputRef,
    pinInputRef,
    setFormData,
    handleInputChange,
    handleCaptchaChange,
    handleImageClick,
    handleImageError,
    handleSubmit,
  } = useEditProfile();

  const navigate = useNavigate();

  // Navigate to finance page for PIN editing
  const handlePinNavigation = () => {
    navigate('/finance');
  };

  // Custom Option for react-select with bank logo
  const CustomOption = ({ innerProps, label, data }) => (
    <div {...innerProps} className="flex items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer">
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

  // Custom SingleValue for react-select with bank logo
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

  // React-select styles for theme consistency
  const selectStyles = {
    control: (provided) => ({
      ...provided,
      backgroundColor: theme === 'dark' ? '#374151' : '#fff',
      borderColor: theme === 'dark' ? '#4b5563' : '#d1d5db',
      color: theme === 'dark' ? '#f3f4f6' : '#1f2937',
      '&:hover': {
        borderColor: theme === 'dark' ? '#6b7280' : '#9ca3af',
      },
      boxShadow: 'none',
      padding: '0.25rem',
    }),
    menu: (provided) => ({
      ...provided,
      backgroundColor: theme === 'dark' ? '#374151' : '#fff',
      color: theme === 'dark' ? '#f3f4f6' : '#1f2937',
    }),
    option: (provided, state) => ({
      ...provided,
      backgroundColor: state.isSelected
        ? theme === 'dark' ? '#4b5563' : '#fef08a'
        : theme === 'dark' ? '#374151' : '#fff',
      color: state.isSelected ? (theme === 'dark' ? '#f3f4f6' : '#1f2937') : theme === 'dark' ? '#f3f4f6' : '#1f2937',
      '&:hover': {
        backgroundColor: theme === 'dark' ? '#4b5563' : '#f3f4f6',
      },
    }),
    singleValue: (provided) => ({
      ...provided,
      color: theme === 'dark' ? '#f3f4f6' : '#1f2937',
    }),
    placeholder: (provided) => ({
      ...provided,
      color: theme === 'dark' ? '#9ca3af' : '#6b7280',
    }),
  };

  // Handle bank code selection
  const handleBankCodeChange = (selectedOption) => {
    setFormData((prev) => ({
      ...prev,
      bank_code: selectedOption ? selectedOption.value : '',
    }));
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className={`rounded-xl shadow-lg overflow-hidden ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
          {loading ? (
            // Loading state UI
            <div className="flex flex-col lg:flex-row gap-6">
              <div className={`lg:sticky lg:top-6 lg:h-fit w-full lg:w-80 p-6 flex flex-col items-center ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-gray-200 animate-pulse"></div>
                <div className="mt-4 h-10 w-32 bg-gray-200 rounded-lg animate-pulse"></div>
                <div className="mt-6 w-full max-w-xs">
                  <div className={`p-4 rounded-lg shadow-sm border ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'}`}>
                    <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-2"></div>
                    <div className="space-y-2">
                      <div>
                        <div className="h-3 w-16 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-40 bg-gray-200 rounded animate-pulse mt-1"></div>
                      </div>
                      <div>
                        <div className="h-3 w-16 bg-gray-200 rounded animate-pulse"></div>
                        <div className="h-4 w-40 bg-gray-200 rounded animate-pulse mt-1"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="w-full lg:flex-1 p-6 sm:p-8">
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[...Array(12)].map((_, i) => (
                      <div key={i} className={i >= 10 ? 'md:col-span-2' : ''}>
                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse mb-1"></div>
                        <div className="h-10 w-full bg-gray-200 rounded-lg animate-pulse"></div>
                      </div>
                    ))}
                  </div>
                  <div className="pt-4">
                    <div className="h-10 w-64 bg-gray-200 rounded animate-pulse"></div>
                  </div>
                  <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t border-gray-200">
                    <div className="h-10 w-24 bg-gray-200 rounded-lg animate-pulse"></div>
                    <div className="h-10 w-36 bg-gray-200 rounded-lg animate-pulse"></div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Main form UI
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Profile picture section */}
              <div className={`lg:sticky lg:top-6 lg:h-fit w-full lg:w-80 p-6 flex flex-col items-center ${theme === 'dark' ? 'bg-gray-800' : 'bg-gray-50'}`}>
                <div className="relative group w-full max-w-xs">
                  <div
                    className="w-40 h-40 sm:w-48 sm:h-48 rounded-full overflow-hidden border-4 border-yellow-400 shadow-md cursor-pointer mx-auto"
                    onClick={handleImageClick}
                  >
                    <img
                      src={storeImageUrl || 'https://placehold.co/200x200?text=Store+Photo'}
                      alt={translations[language].title}
                      className="w-full h-full object-cover"
                      onError={handleImageError}
                    />
                    {loading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
                        <Loader2 className="animate-spin h-8 w-8 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="bg-black bg-opacity-50 rounded-full p-2">
                      <Camera className="h-6 w-6 text-white" />
                    </div>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  id="store_image_url"
                  name="store_image_url"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleInputChange}
                  disabled={loading}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleImageClick}
                  disabled={loading}
                  className="mt-4 px-4 py-2 bg-[#F47321] text-white rounded-[8px] hover:bg-[#D96218] transition-colors text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {translations[language].changeProfilePicture}
                </button>

                {/* Account info card */}
                <div className="mt-6 w-full max-w-xs">
                  <div className={`p-4 rounded-lg shadow-sm border ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-white border-gray-200'}`}>
                    <h3 className={`font-medium mb-2 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                      {translations[language].accountInfo}
                    </h3>
                    <div className="space-y-2">
                      <div>
                        <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {translations[language].emailLabel}
                        </p>
                        <p className={`text-sm font-medium break-words ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                          {email}
                        </p>
                      </div>
                      <div>
                        <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {translations[language].statusLabel}
                        </p>
                        <p className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                          {isGoogleLogin ? translations[language].statusGoogle : translations[language].statusEmailPassword}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Form section */}
              <div className="w-full lg:flex-1 p-6 sm:p-8">
                {error && (
                  <div className={`border-l-4 p-4 rounded mb-6 ${theme === 'dark' ? 'bg-red-900 border-red-500 text-red-200' : 'bg-red-100 border-red-500 text-red-700'}`}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">
                  {/* Store Information */}
                  <div>
                    <h2 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                      {translations[language].storeInformation}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="name" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].ownerNameLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="name"
                          name="name"
                          type="text"
                          required
                          value={formData.name}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].ownerNamePlaceholder}
                        />
                      </div>
                      <div>
                        <label htmlFor="business_name" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].businessNameLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="business_name"
                          name="business_name"
                          type="text"
                          required
                          value={formData.business_name}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].businessNamePlaceholder}
                        />
                      </div>
                      <div>
                        <label htmlFor="phone" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].phoneLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="phone"
                          name="phone"
                          type="tel"
                          required
                          value={formData.phone}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].phonePlaceholder}
                        />
                      </div>
                      <div>
                        <label htmlFor="store_name" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].storeNameLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="store_name"
                          name="store_name"
                          type="text"
                          required
                          value={formData.store_name}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].storeNamePlaceholder}
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label htmlFor="store_address" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].storeAddressLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="store_address"
                          name="store_address"
                          type="text"
                          required
                          value={formData.store_address}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].storeAddressPlaceholder}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Region Information */}
                  <div>
                    <h2 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                      {translations[language].region}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="provinsi" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].provinceLabel} <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="provinsi"
                          name="provinsi"
                          value={formData.provinsi}
                          onChange={handleInputChange}
                          disabled={loading || regionLoading.provinces}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                        >
                          <option value="">{translations[language].provincePlaceholder}</option>
                          {provinces.map((prov) => (
                            <option key={prov.id} value={prov.name}>
                              {prov.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="kabupaten" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].regencyLabel} <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="kabupaten"
                          name="kabupaten"
                          value={formData.kabupaten}
                          onChange={handleInputChange}
                          disabled={loading || regionLoading.regencies || !formData.provinsi_id}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                        >
                          <option value="">{translations[language].regencyPlaceholder}</option>
                          {regencies.map((reg) => (
                            <option key={reg.id} value={reg.name}>
                              {reg.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="kecamatan" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].districtLabel} <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="kecamatan"
                          name="kecamatan"
                          value={formData.kecamatan}
                          onChange={handleInputChange}
                          disabled={loading || regionLoading.districts || !formData.kabupaten_id}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                        >
                          <option value="">{translations[language].districtPlaceholder}</option>
                          {districts.map((dist) => (
                            <option key={dist.id} value={dist.name}>
                              {dist.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="kelurahan" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].villageLabel} <span className="text-red-500">*</span>
                        </label>
                        <select
                          id="kelurahan"
                          name="kelurahan"
                          value={formData.kelurahan}
                          onChange={handleInputChange}
                          disabled={loading || regionLoading.villages || !formData.kecamatan_id}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                        >
                          <option value="">{translations[language].villagePlaceholder}</option>
                          {villages.map((vil) => (
                            <option key={vil.id} value={vil.name}>
                              {vil.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="latitude" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].latitudeLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="latitude"
                          name="latitude"
                          type="text"
                          required
                          value={formData.latitude}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].latitudePlaceholder}
                        />
                      </div>
                      <div>
                        <label htmlFor="longitude" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].longitudeLabel} <span className="text-red-500">*</span>
                        </label>
                        <input
                          id="longitude"
                          name="longitude"
                          type="text"
                          required
                          value={formData.longitude}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].longitudePlaceholder}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Delivery and Bank Information */}
                  <div>
                    <h2 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                      {translations[language].deliveryAndBankInfo}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-4 space-y-2 sm:space-y-0">
                          <div className="flex items-center">
                            <input
                              id="is_delivery_available"
                              name="is_delivery_available"
                              type="checkbox"
                              checked={formData.is_delivery_available}
                              onChange={handleInputChange}
                              disabled={loading}
                              className={`h-4 w-4 text-yellow-600 focus:ring-yellow-500 border-gray-300 rounded ${theme === 'dark' ? 'bg-gray-700 border-gray-600' : ''}`}
                            />
                            <label htmlFor="is_delivery_available" className={`ml-2 text-sm font-medium ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                              {translations[language].deliveryAvailableLabel}
                            </label>
                          </div>
                          <div className="flex-1">
                            <label htmlFor="delivery_fee" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                              {translations[language].deliveryFeeLabel} {formData.is_delivery_available && <span className="text-red-500">*</span>}
                            </label>
                            <input
                              id="delivery_fee"
                              name="delivery_fee"
                              type="number"
                              value={formData.delivery_fee}
                              onChange={handleInputChange}
                              disabled={loading || !formData.is_delivery_available}
                              className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                              placeholder={translations[language].deliveryFeePlaceholder}
                              min="0"
                            />
                          </div>
                        </div>
                      </div>
                      <div>
                        <label htmlFor="pin" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].pinLabel}
                        </label>
                        <div className="relative">
                          <input
                            ref={pinInputRef}
                            id="pin"
                            name="pin"
                            type={showPin ? 'text' : 'password'}
                            value={formData.pin}
                            disabled={true}
                            onClick={handlePinNavigation}
                            className={`block w-full px-4 py-2 pr-20 border rounded-lg cursor-pointer ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                            placeholder={translations[language].pinPlaceholder}
                          />
                          <button
                            type="button"
                            onClick={togglePinVisibility}
                            className={`absolute inset-y-0 right-10 flex items-center px-2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
                            aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                            aria-pressed={showPin}
                          >
                            {showPin ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </button>
                          <button
                            type="button"
                            onClick={handlePinNavigation}
                            className={`absolute inset-y-0 right-0 pr-3 flex items-center ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}
                            aria-label={translations[language].editPin}
                          >
                            <Edit className="h-5 w-5" />
                          </button>
                        </div>
                        <p className={`text-xs mt-1 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                          {translations[language].pinNotEditable}
                        </p>
                      </div>
                      <div>
                        <label htmlFor="bank_code" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].bankCodeLabel}
                        </label>
                        <Select
                          id="bank_code"
                          name="bank_code"
                          value={bankCodes.find((bank) => bank.value === formData.bank_code) || null}
                          onChange={handleBankCodeChange}
                          options={bankCodes}
                          components={{ Option: CustomOption, SingleValue: CustomSingleValue }}
                          styles={selectStyles}
                          isDisabled={loading || bankCodesLoading}
                          placeholder={translations[language].bankCodePlaceholder}
                          isClearable
                          isLoading={bankCodesLoading}
                          noOptionsMessage={() => translations[language].noBankOptions || 'No banks available'}
                        />
                      </div>
                      <div>
                        <label htmlFor="account_holder_name" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].accountHolderNameLabel}
                        </label>
                        <input
                          id="account_holder_name"
                          name="account_holder_name"
                          type="text"
                          value={formData.account_holder_name}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].accountHolderNamePlaceholder}
                        />
                      </div>
                      <div>
                        <label htmlFor="account_number" className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-gray-200' : 'text-gray-700'}`}>
                          {translations[language].accountNumberLabel}
                        </label>
                        <input
                          id="account_number"
                          name="account_number"
                          type="text"
                          value={formData.account_number}
                          onChange={handleInputChange}
                          disabled={loading}
                          className={`block w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'border-gray-300 text-gray-900 disabled:bg-gray-100'}`}
                          placeholder={translations[language].accountNumberPlaceholder}
                        />
                      </div>
                    </div>
                  </div>

                  {/* CAPTCHA */}
                  <div className="pt-4">
                    <ReCaptcha
                      sitekey={(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '')}
                      onCaptchaChange={handleCaptchaChange}
                      ariaLabel={translations[language].captchaLabel}
                      theme={theme}
                    />
                  </div>

                  {/* Form actions */}
                  <div className={`flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-6 border-t ${theme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
                    <Link
                      to="/dashboard"
                      className={`flex items-center justify-center px-6 py-3 border rounded-lg transition-colors font-medium text-center ${theme === 'dark' ? 'border-gray-600 text-gray-200 hover:bg-gray-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'}`}
                    >
                      <X className="h-5 w-5 mr-2" />
                      {translations[language].cancelButton}
                    </Link>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex items-center justify-center px-6 py-2.5 rounded-[8px] transition-colors text-xs font-bold bg-[#F47321] text-white hover:bg-[#D96218] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="animate-spin h-5 w-5 mr-2" />
                          {translations[language].processing}
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5 mr-2" />
                          {translations[language].saveButton}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditProfile;
