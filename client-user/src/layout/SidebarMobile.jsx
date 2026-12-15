import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  Award,
  CheckCircle2,
  Flame,
  Heart,
  HelpCircle,
  Home,
  Info,
  Mail,
  MapPin,
  Package,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';

function SidebarMobile({ isOpen, onClose }) {
  const location = useLocation();

  const navItems = [
    { path: '/home?sort=Terdekat', match: '/home', label: 'Beranda', icon: Home },
    { path: '/flash-sale/active', match: '/flash-sale', label: 'Flash Sale', icon: Flame },
    { path: '/Trending', match: '/Trending', label: 'Produk Trending', icon: Award },
    { path: '/peta-umkm', match: '/peta-umkm', label: 'Peta UMKM Terdekat', icon: MapPin },
    { path: '/wishlist', match: '/wishlist', label: 'Wishlist Saya', icon: Heart },
    { path: '/keranjang', match: '/keranjang', label: 'Keranjang Belanja', icon: ShoppingCart },
    { path: '/StatusPesanan', match: '/StatusPesanan', label: 'Status Pesanan', icon: Package },
    { path: '/RiwayatPesanan', match: '/RiwayatPesanan', label: 'Riwayat Pesanan', icon: Store },
    { path: '/loyalty', match: '/loyalty', label: 'Koin Loyalty & Afiliasi', icon: Award },
    { path: '/faq', match: '/faq', label: 'Pusat Bantuan (FAQ)', icon: HelpCircle },
    { path: '/about', match: '/about', label: 'Tentang Kami', icon: Info },
    { path: '/contact', match: '/contact', label: 'Hubungi Kami', icon: Mail },
  ];

  return (
    <>
      <div
        className={`fixed inset-0 bg-[#24333C]/40 backdrop-blur-[2px] z-40 transition-opacity duration-200 lg:hidden ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed top-0 right-0 w-72 h-full bg-white border-l border-[#DCE3E9] shadow-xl z-50 flex flex-col transform transition-transform duration-200 ease-out lg:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex justify-between items-center p-4 border-b border-[#DCE3E9]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#FFEEB3] border border-[#24333C] p-1.5 flex items-center justify-center">
              <img src="/Logo-Aplikasi.svg" alt="Cihuy Store Logo" className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#24333C]">CIHUY STORE</div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#F47321]">
                MENU BELANJA
              </div>
            </div>
          </div>
          <button
            type="button"
            className="h-8 w-8 rounded-lg border border-[#DCE3E9] bg-[#F8FAFC] flex items-center justify-center text-[#24333C]"
            onClick={onClose}
            aria-label="Tutup Menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const active =
              location.pathname === item.match ||
              (item.match !== '/home' && location.pathname.startsWith(item.match));
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-3 py-2.5 rounded-[8px] text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                    : 'bg-white border-transparent text-[#24333C] hover:bg-[#F8FAFC] hover:border-[#DCE3E9]'
                }`}
                onClick={onClose}
              >
                <Icon className={`mr-2.5 w-4 h-4 ${active ? 'text-[#24333C]' : 'text-[#526470]'}`} />
                <span className="flex-1">{item.label}</span>
                {active ? <CheckCircle2 className="w-3.5 h-3.5 text-[#0D7A52]" /> : null}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#DCE3E9] bg-[#24333C] text-[#FFEEB3] text-center">
          <p className="text-[11px] font-medium">
            © {new Date().getFullYear()} Cihuy Store — UMKM Lokal.
          </p>
        </div>
      </aside>
    </>
  );
}

SidebarMobile.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default SidebarMobile;
