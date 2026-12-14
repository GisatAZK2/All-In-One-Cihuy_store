import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Sun, Moon, Globe, Check, Info, X } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import { fetchSettings, updateSettings } from '../../../utils/SettingUtils';
import { translations } from '../../../translations/SettingsTranslate';

const Settings = () => {
  // Initialize theme from localStorage or fallback to 'light' to prevent flash
  const getInitialTheme = () => {
    const savedSettings = localStorage.getItem('settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        return parsed.theme || 'light';
      } catch {
        return 'light';
      }
    }
    return 'light';
  };

  const [settings, setSettings] = useState({
    theme: 'light',
    language: 'id',
  });
  const [currentTheme, setCurrentTheme] = useState(getInitialTheme());
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  useEffect(() => {
    // Apply initial theme to prevent flash
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);

    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await fetchSettings();
        const loadedSettings = data.settings || { theme: 'light', language: 'id' };
        setSettings(loadedSettings);
        setCurrentTheme(loadedSettings.theme);
        setCurrentLanguage(loadedSettings.language);
        localStorage.setItem('settings', JSON.stringify(loadedSettings));
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(loadedSettings.theme);
      } catch (err) {
        showError(
          translations[currentLanguage].errorMessage || 'Error',
          err.message || translations[currentLanguage].errorDescription || 'Failed to load settings'
        );
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [currentLanguage]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleThemeToggle = (e) => {
    const newTheme = e.target.checked ? 'dark' : 'light';
    setSettings((prev) => ({ ...prev, theme: newTheme }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings(settings);
      showSuccess(
        translations[settings.language].successMessage || 'Success',
        translations[settings.language].successDescription || 'Settings successfully updated.',
        () => {
          // Update theme and language only after success popup confirmation
          setCurrentTheme(settings.theme);
          setCurrentLanguage(settings.language);
          document.documentElement.classList.remove('light', 'dark');
          document.documentElement.classList.add(settings.theme);
          localStorage.setItem('settings', JSON.stringify(settings));
          window.location.reload();
        },
        { showCancelButton: false } // Remove Cancel button, show only OK
      );
    } catch (err) {
      showError(
        translations[currentLanguage].errorMessage || 'Error',
        err.message || translations[currentLanguage].errorDescription || 'Failed to save settings'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const Header = () => (
    <div className={`shadow-sm rounded-lg ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="relative flex items-center gap-3">
            <h1 className={`text-xl sm:text-2xl font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'} flex items-center`}>
              <SettingsIcon className={`h-5 w-5 mr-2 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
              {translations[currentLanguage].title || 'Settings'}
            </h1>
            <button
              onClick={() => setShowInfoModal(!showInfoModal)}
              className={`p-1 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} transition-colors duration-150`}
              aria-label={translations[currentLanguage].infoAriaLabel || 'Show settings guide'}
            >
              <Info className="h-4 w-4" />
            </button>
            {showInfoModal && (
              <div
                className={`absolute top-10 right-0 max-w-[300px] rounded-lg shadow-md border p-4 z-50 transition-opacity duration-150 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              >
                <div className="flex justify-between items-center mb-3">
                  <h3 className={`text-base font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                    {translations[currentLanguage].usageGuide || 'Settings Guide'}
                  </h3>
                  <button
                    onClick={() => setShowInfoModal(false)}
                    className={`p-1 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} transition-colors duration-150`}
                    aria-label={translations[currentLanguage].close || 'Close'}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <ol className={`list-decimal pl-4 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'} space-y-2`}>
                  {(translations[currentLanguage].guideItems || ['Adjust theme and language settings.', 'Save changes to apply them.', 'Changes take effect after page reload.']).map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ol>
                <div
                  className={`absolute -top-2 right-8 w-0 h-0 border-l-6 border-l-transparent border-r-6 border-r-transparent border-b-6 ${currentTheme === 'dark' ? 'border-b-gray-800' : 'border-b-white'}`}
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-md text-sm font-medium ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
              {currentLanguage === 'id' ? 'ID' : 'EN'}
            </div>
            <div className={`px-3 py-1 rounded-md text-sm font-medium ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'}`}>
              {currentTheme === 'light' ? 'Light' : 'Dark'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8 transition-colors duration-150`}>
        <Header />
        <div className="max-w-7xl mx-auto">
          <div className={`rounded-lg shadow-sm border p-6 sm:p-8 animate-pulse ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="space-y-6">
              {/* Theme Section Skeleton */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 bg-gray-200 rounded-full"></div>
                  <div className="h-4 w-24 bg-gray-200 rounded"></div>
                </div>
                <div className="h-8 w-14 bg-gray-200 rounded-full"></div>
              </div>
              {/* Language Section Skeleton */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 bg-gray-200 rounded-full"></div>
                  <div className="h-4 w-24 bg-gray-200 rounded"></div>
                </div>
                <div className="h-8 w-full bg-gray-200 rounded-md"></div>
              </div>
              {/* Submit Button Skeleton */}
              <div className="flex justify-end">
                <div className="h-10 w-32 bg-gray-200 rounded-md"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'} p-4 sm:p-6 lg:p-8 transition-colors duration-150`}>
      <div className="max-w-7xl mx-auto">
        <Header />
        <div className={`rounded-lg shadow-sm border p-6 sm:p-8 mt-4 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Theme Selection */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className={`p-1 rounded-md ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <Sun className={`h-4 w-4 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
                </div>
                <label className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                  {translations[currentLanguage].themeLabel || 'Theme'}
                </label>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.theme === 'dark'}
                  onChange={handleThemeToggle}
                  className="sr-only peer"
                  disabled={isSaving}
                  aria-label={settings.theme === 'dark' ? translations[currentLanguage].themeDark : translations[currentLanguage].themeLight}
                />
                <div className={`peer h-5 w-9 bg-gray-300 rounded-full peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-gray-400 peer-checked:bg-gray-600 transition-colors duration-150 ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <div className={`absolute top-0.5 left-0.5 h-4 w-4 bg-white rounded-full border border-gray-400 transition-transform duration-150 peer-checked:translate-x-4 peer-checked:border-gray-600 ${isSaving ? 'opacity-50' : ''}`}>
                    {settings.theme === 'dark' ? (
                      <Moon className="h-3 w-3 text-gray-600 m-0.5" />
                    ) : (
                      <Sun className="h-3 w-3 text-gray-600 m-0.5" />
                    )}
                  </div>
                </div>
                <span className={`ml-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                  {settings.theme === 'dark' ? translations[currentLanguage].themeDark : translations[currentLanguage].themeLight}
                </span>
              </label>
              <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                {translations[currentLanguage].saveToApply || 'Save to apply changes'}
              </p>
            </div>

            {/* Language Selection */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className={`p-1 rounded-md ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'}`}>
                  <Globe className={`h-4 w-4 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`} />
                </div>
                <label className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>
                  {translations[currentLanguage].languageLabel || 'Language'}
                </label>
              </div>
              <select
                id="language"
                name="language"
                value={settings.language}
                onChange={handleInputChange}
                disabled={isSaving}
                className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-gray-400 transition-colors duration-150 ${currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'} ${isSaving ? 'opacity-50 cursor-not-allowed' : ''}`}
                aria-label={translations[currentLanguage].languageLabel || 'Select language'}
              >
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
              </select>
              <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                {translations[currentLanguage].saveToApply || 'Save to apply changes'}
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-3 border-t border-gray-200 dark:border-gray-700">
              <button
                type="submit"
                disabled={isSaving}
                className={`flex items-center justify-center gap-2 px-5 py-2 rounded-md font-medium transition-colors duration-150 text-sm shadow-sm hover:shadow-md ${isSaving ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : currentTheme === 'dark' ? 'bg-gray-600 text-gray-100 hover:bg-gray-500' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}
                aria-label={translations[currentLanguage].saveButton || 'Save settings'}
              >
                {isSaving ? (
                  <>
                    <svg className="animate-spin h-4 w-4 mr-2" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>{translations[currentLanguage].saving || 'Saving...'}</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{translations[currentLanguage].saveButton || 'Save'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Info Modal */}
      {showInfoModal && (
        <div className="fixed inset-0 backdrop-blur flex items-center justify-center z-50">
          <div className={`rounded-lg shadow-md border p-6 max-w-md w-full ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            <div className="flex justify-between items-center mb-3">
              <h3 className={`text-base font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                {translations[currentLanguage].usageGuide || 'Settings Guide'}
              </h3>
              <button
                onClick={() => setShowInfoModal(false)}
                className={`p-1 rounded-full ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-200' : 'text-gray-500 hover:text-gray-700'} transition-colors duration-150`}
                aria-label={translations[currentLanguage].close || 'Close'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className={`list-decimal pl-4 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'} space-y-2`}>
              {(translations[currentLanguage].guideItems || ['Adjust theme and language settings.', 'Save changes to apply them.', 'Changes take effect after page reload.']).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ol>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowInfoModal(false)}
                className={`px-4 py-2 rounded-md text-sm font-medium ${currentTheme === 'dark' ? 'bg-gray-700 text-gray-200 hover:bg-gray-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                {translations[currentLanguage].close || 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;