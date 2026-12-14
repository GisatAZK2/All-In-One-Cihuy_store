import { useState, useEffect } from 'react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import { fetchSettings, updateSettings } from '../../../utils/SettingUtils';
import { translations } from '../../../translations/SettingsTranslate';

const useSettings = () => {
  const [settings, setSettings] = useState({
    theme: 'light',
    language: 'id',
  });
  const [currentTheme, setCurrentTheme] = useState('light');
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await fetchSettings();
        setSettings(data.settings || { theme: 'light', language: 'id' });
        setCurrentTheme(data.settings.theme || 'light');
        setCurrentLanguage(data.settings.language || 'id');
        document.documentElement.classList.remove('light', 'dark');
        document.documentElement.classList.add(data.settings.theme || 'light');
      } catch (err) {
        showError(
          translations[currentLanguage].errorMessage,
          err.message || translations[currentLanguage].errorDescription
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateSettings(settings);
      setCurrentTheme(settings.theme);
      setCurrentLanguage(settings.language);
      document.documentElement.classList.remove('light', 'dark');
      document.documentElement.classList.add(settings.theme);
      showSuccess(
        translations[settings.language].successMessage,
        translations[settings.language].successDescription,
        () => {
          window.location.reload();
        }
      );
    } catch (err) {
      showError(
        translations[currentLanguage].errorMessage,
        err.message || translations[currentLanguage].errorDescription
      );
    }
  };

  return {
    settings,
    currentTheme,
    currentLanguage,
    loading,
    handleInputChange,
    handleSubmit,
  };
};

export default useSettings;