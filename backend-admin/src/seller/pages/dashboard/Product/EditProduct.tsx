import { Trash2, Info, X, ChevronDown, Upload, Save } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { translations } from '../../../translations/ProductTranslate';
import { FALLBACK_IMAGE, getButtonStyles, getProductImages } from '../../../utils/ProductUtils';
import useEditProduct from '../../../hooks/Product/useEditProduct';

// Reusable InputField Component
const InputField = ({ label, name, type = 'text', value, onChange, placeholder, required, theme, min }: any) => (
  <div>
    <label className={`block text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
      {type === 'number' && (
        <span className={`absolute left-3 top-1/2 transform -translate-y-1/2 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          Rp
        </span>
      )}
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        min={min}
        className={`w-full ${type === 'number' ? 'pl-8' : 'px-4'} py-3 border rounded-xl shadow-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'}`}
        placeholder={placeholder}
        aria-required={required}
      />
    </div>
  </div>
);

// VariantCard Component
const VariantCard = ({ variant, index, handleVariantChange, removeVariant, handleVariantImageChange, removeVariantImage, currentTheme, currentLanguage, setSelectedImage, formData }) => (
  <div className={`border rounded-xl p-6 shadow-md transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
    <div className="flex items-center justify-between mb-4">
      <h4 className={`text-base font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
        {translations[currentLanguage].variantName} {index + 1}
      </h4>
      <button
        type="button"
        onClick={() => removeVariant(index)}
        className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-red-400' : 'text-gray-500 hover:text-red-600'} transition-all duration-200 hover:scale-110`}
        aria-label={translations[currentLanguage].removeVariant}
      >
        <Trash2 className="h-5 w-5" />
      </button>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <InputField
        label={translations[currentLanguage].variantName}
        name={`variant-name-${index}`}
        value={variant.name}
        onChange={(e) => handleVariantChange(index, 'name', e.target.value)}
        placeholder={translations[currentLanguage].variantName}
        required
        theme={currentTheme}
      />
      <InputField
        label={translations[currentLanguage].variantPrice}
        name={`variant-price-${index}`}
        type="number"
        value={variant.price}
        onChange={(e) => handleVariantChange(index, 'price', e.target.value)}
        placeholder={translations[currentLanguage].variantPrice}
        required
        theme={currentTheme}
        min="0"
      />
      <InputField
        label={translations[currentLanguage].stock}
        name={`variant-stock-${index}`}
        type="number"
        value={variant.stock}
        onChange={(e) => handleVariantChange(index, 'stock', e.target.value)}
        placeholder={translations[currentLanguage].stock}
        required
        theme={currentTheme}
        min="0"
      />
    </div>
    <div className="mt-4">
      <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
        {translations[currentLanguage].variantImage}
      </label>
      {(variant.variant_image_url || formData.variantImages[index]) && (
        <div className="relative inline-block mb-3 group">
          <img
            src={
              formData.variantImages[index]
                ? URL.createObjectURL(formData.variantImages[index])
                : variant.variant_image_url
            }
            alt={`${translations[currentLanguage].variantName} ${index + 1}`}
            className={`w-24 h-24 object-cover rounded-xl border cursor-pointer transition-all duration-200 group-hover:scale-105 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}
            onClick={() =>
              setSelectedImage({
                url: formData.variantImages[index]
                  ? URL.createObjectURL(formData.variantImages[index])
                  : variant.variant_image_url,
                title: `${formData.productName || 'Product'} Variant ${index + 1}`,
              })
            }
            onError={(e) => (e.currentTarget.src = FALLBACK_IMAGE)}
            loading="lazy"
          />
          <button
            type="button"
            onClick={() => removeVariantImage(index)}
            className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110"
            aria-label={translations[currentLanguage].removeImage}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )}
      <label className={`block border-2 border-dashed rounded-xl p-4 text-center hover:border-yellow-500 transition-all duration-200 cursor-pointer ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
        <input
          type="file"
          id={`variant-image-${index}`}
          accept="image/*"
          onChange={(e) => handleVariantImageChange(index, e)}
          className="hidden"
        />
        <div className="flex flex-col items-center justify-center space-y-2">
          <Upload className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].uploadVariantImage}
          </p>
        </div>
      </label>
    </div>
  </div>
);

const EditProduct = () => {
  const {
    product,
    categories,
    loading,
    showInfoModal,
    showCategoryDropdown,
    selectedImage,
    currentTheme,
    currentLanguage,
    formData,
    infoModalRef,
    categoryDropdownRef,
    handleInputChange,
    handleCategoryChange,
    handleVariantChange,
    removeVariant,
    handleProductImageChange,
    handleVariantImageChange,
    removeProductImage,
    deleteExistingImage,
    removeVariantImage,
    handleSubmit,
    setSelectedImage,
    setShowInfoModal,
    setShowCategoryDropdown,
  } = useEditProduct();
  const navigate = useNavigate();

  // Log product_image_url for debugging
  console.log(`Raw product_image_url for product ${product?.id || 'unknown'}:`, product?.product_image_url);
  const productImages = product ? getProductImages(product) : [];
  console.log(`Processed product images for product ${product?.id || 'unknown'}:`, productImages);

  const Header = () => (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
      <div className="relative flex items-center gap-2">
        <h1 className={`text-2xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
          {translations[currentLanguage].editProduct}
        </h1>
        <button
          onClick={() => setShowInfoModal(!showInfoModal)}
          className={`p-2 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-yellow-400' : 'text-gray-500 hover:text-yellow-500'} transition-all duration-200`}
          aria-label={translations[currentLanguage].infoAriaLabel}
        >
          <Info className="h-5 w-5" />
        </button>
        {showInfoModal && (
          <div
            ref={infoModalRef}
            className={`absolute top-12 right-0 max-w-[320px] rounded-xl shadow-md border p-6 z-50 transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
          >
            <div className="flex justify-between items-center mb-3">
              <h3 className={`text-base font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                {translations[currentLanguage].usageGuide}
              </h3>
              <button
                onClick={() => setShowInfoModal(false)}
                className={`p-1 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} transition-all duration-200`}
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
              className={`absolute -top-3 right-10 w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-b-8 ${
                currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'
              }`}
            />
          </div>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-300`}>
        <div className="max-w-5xl mx-auto">
          <Header />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
            <div className="lg:col-span-2 space-y-6">
              {/* Product Info Skeleton */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="h-6 w-32 bg-gray-200 rounded-lg mb-4"></div>
                <div className="space-y-4">
                  <div>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                  </div>
                  <div>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                  </div>
                  <div>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                    <div className="h-20 w-full bg-gray-200 rounded-xl"></div>
                  </div>
                </div>
              </div>
              {/* Product Images Skeleton */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="h-6 w-32 bg-gray-200 rounded-lg mb-4"></div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                  {[...Array(3)].map((_, index) => (
                    <div key={index} className="h-24 w-full bg-gray-200 rounded-xl"></div>
                  ))}
                </div>
                <div className="h-24 w-full bg-gray-200 rounded-xl"></div>
              </div>
              {/* Variants Skeleton */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="h-6 w-32 bg-gray-200 rounded-lg mb-4"></div>
                {[...Array(2)].map((_, index) => (
                  <div key={index} className={`border rounded-xl p-6 mb-4 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-6 w-32 bg-gray-200 rounded-lg"></div>
                      <div className="h-6 w-6 bg-gray-200 rounded-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                        <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                      </div>
                      <div>
                        <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                        <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                      </div>
                      <div>
                        <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                        <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                      <div className="h-24 w-24 bg-gray-200 rounded-xl"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {/* Pricing and Stock Skeleton */}
            <div className="space-y-6">
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <div className="h-6 w-32 bg-gray-200 rounded-lg mb-4"></div>
                <div className="space-y-4">
                  <div>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                  </div>
                  <div>
                    <div className="h-4 w-24 bg-gray-200 rounded mb-2"></div>
                    <div className="h-10 w-full bg-gray-200 rounded-xl"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Form Actions Skeleton */}
          <div className="flex justify-end gap-4 mt-6">
            <div className="h-10 w-32 bg-gray-200 rounded-lg"></div>
            <div className="h-10 w-32 bg-gray-200 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-300`}>
        <div className="max-w-5xl mx-auto">
          <Header />
          <div className={`rounded-xl border border-dashed p-8 text-center shadow-md transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
              <Info className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
            </div>
            <h3 className={`text-xl font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-2`}>
              {translations[currentLanguage].errorProductNotFound}
            </h3>
            <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              {translations[currentLanguage].errorProductNotFoundDescription}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} py-8 px-4 sm:px-6 lg:px-8 transition-colors duration-300`}>
      <div className="max-w-5xl mx-auto">
        <Header />
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Product Info */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>
                  {translations[currentLanguage].productInfo}
                </h2>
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
                    <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                      {translations[currentLanguage].category} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative" ref={categoryDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                        className={`w-full px-4 py-3 border rounded-xl shadow-sm text-left focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 flex items-center justify-between text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300' : 'bg-white border-gray-200 text-gray-800'}`}
                        aria-expanded={showCategoryDropdown}
                        aria-haspopup="listbox"
                      >
                        <span className="truncate">
                          {formData.category_id
                            ? categories.find((cat) => cat.id === formData.category_id)?.name || translations[currentLanguage].selectCategory
                            : translations[currentLanguage].selectCategory}
                        </span>
                        <ChevronDown className={`h-4 w-4 transform transition-transform duration-200 ${showCategoryDropdown ? 'rotate-180' : ''}`} />
                      </button>
                      {showCategoryDropdown && (
                        <div className={`absolute z-10 w-full mt-1 rounded-xl shadow-md border max-h-60 overflow-y-auto ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                          <ul className="py-1">
                            {categories.map((category) => (
                              <li
                                key={category.id}
                                onClick={() => handleCategoryChange(category.id)}
                                className={`px-4 py-2 hover:bg-yellow-100 cursor-pointer transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'hover:bg-gray-700 text-gray-300' : 'text-gray-800'}`}
                                role="option"
                                aria-selected={formData.category_id === category.id}
                              >
                                {category.name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className={`block text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-700'} mb-2`}>
                      {translations[currentLanguage].description} <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="productDescription"
                      value={formData.productDescription}
                      onChange={handleInputChange}
                      required
                      rows={5}
                      className={`w-full px-4 py-3 border rounded-xl shadow-sm focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all duration-200 text-sm ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'}`}
                      placeholder={translations[currentLanguage].descriptionPlaceholder}
                      aria-required="true"
                    />
                  </div>
                </div>
              </div>

              {/* Product Images */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>
                  {translations[currentLanguage].productImages}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-4">
                  {productImages.map((imageUrl, index) => (
                    !formData.productImagesToDelete.includes(imageUrl) && (
                      <div key={`existing-${index}`} className="relative group">
                        <img
                          src={imageUrl}
                          alt={`${formData.productName} Image ${index + 1}`}
                          className={`w-full h-24 object-cover rounded-xl border cursor-pointer transition-all duration-200 group-hover:scale-105 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}
                          onClick={() => setSelectedImage({ url: imageUrl, title: `${formData.productName || 'Product'} Image ${index + 1}` })}
                          onError={(e) => (e.currentTarget.src = FALLBACK_IMAGE)}
                          loading="lazy"
                        />
                        <button
                          type="button"
                          onClick={() => deleteExistingImage(imageUrl)}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110"
                          aria-label={translations[currentLanguage].removeImage}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )
                  ))}
                  {formData.productImages.map((image, index) => (
                    <div key={`new-${index}`} className="relative group">
                      <img
                        src={URL.createObjectURL(image)}
                        alt={image.name}
                        className={`w-full h-24 object-cover rounded-xl border cursor-pointer transition-all duration-200 group-hover:scale-105 ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}
                        onClick={() => setSelectedImage({ url: URL.createObjectURL(image), title: `${formData.productName || 'Product'} Image ${index + 1}` })}
                        loading="lazy"
                      />
                      <button
                        type="button"
                        onClick={() => removeProductImage(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110"
                        aria-label={translations[currentLanguage].removeImage}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <label className={`block border-2 border-dashed rounded-xl p-6 text-center hover:border-yellow-500 transition-all duration-200 cursor-pointer ${currentTheme === 'dark' ? 'border-gray-600' : 'border-gray-200'}`}>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleProductImageChange}
                    className="hidden"
                    aria-label={translations[currentLanguage].uploadImages}
                  />
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Upload className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                    <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {translations[currentLanguage].uploadImages}
                    </p>
                    <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                      {translations[currentLanguage].imageConstraints}
                    </p>
                  </div>
                </label>
              </div>

              {/* Variants */}
              <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>
                  {translations[currentLanguage].variants}
                </h2>
                {formData.variants.length === 0 ? (
                  <div className={`rounded-lg border border-dashed p-6 text-center shadow-sm transition-all duration-200 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-3 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
                      <Info className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
                    </div>
                    <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                      {translations[currentLanguage].noVariants}
                    </p>
                  </div>
                ) : (
                  formData.variants.map((variant, index) => (
                    <VariantCard
                      key={index}
                      variant={variant}
                      index={index}
                      handleVariantChange={handleVariantChange}
                      removeVariant={removeVariant}
                      handleVariantImageChange={handleVariantImageChange}
                      removeVariantImage={removeVariantImage}
                      currentTheme={currentTheme}
                      currentLanguage={currentLanguage}
                      setSelectedImage={setSelectedImage}
                      formData={formData}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="space-y-6">
              {/* Pricing and Stock */}
              {formData.variants.length === 0 && (
                <div className={`rounded-xl shadow-md border p-6 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                  <h2 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} mb-4`}>
                    {translations[currentLanguage].pricingAndStock}
                  </h2>
                  <div className="space-y-4">
                    <InputField
                      label={translations[currentLanguage].productPrice}
                      name="productPrice"
                      type="number"
                      value={formData.productPrice}
                      onChange={handleInputChange}
                      placeholder="0"
                      required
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
                      required
                      theme={currentTheme}
                      min="0"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex flex-col-reverse sm:flex-row justify-end gap-4 mt-6 border-t pt-4">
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
              {loading && <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full ml-2"></div>}
            </button>
          </div>
        </form>
      </div>

      {/* Image Popup */}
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

export default EditProduct;