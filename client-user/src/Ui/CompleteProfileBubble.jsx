import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';

const CompleteProfileBubble = ({ isProfileIncomplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const navigate = useNavigate();

  // Animation variants
  const containerVariants = {
    hidden: { 
      opacity: 0,
      y: 20,
      transition: { duration: 0.3 }
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { 
        type: 'spring',
        stiffness: 500,
        damping: 30
      }
    }
  };

  const bubbleVariants = {
    initial: { scale: 1 },
    pulse: {
      scale: [1, 1.1, 1],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      },
    },
    hover: {
      scale: 1.15,
      transition: { duration: 0.3 }
    }
  };

  const handleClick = () => {
    setIsVisible(false);
    const userId = localStorage.getItem('userId');
    navigate(userId ? `/edit-profile?id=${userId}` : '/login');
  };

  useEffect(() => {
    if (isProfileIncomplete && isVisible) {
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [isProfileIncomplete, isVisible]);

  if (!isProfileIncomplete || !isVisible) {
    return null;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed bottom-6 right-6 z-50"
          initial="hidden"
          animate="visible"
          exit="hidden"
          variants={containerVariants}
        >
          <motion.div
            className="relative group cursor-pointer"
            onClick={handleClick}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
            variants={bubbleVariants}
            initial="initial"
            animate={isHovered ? "hover" : "pulse"}
            whileTap={{ scale: 0.95 }}
            role="button"
            aria-label="Lengkapi Profil Anda"
          >
            {/* Main bubble */}
            <div className="w-12 h-12 bg-[#F47321] rounded-full shadow-lg border-2 border-white flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>

            {/* Improved chat tooltip */}
            {isHovered && (
              <motion.div
                className="absolute bottom-full mb-2 right-0 min-w-max bg-[#24333C] text-[#FFEEB3] text-xs font-semibold px-3 py-2 rounded-lg shadow-lg"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                transition={{ duration: 0.2 }}
              >
                <div className="relative">
                  <p className="whitespace-nowrap text-xs">Lengkapi profil Anda!</p>
                  {/* Improved chat pointer */}
                  <div className="absolute -bottom-3.5 right-2 w-3 h-3 bg-[#24333C] transform rotate-45"></div>
                </div>
              </motion.div>
            )}

            {/* Subtle glow effect */}
            <div className="absolute inset-0 rounded-full bg-yellow-400 opacity-0 group-hover:opacity-20 transition-opacity duration-300"></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

CompleteProfileBubble.propTypes = {
  isProfileIncomplete: PropTypes.bool.isRequired,
};

export default CompleteProfileBubble;