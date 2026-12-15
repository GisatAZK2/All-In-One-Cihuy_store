
import { Link } from 'react-router-dom';

export default function Error({ message }) {
  return (
    <div className="min-h-screen w-full bg-[#FFFDF7] text-[#24333C] flex flex-col items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-[#DCE3E9] rounded-2xl p-7 text-center">
        <div className="h-20 w-20 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 p-3 mx-auto mb-4 flex items-center justify-center">
          <img
            alt="CIHUY Store"
            className="w-full h-full object-contain"
            src="/Logo-Aplikasi.svg"
          />
        </div>
        <p className="text-lg text-[#C82828] font-extrabold mb-2">{message}</p>
        <p className="text-sm text-[#526470] mb-6">Silakan kembali ke beranda atau hubungi tim dukungan kami untuk bantuan lebih lanjut.</p>
        <div className="flex items-center justify-center gap-2.5">
          <Link
            to="/home?sort=Terdekat"
            className="inline-block bg-[#24333C] text-[#FFEEB3] font-bold text-xs px-5 py-2.5 rounded-[8px] hover:bg-[#1B272E] transition-colors"
          >
            Beranda
          </Link>
          <Link
            to="/contact"
            className="inline-block bg-[#F47321] text-white font-bold text-xs px-5 py-2.5 rounded-[8px] hover:bg-[#D96218] transition-colors"
          >
            Hubungi Kami
          </Link>
        </div>
      </div>
    </div>
  );
}
