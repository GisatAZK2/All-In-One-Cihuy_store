import React from 'react';
import { FaExclamationTriangle } from 'react-icons/fa';

class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
          <FaExclamationTriangle className="text-yellow-500 text-5xl mb-4" aria-hidden="true" />
          <h2 className="text-lg font-poppins font-semibold text-gray-700">Terjadi Kesalahan</h2>
          <p className="text-sm text-gray-500 font-inter mt-2">Gagal memuat pesanan. Silakan coba lagi.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-[#F47321] text-white text-xs font-bold py-2.5 px-6 rounded-[8px] hover:bg-[#D96218] transition-colors cursor-pointer"
          >
            Muat Ulang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
