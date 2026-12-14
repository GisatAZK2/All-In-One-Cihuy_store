import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

const NotFound = ({ currentTheme = 'light' }) => {
  const navigate = useNavigate();

  return (
    <div
      className={`min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 ${
        currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'
      }`}
    >
      <div
        className={`max-w-md w-full p-6 rounded-lg shadow-md border flex flex-col items-center justify-center ${
          currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        }`}
      >
        <AlertTriangle
          size={48}
          className={`mx-auto mb-4 ${
            currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'
          }`}
        />
        <h1
          className={`text-2xl font-bold mb-2 ${
            currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'
          }`}
        >
          TIDAK ADA APAPUN
        </h1>
        <p
          className={`text-sm mb-6 ${
            currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
          }`}
        >
          SILAHKAN TEKAN TOMBOL KEMBALI/BACKTOHOME DI BAWAH.
        </p>
        <button
          onClick={() => navigate('/')}
          className={`flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 focus:ring-2 focus:ring-yellow-400 ${
            currentTheme === 'dark'
              ? 'bg-yellow-600 text-white hover:bg-yellow-700'
              : 'bg-yellow-500 text-white hover:bg-yellow-600'
          }`}
          aria-label="Back to Home"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default NotFound;