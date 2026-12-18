import { useEffect } from 'react';
import { showSuccess, showError, showInfo } from './SwetAlert';
import ReCaptcha from './ReCaptcha';
import { AuthSplitShell } from '@/components/ui/auth-split-shell';

const FormAuth = ({
  children,
  alertConfig,
  setAlertConfig,
  title,
  subtitle,
  isLoading,
  isCaptchaValid,
  onCaptchaChange,
  wide = false,
  showShowcase = true,
  className = '',
}: any) => {
  useEffect(() => {
    if (alertConfig && alertConfig.icon) {
      const { icon, title: alertTitle, text, willClose } = alertConfig;

      const handleClose = () => {
        setAlertConfig({ icon: '', title: '', text: '', willClose: null });
        if (willClose) willClose();
      };

      if (icon === 'success') {
        showSuccess(alertTitle, text, handleClose);
      } else if (icon === 'error') {
        showError(alertTitle, text, handleClose);
      } else if (icon === 'info') {
        showInfo(alertTitle, text, handleClose);
      }

      return () => {
        import('sweetalert2').then((Swal) => {
          Swal.default.close();
        });
      };
    }
  }, [alertConfig, setAlertConfig]);

  return (
    <>
      {alertConfig && alertConfig.icon ? (
        <div
          className="fixed inset-0 bg-[#24333C]/40 z-40"
          style={{ backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }}
        />
      ) : null}

      {!isCaptchaValid ? (
        <div className="fixed z-50 bottom-4 right-4 bg-white border border-[#DDE5EA] rounded-2xl p-2 shadow-lg">
          <ReCaptcha
            sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || ''}
            onCaptchaChange={onCaptchaChange}
            aria-label="Verifikasi CAPTCHA untuk keamanan"
          />
        </div>
      ) : null}

      <AuthSplitShell
        roleBadge="SELLER CENTER"
        title={title || 'Selamat Datang Seller'}
        subtitle={subtitle || 'KELOLA TOKO UMKM ANDA'}
        wide={wide || Boolean(className?.includes('max-w-3xl') || className?.includes('max-w-2xl'))}
        showShowcase={showShowcase}
        highlights={[
          'Kelola produk, stok varian, flash sale, dan voucher toko dengan cepat',
          'Terima pembayaran QRIS & Midtrans serta pantau saldo pesanan',
          'Layani pembeli lewat live chat toko & verifikasi KYC UMKM Terverifikasi',
        ]}
        headerRight={
          <a
            href="/admin-login"
            className="px-3 py-1.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] text-[#24333C] transition-colors"
          >
            Panel Admin →
          </a>
        }
        cardClassName={!isCaptchaValid || isLoading ? 'pointer-events-none opacity-60' : ''}
      >
        {children}
      </AuthSplitShell>
    </>
  );
};

export default FormAuth;
