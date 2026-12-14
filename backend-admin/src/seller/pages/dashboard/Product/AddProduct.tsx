import { memo, useState, useEffect } from 'react';
import { Upload, X, Plus, Save, Eye, Info } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { translations } from '../../../translations/ProductTranslate';
import { getButtonStyles, FALLBACK_CATEGORY_IMAGE, FALLBACK_PRODUCT_IMAGE } from '../../../utils/ProductUtils';
import useAddProduct from '../../../hooks/Product/useAddProduct';
import { useNavigate } from 'react-router-dom';

// Reusable Input Component
const InputField = ({ label, name, type = 'text', value, onChange, placeholder, required, theme, min }: any) => (
  <div>
    <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
      {type === 'number' && (
        <span className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>Rp</span>
      )}
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        min={min}
        className={`w-full ${type === 'number' ? 'pl-8' : 'px-3'} py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'border-gray-300 placeholder-gray-400'}`}
        placeholder={placeholder}
      />
    </div>
  </div>
);

// Memoized VariantCard Component
const VariantCard = memo(({ variant, index, updateVariant, removeVariant, handleVariantImageUpload, removeVariantImage, currentTheme, currentLanguage, setSelectedImage }: any) => {
  const [localVariant, setLocalVariant] = useState(variant);

  // Sync local state with parent variant prop when it changes
  useEffect(() => {
    setLocalVariant(variant);
  }, [variant]);

  const handleLocalChange = (field, value) => {
    const updated = { ...localVariant, [field]: value };
    setLocalVariant(updated);
    updateVariant(index, updated); // Update parent state
  };

  // Get image source for preview
  const getImageSrc = () => {
    if (localVariant.image instanceof File) {
      return URL.createObjectURL(localVariant.image);
    }
    return localVariant.image || FALLBACK_PRODUCT_IMAGE;
  };

  return (
    <div className={`border rounded-lg p-3 mb-3 ${currentTheme === 'dark' ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50'}`}>
      <div className="flex items-center justify-between mb-3">
        <input
          type="text"
          placeholder={translations[currentLanguage].variantNamePlaceholder}
          value={localVariant.name}
          onChange={(e) => handleLocalChange('name', e.target.value)}
          className={`flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'border-gray-300 placeholder-gray-400'}`}
          required
        />
        <button
          type="button"
          onClick={() => removeVariant(index)}
          className={`ml-2 p-1 rounded-lg transition-all ${currentTheme === 'dark' ? 'text-red-400 hover:bg-red-900' : 'text-red-500 hover:bg-red-50'}`}
          aria-label={translations[currentLanguage].removeVariant}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField
          label={translations[currentLanguage].variantPrice}
          type="number"
          value={localVariant.price}
          onChange={(e) => handleLocalChange('price', e.target.value)}
          placeholder="0"
          required
          theme={currentTheme}
          min="0"
        />
        <InputField
          label={translations[currentLanguage].variantStock}
          type="number"
          value={localVariant.stock}
          onChange={(e) => handleLocalChange('stock', e.target.value)}
          placeholder="0"
          required
          theme={currentTheme}
          min="0"
        />
      </div>
      <div className="mt-3">
        <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
          {translations[currentLanguage].variantImage}
        </label>
        <div className="relative">
          {localVariant.image ? (
            <div className="flex items-center gap-2">
              <img
                src={getImageSrc()}
                alt={`${translations[currentLanguage].variantName} ${index + 1}`}
                className={`w-12 h-12 object-cover rounded-lg border cursor-pointer transition-all duration-200 hover:scale-105 ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}
                onClick={() => setSelectedImage({ url: getImageSrc(), title: `${translations[currentLanguage].variantName} ${index + 1}` })}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                }}
                onLoad={() => {
                  if (localVariant.image instanceof File) {
                    URL.revokeObjectURL(getImageSrc());
                  }
                }}
              />
              <button
                type="button"
                onClick={() => removeVariantImage(index)}
                className={`p-1 rounded-lg transition-all ${currentTheme === 'dark' ? 'text-red-400 hover:bg-red-900' : 'text-red-500 hover:bg-red-50'}`}
                aria-label={translations[currentLanguage].removeImage}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className={`block w-full text-sm rounded-lg border cursor-pointer transition-all ${currentTheme === 'dark' ? 'bg-gray-900 border-gray-600 text-gray-500 hover:bg-gray-800' : 'bg-gray-50 border-gray-300 text-gray-500 hover:bg-gray-100'}`}>
              <div className="flex items-center justify-center px-3 py-2">
                <span className="text-sm">{translations[currentLanguage].uploadVariantImage}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    handleVariantImageUpload(e, index);
                    const file = e.target.files[0];
                    if (file) {
                      setLocalVariant((prev) => ({ ...prev, image: file }));
                      updateVariant(index, { ...localVariant, image: file });
                    }
                  }}
                  className="hidden"
                />
              </div>
            </label>
          )}
        </div>
      </div>
    </div>
  );
});

// Draft Card Component
const DraftCard = ({ draft, handleSubmitDraft, handleDeleteDraft, currentTheme, currentLanguage, loading, setSelectedImage }) => (
  <div className={`rounded-lg shadow-md p-3 flex items-center gap-3 ${currentTheme === 'dark' ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'}`}>
    <img
      src={draft.productImages[0] || FALLBACK_PRODUCT_IMAGE}
      alt={draft.productName}
      className="w-24 h-24 object-cover rounded-md cursor-pointer transition-all duration-200 hover:scale-105"
      onError={(e) => (e.currentTarget.src = FALLBACK_PRODUCT_IMAGE)}
      onClick={() => setSelectedImage({ url: draft.productImages[0] || FALLBACK_PRODUCT_IMAGE, title: draft.productName })}
    />
    <div className="flex-1 flex flex-col justify-center">
      <h3 className={`text-sm font-semibold truncate ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
        {draft.productName}
      </h3>
      <p className={`text-xs line-clamp-2 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
        {draft.productDescription}
      </p>
      <p className={`text-sm font-medium mt-1 ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
        Rp {draft.variants.length > 0 ? draft.variants[0].price : draft.productPrice}
      </p>
    </div>
    <div className="flex flex-col gap-2">
      <button
        onClick={() => handleSubmitDraft(draft)}
        disabled={loading}
        className={getButtonStyles(currentTheme, 'yellow', loading)}
        aria-label={translations[currentLanguage].publishDraft}
      >
        {loading ? translations[currentLanguage].loading : translations[currentLanguage].publishDraft}
      </button>
      <button
        onClick={() => handleDeleteDraft(draft.id)}
        className={getButtonStyles(currentTheme, 'red', false)}
        aria-label={translations[currentLanguage].deleteDraft}
      >
        {translations[currentLanguage].deleteDraft}
      </button>
    </div>
  </div>
);

const AddProduct = () => {
  const navigate = useNavigate();
  const {
    categories,
    loading,
    useVariants,
    isDropdownOpen,
    showDrafts,
    showInfoModal,
    drafts,
    currentTheme,
    currentLanguage,
    selectedImage,
    formData,
    dropdownRef,
    infoModalRef,
    handleInputChange,
    handleCategorySelect,
    handleImageUpload,
    removeImage,
    toggleVariants,
    addVariant,
    removeVariant,
    updateVariant,
    handleVariantImageUpload,
    removeVariantImage,
    handleSaveDraft,
    handleSubmitDraft,
    handleDeleteDraft,
    handleSubmit,
    setSelectedImage,
    setShowDrafts,
    setShowInfoModal,
    setIsDropdownOpen,
  } = useAddProduct();

  return (
    <div className={`flex min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="flex-1 flex flex-col">
        <main className="flex-1 overflow-auto p-3">
          <div className="max-w-[90%] mx-auto">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
              <div className="relative flex items-center gap-2">
                <h1 className={`text-xl md:text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  {translations[currentLanguage].addProduct}
                </h1>
                <button
                  onClick={() => setShowInfoModal(!showInfoModal)}
                  className={`transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'}`}
                  aria-label={translations[currentLanguage].infoAriaLabel}
                >
                  <Info className="h-5 w-5" />
                </button>
                {showInfoModal && (
                  <div
                    className={`fixed top-4 right-4 max-w-[320px] rounded-lg shadow-md border p-4 z-50 transition-opacity duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
                    ref={infoModalRef}
                  >
                    <div className="flex justify-between items-center mb-3">
                      <h3 className={`text-sm font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                        {translations[currentLanguage].usageGuide}
                      </h3>
                      <button
                        onClick={() => setShowInfoModal(false)}
                        className={`p-1 rounded-lg transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                        aria-label={translations[currentLanguage].close}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <ol className={`list-decimal pl-4 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} space-y-2`}>
                      {translations[currentLanguage].guideItems.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ol>
                    <div
                      className={`absolute -top-2 right-4 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`}
                    />
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <button
                  onClick={handleSaveDraft}
                  disabled={loading}
                  className={getButtonStyles(currentTheme, 'gray', loading)}
                  aria-label={translations[currentLanguage].saveDraft}
                >
                  <Save className="h-4 w-4" />
                  <span>{translations[currentLanguage].saveDraft}</span>
                  {loading && <div className="animate-spin h-4 w-4 border-2 border-yellow-500 border-t-transparent rounded-full"></div>}
                </button>
                <button
                  onClick={() => setShowDrafts(true)}
                  className={getButtonStyles(currentTheme, 'gray', false)}
                  aria-label={translations[currentLanguage].viewDrafts}
                >
                  <Eye className="h-4 w-4" />
                  <span>{translations[currentLanguage].viewDrafts}</span>
                </button>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  {/* Product Info */}
                  <div className={`rounded-xl shadow-sm border p-3 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>{translations[currentLanguage].productInfo}</h2>
                    <div className="space-y-4">
                      <InputField
                        label={translations[currentLanguage].productName}
                        name="productName"
                        value={formData.productName}
                        onChange={handleInputChange}
                        placeholder={translations[currentLanguage].productNamePlaceholder}
                        required
                        theme={currentTheme}
                      />
                      <div>
                        <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
                          {translations[currentLanguage].category} <span className="text-red-500">*</span>
                        </label>
                        <div className="relative" ref={dropdownRef}>
                          <button
                            type="button"
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            className={`w-full px-3 py-2 border rounded-lg text-left focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all flex items-center justify-between text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-300'}`}
                            aria-expanded={isDropdownOpen}
                            aria-haspopup="listbox"
                          >
                            <div className="flex items-center gap-2">
                              {formData.category_id && categories.find((cat) => cat.id === formData.category_id)?.image_url && (
                                <img
                                  src={categories.find((cat) => cat.id === formData.category_id).image_url}
                                  alt={categories.find((cat) => cat.id === formData.category_id).name}
                                  className="w-5 h-5 object-contain"
                                  onError={(e) => (e.currentTarget.src = FALLBACK_CATEGORY_IMAGE)}
                                />
                              )}
                              <span className={`truncate ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                                {formData.category_id
                                  ? categories.find((cat) => cat.id === formData.category_id)?.name || translations[currentLanguage].selectCategory
                                  : translations[currentLanguage].selectCategory}
                              </span>
                            </div>
                            <svg
                              className={`w-4 h-4 transform transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {isDropdownOpen && (
                            <div className={`absolute z-10 w-full mt-1 rounded-lg shadow-lg max-h-60 overflow-y-auto ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-300'}`}>
                              <ul className="py-1">
                                {categories.map((category) => (
                                  <li
                                    key={category.id}
                                    onClick={() => handleCategorySelect(category.id)}
                                    className={`flex items-center px-3 py-2 hover:bg-yellow-50 cursor-pointer transition-all text-sm ${currentTheme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'text-gray-700'}`}
                                    role="option"
                                    aria-selected={formData.category_id === category.id}
                                  >
                                    <img
                                      src={category.image_url || FALLBACK_CATEGORY_IMAGE}
                                      alt={category.name}
                                      className="w-5 h-5 mr-2 object-contain"
                                      onError={(e) => (e.currentTarget.src = FALLBACK_CATEGORY_IMAGE)}
                                    />
                                    <span className="truncate">{category.name}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-1`}>
                          {translations[currentLanguage].description} <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          name="productDescription"
                          required
                          rows={5}
                          value={formData.productDescription}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 transition-all text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'border-gray-300 placeholder-gray-400'}`}
                          placeholder={translations[currentLanguage].descriptionPlaceholder}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Product Images */}
                  <div className={`rounded-xl shadow-sm border p-3 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>{translations[currentLanguage].productImages}</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                      {formData.productImages.map((image, index) => (
                        <div key={index} className="relative aspect-square group">
                          <img
                            src={URL.createObjectURL(image)}
                            alt={image.name}
                            className={`w-full h-full object-cover rounded-lg border cursor-pointer transition-transform group-hover:scale-105 ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}
                            onClick={() => setSelectedImage({ url: URL.createObjectURL(image), title: `${formData.productName || 'Product'} Image ${index + 1}` })}
                            onLoad={() => URL.revokeObjectURL(URL.createObjectURL(image))}
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            aria-label={translations[currentLanguage].removeImage}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <label className={`block border-2 border-dashed rounded-lg p-4 text-center hover:border-yellow-400 transition-all cursor-pointer ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'}`}>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <Upload className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                        <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>{translations[currentLanguage].uploadImages}</p>
                        <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>{translations[currentLanguage].imageConstraints}</p>
                      </div>
                    </label>
                  </div>

                  {/* Variants */}
                  <div className={`rounded-xl shadow-sm border p-3 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>{translations[currentLanguage].variants}</h2>
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={useVariants}
                          onChange={toggleVariants}
                          className={`h-4 w-4 text-yellow-500 focus:ring-yellow-400 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'}`}
                        />
                        <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{translations[currentLanguage].useVariants}</span>
                      </label>
                    </div>
                    {useVariants && (
                      <>
                        <div className="flex justify-end mb-3">
                          <button
                            type="button"
                            onClick={addVariant}
                            className={getButtonStyles(currentTheme, 'yellow', false)}
                            aria-label={translations[currentLanguage].addVariant}
                          >
                            <Plus className="h-4 w-4" />
                            <span>{translations[currentLanguage].addVariant}</span>
                          </button>
                        </div>
                        {formData.variants.map((variant, index) => (
                          <VariantCard
                            key={index}
                            variant={variant}
                            index={index}
                            updateVariant={updateVariant}
                            removeVariant={removeVariant}
                            handleVariantImageUpload={handleVariantImageUpload}
                            removeVariantImage={removeVariantImage}
                            currentTheme={currentTheme}
                            currentLanguage={currentLanguage}
                            setSelectedImage={setSelectedImage}
                          />
                        ))}
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Pricing and Stock */}
                  <div className={`rounded-xl shadow-sm border p-3 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>{translations[currentLanguage].pricingAndStock}</h2>
                    <div className="space-y-3">
                      {!useVariants && (
                        <>
                          <InputField
                            label={translations[currentLanguage].productPrice}
                            name="productPrice"
                            type="number"
                            value={formData.productPrice}
                            onChange={handleInputChange}
                            placeholder="0"
                            required={!useVariants}
                            theme={currentTheme}
                            min="0"
                          />
                          <InputField
                            label={translations[currentLanguage].productStock}
                            name="stock"
                            type="number"
                            value={formData.stock}
                            onChange={handleInputChange}
                            placeholder="0"
                            required={!useVariants}
                            theme={currentTheme}
                            min="0"
                          />
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status */}
                  <div className={`rounded-xl shadow-sm border p-3 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-3`}>{translations[currentLanguage].status}</h2>
                    <div className="space-y-2">
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="status"
                          value="active"
                          checked={formData.status === 'active'}
                          onChange={handleInputChange}
                          className={`mr-2 h-4 w-4 text-yellow-500 focus:ring-yellow-400 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'}`}
                        />
                        <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{translations[currentLanguage].statusActive}</span>
                      </label>
                      <label className="flex items-center">
                        <input
                          type="radio"
                          name="status"
                          value="draft"
                          checked={formData.status === 'draft'}
                          onChange={handleInputChange}
                          className={`mr-2 h-4 w-4 text-yellow-500 focus:ring-yellow-400 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-300'}`}
                        />
                        <span className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>{translations[currentLanguage].statusDraft}</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              {/* Form Actions */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className={getButtonStyles(currentTheme, 'gray', false)}
                  aria-label={translations[currentLanguage].cancel}
                >
                  {translations[currentLanguage].cancel}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={getButtonStyles(currentTheme, 'yellow', loading)}
                  aria-label={translations[currentLanguage].saveProduct}
                >
                  <Save className="h-4 w-4" />
                  <span>{loading ? translations[currentLanguage].loading : translations[currentLanguage].saveProduct}</span>
                  {loading && <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>

      {/* Drafts Modal */}
      {showDrafts && (
        <div className="fixed inset-0 backdrop-blur-md bg-gray-900/30 flex items-center justify-center z-50 transition-opacity duration-300">
          <div className={`rounded-xl shadow-lg p-4 max-w-[90%] max-h-[80vh] overflow-y-auto ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex justify-between items-center mb-4">
              <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>{translations[currentLanguage].viewDrafts}</h2>
              <button
                onClick={() => setShowDrafts(false)}
                className={`p-2 rounded-lg transition-colors ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'}`}
                aria-label={translations[currentLanguage].close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {drafts.length > 0 ? (
              <div className="flex flex-col gap-3">
                {drafts.map((draft) => (
                  <DraftCard
                    key={draft.id}
                    draft={draft}
                    handleSubmitDraft={handleSubmitDraft}
                    handleDeleteDraft={handleDeleteDraft}
                    currentTheme={currentTheme}
                    currentLanguage={currentLanguage}
                    loading={loading}
                    setSelectedImage={setSelectedImage}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <svg
                  className={`w-16 h-16 mx-auto ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className={`text-sm mt-2 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>{translations[currentLanguage].noDrafts}</p>
              </div>
            )}
          </div>
        </div>
      )}
      {selectedImage && (
        <ImagePopupZoom
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          theme={currentTheme}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </div>
  );
};

export default AddProduct;