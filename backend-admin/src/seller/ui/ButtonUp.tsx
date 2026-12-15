import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

const ButtonUp = ({ currentTheme }: any) => {
  const [isVisible, setIsVisible] = useState(false);

  // Mengatur visibilitas tombol berdasarkan posisi scroll
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 100) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  // scroll ke atas
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <button
      onClick={scrollToTop}
      className={`
        fixed bottom-4 z-100 right-4 p-3 rounded-full shadow-lg transition-all duration-300
        ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}
        bg-[#24333C] text-[#FFEEB3] border border-[#DCE3E9] hover:bg-[#1B272E] cursor-pointer
      `}
      aria-label="Scroll to top"
    >
      <ArrowUp className="h-5 w-5" />
    </button>
  );
};

export default ButtonUp;