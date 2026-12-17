import { Link } from 'react-router-dom';
import { getSellerPortalUrl } from '../config/portalUrl';
import { initialCategories } from '../Ui/MenuKategori';

const sanitizeName = (name) =>
  String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const Footer = () => {
  return (
    <footer className="hidden md:block bg-[#24333C] text-[#D8E2E8] w-full border-t border-[#1B272E] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-5 border-b border-white/10">
          <div className="md:col-span-5 flex items-start gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#FFEEB3] border border-white/20 p-1.5 flex items-center justify-center shrink-0">
              <img
                alt="Logo Cihuy Store"
                className="w-full h-full object-contain"
                src="/Logo-Aplikasi.svg"
              />
            </div>
            <div>
              <div className="text-sm font-extrabold tracking-tight text-white">CIHUY STORE</div>
              <p className="text-xs text-[#B4D7CD] mt-1 leading-relaxed max-w-sm">
                Marketplace produk UMKM lokal terdekat dengan pengiriman cepat dan pembayaran QRIS &amp; Midtrans.
              </p>
            </div>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFEEB3] mb-2.5">
              Kategori UMKM
            </h3>
            <div className="flex flex-wrap gap-2">
              {initialCategories.map((cat) => (
                <Link
                  key={cat.category_id}
                  to={`/kategori/${sanitizeName(cat.name)}/${cat.category_id}?categoryName=${encodeURIComponent(cat.name)}`}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-xs text-[#D8E2E8] hover:text-white transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#FFEEB3] mb-2.5">
              Akses Mitra &amp; Bantuan
            </h3>
            <ul className="space-y-1.5 text-xs">
              <li>
                <a href={getSellerPortalUrl('/seller-portal/login')} className="hover:text-[#FFEEB3] transition-colors">
                  Buka Toko UMKM (Seller Center)
                </a>
              </li>
              <li>
                <Link to="/peta-umkm" className="hover:text-[#FFEEB3] transition-colors">
                  Peta UMKM Terdekat
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#FFEEB3] transition-colors">
                  Hubungi Layanan CS
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span className="text-[#FFEEB3] font-medium">© {new Date().getFullYear()} Cihuy Store — Belanja produk UMKM lokal lebih mudah.</span>
          <div className="flex flex-wrap items-center gap-4 text-white/90">
            <Link to="/about" className="hover:text-[#FFEEB3] transition-colors">
              Tentang Kami
            </Link>
            <Link to="/faq" className="hover:text-[#FFEEB3] transition-colors">
              FAQ
            </Link>
            <Link to="/syarat-ketentuan" className="hover:text-[#FFEEB3] transition-colors">
              Syarat &amp; Ketentuan
            </Link>
            <Link to="/kebijakan-privasi" className="hover:text-[#FFEEB3] transition-colors">
              Kebijakan Privasi
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
