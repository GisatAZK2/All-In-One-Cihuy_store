import React, { useState, useEffect } from 'react';
import { X, Download } from 'lucide-react';

const Pwa = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(true);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShowPrompt(false);
    }

    // Set timeout untuk menghilangkan prompt setelah 5 detik
    const timer = setTimeout(() => {
      setIsExiting(true);
      setTimeout(() => setShowPrompt(false), 300);
    }, 3000);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      clearTimeout(timer);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowPrompt(false);
      }
    }
  };

  const handleClosePrompt = () => {
    setIsExiting(true);
    setTimeout(() => setShowPrompt(false), 300);
  };

  if (!showPrompt || !deferredPrompt) {
    return null;
  }

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-500 bg-gradient-to-r from-cihuy-butter to-cihuy-orange text-cihuy-ink p-3 sm:p-4 shadow-lg rounded-b-lg transition-transform duration-300 ${
        isExiting ? 'animate-slide-up' : 'animate-slide-down'
      }`}
    >
      <div className="max-w-8xl mx-auto flex items-center justify-between flex-col sm:flex-row gap-3 sm:gap-0">
        <div className="flex items-center space-x-3">
          <img
            src="/Logo-Aplikasi.svg"
            alt="CihuySeller Logo"
            className="h-8 w-8 sm:h-10 sm:w-10 filter brightness-0 invert"
            style={{ filter: 'brightness(0) invert(1)' }}
          />
          <div>
            <h3 className="text-base sm:text-lg font-bold">Install CihuySeller</h3>
            <p className="text-xs sm:text-sm opacity-90">
              Akses dashboard lebih cepat dengan aplikasi kami!
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            onClick={handleInstallClick}
            className="flex items-center space-x-1 bg-white text-cihuy-orange px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-medium hover:bg-gray-100 hover:shadow-md transition-all duration-200 text-sm sm:text-base"
          >
            <Download className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>Install Sekarang</span>
          </button>
          <button
            onClick={handleClosePrompt}
            className="p-1.5 sm:p-2 hover:bg-black/10 rounded-full transition-colors"
            aria-label="Tutup prompt"
          >
            <X className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Pwa;