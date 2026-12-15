import { useState, useEffect } from 'react';
import { Globe, Check, Info, Sun } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import { fetchSettings, updateSettings } from '../../../utils/SettingUtils';
import { translations } from '../../../translations/SettingsTranslate';
import {
  CrudModal,
  PageHeader,
  StatusBadge,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
  enterpriseSelectClass,
} from '@/components/ui/enterprise-kit';

const Settings = () => {
  const [settings, setSettings] = useState({
    theme: 'light',
    language: 'id',
  });
  const [currentLanguage, setCurrentLanguage] = useState('id');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');

    const loadSettings = async () => {
      setLoading(true);
      try {
        const data = await fetchSettings();
        const loadedSettings = data.settings || { theme: 'light', language: 'id' };
        setSettings({ ...loadedSettings, theme: 'light' });
        setCurrentLanguage(loadedSettings.language || 'id');
        localStorage.setItem('settings', JSON.stringify({ ...loadedSettings, theme: 'light' }));
      } catch (err: any) {
        showError(
          translations[currentLanguage].errorMessage || 'Error',
          err.message || translations[currentLanguage].errorDescription || 'Gagal memuat pengaturan'
        );
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, [currentLanguage]);

  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    setSettings((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings({ ...settings, theme: 'light' });
      showSuccess(
        translations[settings.language].successMessage || 'Success',
        translations[settings.language].successDescription || 'Pengaturan berhasil disimpan.',
        () => {
          setCurrentLanguage(settings.language);
          localStorage.setItem('settings', JSON.stringify({ ...settings, theme: 'light' }));
          window.location.reload();
        },
        { showCancelButton: false }
      );
    } catch (err: any) {
      showError(
        translations[currentLanguage].errorMessage || 'Error',
        err.message || translations[currentLanguage].errorDescription || 'Gagal menyimpan pengaturan'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KEUANGAN & AKUN"
        title={translations[currentLanguage].title || 'Pengaturan Toko'}
        subtitle="Kelola preferensi bahasa antarmuka dan tampilan Seller Center."
        actions={
          <>
            <StatusBadge variant="butter">
              {currentLanguage === 'id' ? 'ID • Terang' : 'EN • Light'}
            </StatusBadge>
            <button
              type="button"
              onClick={() => setShowInfoModal(true)}
              className={enterpriseSecondaryButtonClass}
            >
              <Info className="w-4 h-4" />
              <span>Panduan</span>
            </button>
          </>
        }
      />

      {loading ? (
        <div className="h-56 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse max-w-3xl" />
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5 max-w-3xl"
        >
          <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center">
                <Sun className="w-4 h-4 text-[#24333C]" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#24333C]">Mode Tampilan Enterprise</div>
                <div className="text-[11px] text-[#526470]">
                  Mengikuti standar tema terang Cihuy Store (#FFFDF7 &amp; #F8FAFC).
                </div>
              </div>
            </div>
            <StatusBadge variant="success">Aktif</StatusBadge>
          </div>

          <div>
            <label htmlFor="language" className={enterpriseLabelClass}>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#F47321]" />
                {translations[currentLanguage].languageLabel || 'Bahasa Antarmuka'}
              </span>
            </label>
            <select
              id="language"
              name="language"
              value={settings.language}
              onChange={handleInputChange}
              disabled={isSaving}
              className={enterpriseSelectClass}
            >
              <option value="id">Bahasa Indonesia</option>
              <option value="en">English</option>
            </select>
          </div>

          <div className="pt-2 border-t border-[#DDE5EA] flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className={enterprisePrimaryButtonClass}
            >
              <Check className="w-4 h-4" />
              <span>
                {isSaving
                  ? translations[currentLanguage].saving || 'Menyimpan...'
                  : translations[currentLanguage].saveButton || 'Simpan Pengaturan'}
              </span>
            </button>
          </div>
        </form>
      )}

      <CrudModal
        open={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        badge="PANDUAN PENGATURAN"
        title={translations[currentLanguage].usageGuide || 'Panduan Pengaturan'}
        footer={
          <button
            type="button"
            onClick={() => setShowInfoModal(false)}
            className={`${enterpriseSecondaryButtonClass} w-full`}
          >
            {translations[currentLanguage].close || 'Tutup'}
          </button>
        }
      >
        <ol className="list-decimal pl-5 text-xs text-[#526470] space-y-2">
          {(
            translations[currentLanguage].guideItems || [
              'Pilih bahasa antarmuka yang Anda inginkan.',
              'Klik Simpan untuk menerapkan perubahan.',
            ]
          ).map((item: string, index: number) => (
            <li key={index}>{item}</li>
          ))}
        </ol>
      </CrudModal>
    </div>
  );
};

export default Settings;
