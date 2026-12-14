import { useEffect, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import SweetAlert from './SweetAlert';

const TypingAnimation = ({ text }) => {
  const [displayedText, setDisplayedText] = useState('');
  const controls = useAnimation();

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
  }, [text]);

  return (
    <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center">
      {displayedText}
      <motion.span
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.5, repeat: Infinity }}
        className="inline-block w-1 h-6 bg-gray-800 ml-1 align-middle"
      />
    </h1>
  );
};

const FormAuth = ({ children, alertConfig, setAlertConfig, title, subtitle }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-yellow-100 flex items-center justify-center p-4 sm:p-6">
      {alertConfig && <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50" />}
      <div className="container mx-auto flex flex-col md:flex-row items-center justify-center gap-8">
        <div className="hidden md:flex flex-col items-center justify-center w-full md:w-1/2">
          <img
            alt="CIHUY Store Logo"
            className="w-64 h-64 mb-6"
            src="./Logo-Aplikasi.svg"
          />
          <TypingAnimation text={title} />
          <p className="text-lg text-gray-600">{subtitle}</p>
        </div>
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm p-6 sm:p-8">
          <div className="md:hidden flex justify-center mb-6">
            <img
              alt="CIHUY Store Logo"
              className="w-32 h-32"
              src="./Logo-Aplikasi.svg"
            />
          </div>
          {children}
        </div>
      </div>
      {alertConfig && <SweetAlert {...alertConfig} onClose={() => setAlertConfig(null)} />}
    </div>
  );
};

export default FormAuth;