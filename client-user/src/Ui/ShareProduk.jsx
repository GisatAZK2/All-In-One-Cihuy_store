import { useState, useEffect } from 'react';
import SweetAlert from './SweetAlert';

export default function Share({ product, currentImageIndex }) {
  const [isSharePopupOpen, setIsSharePopupOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showAlert, setShowAlert] = useState(null);

  const shareProductUrl = product ? `https://sharecihuy.sytes.net/share/${product.id}` : '';

  const shareToWhatsApp = () => {
    if (!product) return;
    const text = `Cek ${product.name} hanya Rp ${product.price.toLocaleString('id-ID')} di ${shareProductUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    setIsClosing(true);
  };

  const shareToFacebook = () => {
    if (!product) return;
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareProductUrl)}`;
    window.open(fbUrl, '_blank');
    setIsClosing(true);
  };

  const shareToTwitter = () => {
    if (!product) return;
    const text = `Cek ${product.name} hanya Rp ${product.price.toLocaleString('id-ID')} di ${shareProductUrl}`;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareProductUrl)}&text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank');
    setIsClosing(true);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareProductUrl).then(() => {
      setShowAlert({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Link produk berhasil disalin!',
        onClose: () => setShowAlert(null),
      });
      setIsClosing(true);
    }).catch((err) => {
      setShowAlert({
        icon: 'error',
        title: 'Gagal!',
        text: `Gagal menyalin link: ${err.message}`,
        onClose: () => setShowAlert(null),
      });
    });
  };

  const handleClose = () => {
    setIsClosing(true);
  };

  useEffect(() => {
    if (isClosing) {
      const timer = setTimeout(() => {
        setIsSharePopupOpen(false);
        setIsClosing(false);
      }, 300); // Match animation duration
      return () => clearTimeout(timer);
    }
  }, [isClosing]);

  // Tambahkan event listener untuk scroll saat popup terbuka
  useEffect(() => {
    if (isSharePopupOpen) {
      const handleScroll = () => {
        setIsClosing(true); // Tutup popup saat scroll
      };

      window.addEventListener('scroll', handleScroll);
      return () => {
        window.removeEventListener('scroll', handleScroll);
      };
    }
  }, [isSharePopupOpen]);

  return (
    <div className="relative z-10">
      <style>
        {`
          @keyframes slideUp {
            from {
              transform: translateY(100%);
            }
            to {
              transform: translateY(0);
            }
          }
          @keyframes slideDown {
            from {
              transform: translateY(0);
            }
            to {
              transform: translateY(100%);
            }
          }
          .animate-slide-up {
            animation: slideUp 0.3s ease-out forwards;
          }
          .animate-slide-down {
            animation: slideDown 0.3s ease-out forwards;
          }
        `}
      </style>
      <button
        onClick={() => setIsSharePopupOpen(true)}
        className="relative group flex items-center justify-center w-10 h-10 bg-gray-100 rounded-full hover:bg-gray-200 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-pink-500"
        aria-label="Bagikan Produk"
      >
        <svg
          className="w-6 h-6 text-gray-600 group-hover:text-gray-800 transition-colors duration-200"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81a3 3 0 003-3 3 3 0 00-3-3 3 3 0 00-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9a3 3 0 00-3 3 3 3 0 003 3c.79 0 1.5-.31 2.04-.81l7.12 4.15c-.05.21-.08.43-.08.66 0 1.61 1.31 2.91 2.92 2.91 1.61 0 2.92-1.3 2.92-2.91A2.92 2.92 0 0018 16.08z"
          />
        </svg>
        <span className="absolute hidden group-hover:block bg-gray-800 text-white text-xs font-poppins rounded px-2 py-1 -top-8 right-0 transform translate-x-1/4 transition-all duration-300">
          Bagikan
        </span>
      </button>

      {isSharePopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-transparent backdrop-blur-sm"
          onClick={handleClose}
        >
          <div
            className={`w-full bg-white rounded-t-3xl p-6 max-w-md mx-auto shadow-2xl ${isClosing ? 'animate-slide-down' : 'animate-slide-up'
              }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-center mb-4">
              <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
            </div>
            <h2 className="text-center font-poppins font-semibold text-lg text-gray-800 mb-6">
              Bagikan ke Media Sosial
            </h2>
            <div className="grid grid-cols-4 gap-4 justify-items-center">
              <button
                onClick={shareToWhatsApp}
                className="flex flex-col items-center text-xs font-poppins text-gray-600 hover:text-green-600 transition-colors duration-200"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/733/733585.png"
                  alt="WhatsApp"
                  className="w-10 h-10 mb-2"
                />
                WhatsApp
              </button>
              <button
                onClick={shareToFacebook}
                className="flex flex-col items-center text-xs font-poppins text-gray-600 hover:text-blue-600 transition-colors duration-200"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/733/733547.png"
                  alt="Facebook"
                  className="w-10 h-10 mb-2"
                />
                Facebook
              </button>
              <button
                onClick={shareToTwitter}
                className="flex flex-col items-center text-xs font-poppins text-gray-600 hover:text-blue-400 transition-colors duration-200"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/733/733579.png"
                  alt="Twitter"
                  className="w-10 h-10 mb-2"
                />
                Twitter
              </button>
              <button
                onClick={copyLink}
                className="flex flex-col items-center text-xs font-poppins text-gray-600 hover:text-gray-800 transition-colors duration-200"
              >
                <img
                  src="https://cdn-icons-png.flaticon.com/512/10275/10275739.png"
                  alt="Salin"
                  className="w-10 h-10 mb-2"
                />
                Salin
              </button>
            </div>
            <button
              onClick={handleClose}
              className="w-full mt-6 bg-red-100 text-red-600 font-poppins font-medium text-sm py-2 rounded-lg hover:bg-red-200 hover:text-red-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {showAlert && <SweetAlert {...showAlert} />}
    </div>
  );
}