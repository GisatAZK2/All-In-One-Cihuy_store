import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const DirectionsArrow = () => {
  const [isVisible, setIsVisible] = useState(true);

  // Enhanced animations
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { type: 'spring', stiffness: 400, damping: 25 }
    }
  };

  const arrowVariants = {
    bounce: {
      y: [0, -10, 0],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut'
      }
    },
    hover: {
      scale: 1.1,
      transition: { duration: 0.3 }
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 100) {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50"
          initial="hidden"
          animate="visible"
          exit="hidden"
          variants={containerVariants}
        >
          <div className="flex flex-col items-center">
            {/* Text with modern styling */}
            <motion.div
              className="bg-yellow-500/90 text-white text-sm font-semibold px-4 py-2 rounded-full shadow-lg shadow-yellow-500/30 mb-2"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
            >
              SCROLL KEBAWAH
            </motion.div>
            
            {/* Animated arrow */}
            <motion.div
              variants={arrowVariants}
              animate="bounce"
              whileHover="hover"
              className="text-yellow-500 bg-white/80 p-2 rounded-full shadow-md"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-8 h-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 14l-7 7m0 0l-7-7m7 7V3"
                />
              </svg>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DirectionsArrow;