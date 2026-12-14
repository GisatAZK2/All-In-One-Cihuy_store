import { useEffect, useState } from 'react';

function Splash() {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    const hasShownSplash = localStorage.getItem('splashShown');
    if (hasShownSplash) return undefined;

    setIsVisible(true);
    document.body.style.overflow = 'hidden';

    const animationTimer = setTimeout(() => setIsAnimating(true), 300);
    const hideTimer = setTimeout(() => {
      localStorage.setItem('splashShown', 'true');
      setIsVisible(false);
      document.body.style.overflow = 'auto';
    }, 2500);

    return () => {
      clearTimeout(animationTimer);
      clearTimeout(hideTimer);
      document.body.style.overflow = 'auto';
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/30 overflow-hidden backdrop-blur-sm"
      onClick={() => {
        localStorage.setItem('splashShown', 'true');
        setIsVisible(false);
        document.body.style.overflow = 'auto';
      }}
    >
      <div className={`absolute top-0 bottom-0 left-0 w-1/2 transition-all duration-1000 ease-out ${isAnimating ? '-translate-x-full' : 'translate-x-0'}`}>
        <div className="absolute inset-0 bg-yellow-500"></div>
        <div className="absolute top-1/2 right-0 w-16 h-32 -translate-y-1/2 bg-transparent clip-door-cutout"></div>
      </div>

      <div className={`absolute top-0 bottom-0 right-0 w-1/2 transition-all duration-1000 ease-out ${isAnimating ? 'translate-x-full' : 'translate-x-0'}`}>
        <div className="absolute inset-0 bg-yellow-500"></div>
        <div className="absolute top-1/2 left-0 w-16 h-32 -translate-y-1/2 bg-transparent clip-door-cutout"></div>
      </div>

      <div className="absolute top-1/2 left-1/2 w-32 h-32 -translate-x-1/2 -translate-y-1/2 bg-transparent rounded-full overflow-hidden">
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-500 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
          <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>

      <div className={`absolute top-1/2 left-1/2 w-32 h-32 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 delay-500 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}>
        <img
          src="/Logo-Aplikasi.svg"
          alt="CIHUY STORE"
          className="w-full h-full object-contain filter brightness-0 invert"
        />
      </div>

      <div className={`absolute inset-0 bg-gradient-to-b from-yellow-200/30 to-transparent opacity-0 ${isAnimating ? 'opacity-30 animate-pulse' : ''}`}></div>

      <div className={`absolute bottom-10 left-0 right-0 text-center text-white opacity-0 ${isAnimating ? 'opacity-100' : ''} transition-opacity duration-500 delay-700`}>
        <p className="text-xl font-light">SELAMAT DATANG</p>
        <p className="text-3xl font-bold mt-2">DI CIHUY STORE</p>
      </div>
    </div>
  );
}

export default Splash;
