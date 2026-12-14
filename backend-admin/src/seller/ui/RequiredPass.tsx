import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import zxcvbn from 'zxcvbn';

export default function RequiredPass({ password, onStrengthChange }: any) {
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    feedback: 'Masukkan kata sandi',
  });

  // Handle password strength
  useEffect(() => {
    if (password) {
      const result = zxcvbn(password);
      const translatedSuggestions = result.feedback.suggestions.map((suggestion) =>
        translateSuggestion(suggestion)
      );
      setPasswordStrength({
        score: result.score,
        feedback:
          translatedSuggestions.length > 0
            ? translatedSuggestions.join(' ')
            : getDefaultFeedback(result.score),
      });
    } else {
      setPasswordStrength({ score: 0, feedback: 'Masukkan kata sandi' });
    }
  }, [password]);

  // Beri tahu perubahan strength pw
  useEffect(() => {
    if (onStrengthChange) {
      onStrengthChange(passwordStrength);
    }
  }, [passwordStrength, onStrengthChange]);

  const translateSuggestion = (suggestion) => {
    switch (suggestion) {
      case 'Add another word or two':
        return 'Tambahkan satu atau dua kata lagi';
      case 'Uncommon words are better':
        return 'Kata yang tidak umum lebih baik';
      case 'Avoid repeated words and characters':
        return 'Hindari kata atau karakter yang berulang';
      default:
        return suggestion;
    }
  };

  const getDefaultFeedback = (score) => {
    switch (score) {
      case 0:
      case 1:
        return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter, termasuk huruf besar, kecil, angka, dan simbol.';
      case 2:
      case 3:
        return 'Kata sandi cukup baik, tetapi bisa lebih kuat. Tambahkan simbol atau huruf besar.';
      case 4:
        return 'Kata sandi kuat!';
      default:
        return '';
    }
  };

  const getStrengthColor = (score) => {
    switch (score) {
      case 0:
      case 1:
        return 'bg-red-500';
      case 2:
      case 3:
        return 'bg-yellow-500';
      case 4:
        return 'bg-green-500';
      default:
        return 'bg-gray-300';
    }
  };

  return (
    <div className="mt-2">
      <div className="h-1 w-full bg-gray-300 rounded-full">
        <motion.div
          className={`h-full rounded-full ${getStrengthColor(passwordStrength.score)}`}
          initial={{ width: '0%' }}
          animate={{ width: `${(passwordStrength.score + 1) * 20}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>
      <p className="text-xs text-gray-600 mt-1">{passwordStrength.feedback}</p>
    </div>
  );
}