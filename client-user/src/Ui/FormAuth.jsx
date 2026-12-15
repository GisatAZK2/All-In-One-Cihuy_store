import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, Store } from 'lucide-react';
import { getSellerPortalUrl } from '../config/portalUrl';
import SweetAlert from './SweetAlert';

const DEFAULT_HIGHLIGHTS = [
  'Gratis ongkir lokal untuk radius di bawah 3 km dari toko UMKM',
  'Pembayaran cepat & aman via Xendit (QRIS, Virtual Account, E-Wallet)',
  'Kumpulkan Koin Loyalty & pantau pesanan dengan bukti QR Serah Terima',
];

const FormAuth = ({ children, alertConfig, setAlertConfig, title, subtitle }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#FEF9E3] text-[#24333C]">
      {alertConfig ? <div className="fixed inset-0 bg-[#24333C]/40 backdrop-blur-[2px] z-50" /> : null}

      {/* White Top Header */}
      <header className="h-16 bg-white border-b border-[#DCE3E9] px-4 sm:px-12 lg:px-16 flex items-center justify-between shrink-0">
        <Link to="/home?sort=Terdekat" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#FFEEB3] border border-[#24333C] p-1.5 flex items-center justify-center shrink-0">
            <img alt="CIHUY Store Logo" className="w-full h-full object-contain" src="/Logo-Aplikasi.svg" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-extrabold tracking-tight text-[#24333C]">CIHUY STORE</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F47321]">
              BELANJA PRODUK LOKAL
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs font-semibold text-[#526470]">
          <a
            href={getSellerPortalUrl('/seller-portal/login')}
            className="hidden sm:inline hover:text-[#24333C] transition-colors"
          >
            Masuk Seller Portal
          </a>
          <a
            href={getSellerPortalUrl('/admin-login')}
            className="hidden md:inline hover:text-[#24333C] transition-colors"
          >
            Masuk Admin
          </a>
          <Link to="/faq" className="hidden sm:inline hover:text-[#24333C] transition-colors">
            Pusat Bantuan
          </Link>
          <Link
            to="/home?sort=Terdekat"
            className="px-3 py-1.5 rounded-[6px] border border-[#DCE3E9] bg-[#F8FAFC] hover:border-[#24333C] text-[#24333C] transition-colors"
          >
            ← Beranda
          </Link>
        </div>
      </header>

      {/* Main Split Auth Layout */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-12 lg:px-16 lg:py-10 bg-[#FEF9E3]">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Showcase directly on #FEF9E3 */}
          <section className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-5">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C] text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-4">
                <Store className="w-3.5 h-3.5 text-[#F47321]" />
                <span>BELANJA PRODUK UMKM LOKAL</span>
              </div>

              <h1 className="text-[28px] font-bold text-[#24333C] tracking-tight leading-snug">
                {title || 'Selamat Datang di Cihuy Store'}
              </h1>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F47321] mt-1">
                {subtitle || 'PUSAT BELANJA UMKM TERDEKAT'}
              </p>
              <p className="text-sm text-[#64748B] leading-relaxed mt-3">
                Temukan kopi nusantara, kuliner daerah, kriya batik, dan kebutuhan harian langsung dari pelaku UMKM terbaik di sekitar Anda.
              </p>
            </div>

            <div className="bg-white border border-[#DCE3E9] rounded-[12px] p-5 space-y-3 shadow-xs">
              <div className="flex items-center gap-3 pb-3 border-b border-[#DCE3E9]">
                <div className="h-12 w-12 rounded-xl bg-[#FFEEB3] border border-[#24333C]/20 p-2 flex items-center justify-center shrink-0">
                  <img alt="CIHUY Store Logo" className="w-full h-full object-contain" src="/Logo-Aplikasi.svg" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#24333C]">Belanja Aman &amp; Lokal</div>
                  <div className="text-xs text-[#64748B]">Pembayaran instan QRIS &amp; Xendit terintegrasi</div>
                </div>
              </div>

              <div className="space-y-2.5">
                {DEFAULT_HIGHLIGHTS.map((item) => (
                  <div key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0D7A52] mt-0.5 shrink-0" />
                    <span className="text-xs font-medium text-[#24333C] leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right Form Card */}
          <section className="w-full lg:col-span-6 max-w-[460px] mx-auto">
            <div className="bg-white border border-[#DCE3E9] rounded-[16px] p-6 sm:p-8 shadow-[0px_12px_28px_0px_#24333D24]">
              <div className="lg:hidden flex flex-col items-center text-center mb-6">
                <div className="h-14 w-14 rounded-xl bg-[#FFEEB3] border border-[#24333C] p-2 mb-3">
                  <img alt="CIHUY Store Logo" className="w-full h-full object-contain" src="/Logo-Aplikasi.svg" />
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#0D7A52]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Belanja UMKM Terverifikasi
                </span>
              </div>
              {children}
            </div>
          </section>
        </div>
      </main>

      {/* Dark Ink Footer */}
      <footer className="bg-[#24333C] text-[#FFEEB3] py-4 px-4 sm:px-12 lg:px-16">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span className="font-medium">© {new Date().getFullYear()} Cihuy Store — Belanja produk UMKM lokal lebih mudah.</span>
          <div className="flex items-center gap-4 text-white/90">
            <Link to="/faq" className="hover:text-[#FFEEB3]">
              FAQ
            </Link>
            <Link to="/syarat-ketentuan" className="hover:text-[#FFEEB3]">
              Syarat &amp; Ketentuan
            </Link>
          </div>
        </div>
      </footer>

      {alertConfig ? <SweetAlert {...alertConfig} onClose={() => setAlertConfig(null)} /> : null}
    </div>
  );
};

export default FormAuth;
