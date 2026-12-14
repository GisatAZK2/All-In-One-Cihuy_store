
import { Link } from 'react-router-dom';

export default function Error({ message }) {
  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-gray-50 to-white text-gray-800 font-inter flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-6 text-center">
        <img
          alt="CIHUY Store"
          className="mx-auto mb-4 filter grayscale brightness-0 w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32"
          src="/Logo-Aplikasi.svg"
        />
        <p className="text-lg text-red-600 font-robotoSlab font-semibold mb-4">{message}</p>
        <p className="text-sm font-inter text-gray-600 mb-6">Silakan hubungi admin untuk bantuan lebih lanjut.</p>
        <Link
          to="/contact"
          className="inline-block bg-[#FBBF24] text-white font-poppins font-semibold px-6 py-3 rounded-lg hover:bg-[#D4A017] focus:ring-2 focus:ring-[#FBBF24] focus:outline-none transition-all duration-200"
        >
          HUBUNGI PENGEMBANG
        </Link>
      </div>
    </div>
  );
}
