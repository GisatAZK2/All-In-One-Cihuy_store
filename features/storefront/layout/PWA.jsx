import React, { useState, useEffect } from 'react';
import { IoClose } from 'react-icons/io5';

function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault(); // Mencegah banner bawaan browser
      setDeferredPrompt(e);
      const hasShownPrompt = sessionStorage.getItem('hasShownPrompt');
      console.log('hasShownPrompt:', hasShownPrompt, 'showInstall:', showInstall); // Debug log
      if (!hasShownPrompt) {
        setShowInstall(true);
        sessionStorage.setItem('hasShownPrompt', 'true');
      }
    };

    const handleShowInstallPrompt = () => {
      console.log('showInstallPrompt event fired');
      if (deferredPrompt) {
        setShowInstall(true);
      } else {
        console.warn('No deferredPrompt available for showInstallPrompt');
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('showInstallPrompt', handleShowInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('showInstallPrompt', handleShowInstallPrompt);
    };
  }, [deferredPrompt]);

  useEffect(() => {
    let timeout;
    if (showInstall) {
      timeout = setTimeout(() => {
        console.log('Hiding prompt after 5 seconds');
        setShowInstall(false);
      }, 5000); // Sembunyikan setelah 5 detik
    }
    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [showInstall]);

  const handleInstallClick = () => {
    if (deferredPrompt) {
      console.log('Prompting PWA installation');
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult) => {
        console.log('User choice:', choiceResult.outcome); // Debug log
        setDeferredPrompt(null);
        setShowInstall(false);
        sessionStorage.setItem('hasShownPrompt', 'true'); // Pastikan tidak muncul lagi
      });
    } else {
      console.warn('No deferredPrompt available');
    }
  };

  const handleClose = () => {
    console.log('Closing install prompt');
    setShowInstall(false);
    sessionStorage.setItem('hasShownPrompt', 'true'); // Pastikan tidak muncul lagi
  };

  console.log('Rendering InstallPrompt, showInstall:', showInstall); // Debug log

  if (!showInstall) return null;

  return (
    <div
      className="fixed top-0 left-0 w-full z-[1000] bg-tema text-black flex items-center justify-between p-4 shadow-md animate-slideDown"
    >
      <div className="flex items-center gap-3">
        <span className="text-sm md:text-base font-semibold">
          TAMBAHIN APLIKASINYA KE LAYAR UTAMA KAMU
          <span className="animate-bounce-exclamation inline-block">!</span>
          <span className="animate-bounce-exclamation inline-block" style={{ animationDelay: '0.1s' }}>
            !
          </span>
        </span>
        <button
          onClick={handleInstallClick}
          className="bg-black text-yellow-400 px-3 py-1 text-sm rounded hover:bg-gray-800 transition"
        >
          Install
        </button>
      </div>
      <button
        onClick={handleClose}
        className="text-black hover:text-gray-700 transition"
        aria-label="Tutup prompt instalasi"
      >
        <IoClose className="w-5 h-5" />
      </button>
    </div>
  );
}

export default InstallPrompt;