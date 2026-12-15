import React, { useEffect, useState } from 'react';

const TypingAnimation = ({ staticText, words, theme }: any) => {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentText, setCurrentText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(150);

  useEffect(() => {
    const wordsArray = words || ['Dashboard', 'Cihuy Store'];
    const currentWord = wordsArray[currentWordIndex];

    const handleTyping = () => {
      if (!isDeleting) {
        // Typing animation
        if (currentText.length < currentWord.length) {
          setCurrentText(currentWord.slice(0, currentText.length + 1));
          setTypingSpeed(150); // Speed for typing
        } else {
          // Pause before deleting
          setTimeout(() => setIsDeleting(true), 1000);
        }
      } else {
        // Deleting animation
        if (currentText.length > 0) {
          setCurrentText(currentText.slice(0, -1));
          setTypingSpeed(100); // Speed for deleting
        } else {
          // Move to next word after deletion
          setIsDeleting(false);
          setCurrentWordIndex((prev) => (prev + 1) % wordsArray.length);
          setTypingSpeed(150); // Reset to typing speed
        }
      }
    };

    const typingTimeout = setTimeout(handleTyping, typingSpeed);

    return () => clearTimeout(typingTimeout);
  }, [currentText, isDeleting, currentWordIndex, typingSpeed, words]);

  return (
    <h1
      className={`text-3xl font-bold ${
        theme === 'dark' ? 'text-gray-100' : 'text-gray-900'
      } mb-2 inline-flex items-center`}
    >
      {staticText}&nbsp;
      <span className="relative">
        {currentText}
        <span
          className={`inline-block w-1 h-6 ml-1 ${
            theme === 'dark' ? 'bg-yellow-400' : 'bg-yellow-600'
          } animate-pulse`}
        ></span>
      </span>
    </h1>
  );
};

export default TypingAnimation;