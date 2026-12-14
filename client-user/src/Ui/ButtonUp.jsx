import { useState, useEffect } from 'react';
import { FaChevronUp } from 'react-icons/fa';

function ButtonUp() {
  const [isVisible, setIsVisible] = useState(false);

  // Toggle button visibility based on scroll position
  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 100);
    };

    window.addEventListener('scroll', toggleVisibility);
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  // Scroll to top smoothly
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <button
      onClick={scrollToTop}
      className={`fixed bottom-4 right-4 z-50 bg-yellow-500/30 backdrop-blur-sm text-black w-10 h-10 rounded-full flex items-center justify-center shadow-md hover:bg-yellow-600/40 transition-all duration-300 transform ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
      aria-label="Scroll to top"
    >
      <FaChevronUp className="text-base" aria-hidden="true" />
    </button>
  );
}

export default ButtonUp;
