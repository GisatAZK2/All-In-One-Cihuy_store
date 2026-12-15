import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 bg-[#FFFDF7]">
      <div className="max-w-md w-full p-8 rounded-2xl border border-[#DCE3E9] bg-white flex flex-col items-center justify-center text-center">
        <div className="h-14 w-14 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center mb-4">
          <AlertTriangle size={28} className="text-[#F47321]" />
        </div>
        <h1 className="text-xl font-extrabold mb-2 text-[#24333C]">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm mb-6 text-[#526470]">
          Silakan kembali ke dashboard utama Seller Center Cihuy Store.
        </p>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-[8px] text-xs font-bold bg-[#F47321] text-white hover:bg-[#D96218] transition-colors cursor-pointer"
          aria-label="Kembali ke Dashboard"
        >
          Kembali ke Dashboard
        </button>
      </div>
    </div>
  );
};

export default NotFound;