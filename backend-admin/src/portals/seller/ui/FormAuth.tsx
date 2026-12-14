import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { showSuccess, showError, showInfo } from './SwetAlert';
import ReCaptcha from './ReCaptcha';

const TypingAnimation = ({ text, isLoading, isCaptchaValid }: any) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let isMounted = true;

    const typeForward = async () => {
      for (let i = 0; i <= text.length; i++) {
        if (!isMounted) return;
        setDisplayedText(text.slice(0, i));
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    };

    const typeBackward = async () => {
      for (let i = text.length; i >= 0; i--) {
        if (!isMounted) return;
        setDisplayedText(text.slice(0, i));
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    };

    const animate = async () => {
      if (isLoading || !isCaptchaValid) return; // Pause animation during loading or invalid CAPTCHA
      while (isMounted) {
        await typeForward();
        await new Promise((resolve) => setTimeout(resolve, 1000));
        await typeBackward();
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    };

    animate();

    return () => {
      isMounted = false;
    };
  }, [text, isLoading, isCaptchaValid]);

  return (
    <motion.h1 className="text-4xl font-bold text-gray-800 mb-2">
      {displayedText}
      <motion.span
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-1 h-6 bg-gray-800 ml-1 align-middle"
      />
    </motion.h1>
  );
};

const FormAuth = ({ children, alertConfig, setAlertConfig, title, subtitle, isLoading, isCaptchaValid, onCaptchaChange }: any) => {
  useEffect(() => {
    console.log('FormAuth alertConfig:', alertConfig); // Debug log
    if (alertConfig && alertConfig.icon) {
      const { icon, title, text, willClose } = alertConfig;

      const handleClose = () => {
        setAlertConfig({ icon: '', title: '', text: '', willClose: null });
        if (willClose) willClose();
      };

      if (icon === 'success') {
        showSuccess(title, text, handleClose);
      } else if (icon === 'error') {
        showError(title, text, handleClose);
      } else if (icon === 'info') {
        showInfo(title, text, handleClose);
      }

      return () => {
        import('sweetalert2').then((Swal) => {
          Swal.default.close();
        });
      };
    }
  }, [alertConfig, setAlertConfig]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 flex items-center justify-center p-4">
      {/* Only show blur overlay when alert is active */}
      {alertConfig && alertConfig.icon && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          style={{ backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}
        />
      )}
      {/* Render ReCaptcha only when CAPTCHA is not valid */}
      {!isCaptchaValid && (
        <div className="fixed z-500 bottom-4 right-4">
          <ReCaptcha
            sitekey={(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || '')}
            onCaptchaChange={onCaptchaChange}
            aria-label="Verifikasi CAPTCHA untuk keamanan"
          />
        </div>
      )}
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-center gap-8">
        <div className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2 ">
          <img alt="CIHUY Store Logo" className="w-64 h-64 mb-6" src="/Logo-Aplikasi.svg" />
          <TypingAnimation text={title} isLoading={isLoading} isCaptchaValid={isCaptchaValid} />
          <p className="text-lg text-gray-600">{subtitle}</p>
        </div>
        <div
          className={`w-150  bg-white rounded-2xl shadow-xl p-8 relative z-50 ${
            !isCaptchaValid || isLoading ? 'pointer-events-none opacity-50' : ''
          }`}
        >
          <div className="md:hidden flex justify-center mb-6">
            <img alt="CIHUY Store Logo" className="w-32 h-32" src="/Logo-Aplikasi.svg" />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
};

export default FormAuth;
