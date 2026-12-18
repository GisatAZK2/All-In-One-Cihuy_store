import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { User, LogOut, Edit, Award, Trash2, Heart, Package, MapPin, MessageCircle } from 'lucide-react';
import Swal from 'sweetalert2';
import { getUser, deleteUser } from '../api/AuthGet';
import { getSellerPortalUrl } from '../config/portalUrl';
import { SearchComponent } from '../handlers/searchHandlers';
import { useCart } from '../handlers/keranjangCount';
import HeaderSweetAlert from '../Ui/HeaderAlert';
import SidebarMobile from './SidebarMobile';
import CompleteProfileBubble from '../Ui/CompleteProfileBubble';

const clearBuyerSession = () => {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userId');
  localStorage.removeItem('buyer_token');
  if (!localStorage.getItem('seller_token')) {
    localStorage.removeItem('token');
  }
  localStorage.removeItem('username');
  localStorage.removeItem('avatar');
  localStorage.removeItem('isSeller');
  localStorage.removeItem('isGoogleOtp');
  window.dispatchEvent(new Event('buyer-auth-change'));
  document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  fetch('/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
};

const clearCookies = () => {
  document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
};

function ProfileDropdown({ isOpen, onToggle, isLoggedIn, username, onLogout, onDelete, isProfileIncomplete, inTopbar = false }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const userId = localStorage.getItem('userId');
  const triggerClass = inTopbar
    ? isOpen
      ? 'border-white/40 bg-white/10 text-[#FFEEB3]'
      : 'border-transparent bg-transparent text-white/90 hover:bg-white/10 hover:text-[#FFEEB3]'
    : isOpen
      ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
      : 'bg-white border-[#DDE5EA] text-[#24333C] hover:border-[#24333C]';

  return (
    <div className="relative">
      {isLoggedIn ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          aria-expanded={isOpen}
          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${triggerClass}`}
        >
          <User className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="max-w-[90px] truncate">{username || 'Profil'}</span>
          <CompleteProfileBubble isProfileIncomplete={isProfileIncomplete} />
        </button>
      ) : (
        <Link
          to="/login"
          className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${
            inTopbar
              ? 'border-transparent bg-transparent text-white/90 hover:bg-white/10 hover:text-[#FFEEB3]'
              : 'bg-white border-[#DDE5EA] text-[#24333C] hover:border-[#24333C]'
          }`}
        >
          <User className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Masuk</span>
        </Link>
      )}

      {isLoggedIn && isOpen && pathname !== '/akun' ? (
        <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DDE5EA] rounded-2xl shadow-xl py-2 z-50">
          <Link
            to="/akun"
            onClick={onToggle}
            className="w-full px-4 py-2 text-xs font-bold text-[#24333C] hover:bg-[#FFFDF7] flex items-center gap-2.5"
          >
            <User className="w-3.5 h-3.5 text-[#F47321]" />
            <span>Akun &amp; Menu</span>
          </Link>
          <div className="my-1 border-t border-[#DDE5EA]" />
          {isLoggedIn ? (
            <>
              <div className="px-4 py-2.5 border-b border-[#DDE5EA] bg-[#FFFDF7]">
                <p className="text-xs font-bold text-[#24333C] truncate">{username || 'Pelanggan'}</p>
                <p className="text-[11px] text-[#526470]">Akun Pembeli Terverifikasi</p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(userId ? `/edit-profile?id=${userId}` : '/login');
                  onToggle();
                }}
                className="w-full text-left px-4 py-2 text-xs font-semibold text-[#24333C] hover:bg-[#FFFDF7] flex items-center gap-2.5 cursor-pointer"
              >
                <Edit className="w-3.5 h-3.5 text-[#526470]" />
                <span>Edit Profil</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/loyalty');
                  onToggle();
                }}
                className="w-full text-left px-4 py-2 text-xs font-semibold text-[#24333C] hover:bg-[#FFFDF7] flex items-center gap-2.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-[#F47321]" />
                <span>Koin Loyalty &amp; Afiliasi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/StatusPesanan');
                  onToggle();
                }}
                className="hidden lg:flex w-full text-left px-4 py-2 text-xs font-semibold text-[#24333C] hover:bg-[#FFFDF7] items-center gap-2.5 cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 text-[#526470]" />
                <span>Pesanan</span>
              </button>
              <div className="my-1 border-t border-[#DDE5EA]" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onLogout();
                }}
                className="w-full text-left px-4 py-2 text-xs font-bold text-[#C82828] hover:bg-[#FEF2F2] flex items-center gap-2.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="hidden lg:flex w-full text-left px-4 py-2 text-[11px] font-semibold text-[#526470] hover:text-[#C82828] hover:bg-[#FEF2F2] items-center gap-2.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus Akun</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/login');
                onToggle();
              }}
              className="w-full text-left px-4 py-2.5 text-xs font-bold text-[#F47321] hover:bg-[#FFFDF7] cursor-pointer"
            >
              Masuk / Daftar Pembeli →
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function Header() {
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('isLoggedIn') === 'true');
  const [username, setUsername] = useState('');
  const [isProfileIncomplete, setIsProfileIncomplete] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const mobileSearchHidden = (() => {
    const path = location.pathname.toLowerCase();
    return path === '/checkout' || path.startsWith('/checkout/') || path === '/keranjang' ||
      path === '/statuspesanan' || path === '/riwayatpesanan' || path.startsWith('/pesanan/');
  })();
  const { cartCount } = useCart() || { cartCount: 0 };
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    const loggedInStatus = localStorage.getItem('isLoggedIn') === 'true';
    const userId = localStorage.getItem('userId');
    const storedUsername = localStorage.getItem('username');
    const storedAvatar = localStorage.getItem('avatar');
    setIsLoggedIn(loggedInStatus);

    if (loggedInStatus) {
      if (!userId) {
        clearBuyerSession();
        setIsLoggedIn(false);
        setUsername('');
        return;
      }
      if (storedUsername) {
        setUsername(storedUsername);
        setIsProfileIncomplete(!storedUsername || !storedAvatar);
      }
      getUser(userId)
        .then((data) => {
          setUsername(data.user.username);
          localStorage.setItem('username', data.user.username);
          if (data.user.avatar) localStorage.setItem('avatar', data.user.avatar);
          else localStorage.removeItem('avatar');
          setIsProfileIncomplete(
            !data.user.username || !data.user.avatar || !data.user.alamat_lengkap || !data.user.kode_pos
          );
        })
        .catch((error) => {
          const isAuthErr = error?.status === 401;
          if (isAuthErr) {
            clearBuyerSession();
            setIsLoggedIn(false);
            setUsername('');
          }
        });
    } else {
      setUsername('');
      setIsProfileIncomplete(false);
    }

  }, []);

  useEffect(() => {
    setIsProfileDropdownOpen(false);
    const loggedInStatus = localStorage.getItem('isLoggedIn') === 'true';
    const userId = localStorage.getItem('userId');
    const storedUsername = localStorage.getItem('username');
    const storedAvatar = localStorage.getItem('avatar');

    if (loggedInStatus && !userId) {
      setIsLoggedIn(false);
      setUsername('');
      setIsProfileIncomplete(false);
      return;
    }

    setIsLoggedIn(loggedInStatus);
    setUsername(loggedInStatus ? storedUsername || '' : '');
    setIsProfileIncomplete(loggedInStatus && (!storedUsername || !storedAvatar));
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogoutConfirm = async () => {
    clearBuyerSession();
    setIsLoggedIn(false);
    setUsername('');
    setIsProfileIncomplete(false);
    setIsProfileDropdownOpen(false);
    setShowLogoutConfirm(false);
    await Swal.fire({
      icon: 'success',
      title: 'Logout Berhasil',
      text: 'Anda telah keluar dari akun Anda.',
      confirmButtonText: 'OK',
    });
    navigate('/login');
  };

  const handleDeleteConfirm = async () => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      navigate('/login');
      return;
    }
    try {
      await deleteUser(userId);
      clearBuyerSession();
      clearCookies();
      setShowDeleteConfirm(false);
      await Swal.fire({
        icon: 'success',
        title: 'Akun Dihapus',
        text: 'Akun Anda telah berhasil dihapus.',
        confirmButtonText: 'OK',
      });
      navigate('/login');
    } catch (error) {
      setShowDeleteConfirm(false);
      await Swal.fire({
        icon: 'error',
        title: 'Gagal Menghapus Akun',
        text: error?.error || 'Silakan coba lagi.',
        confirmButtonText: 'OK',
      });
    }
  };

  const navItems = [
    { label: 'Peta UMKM', to: '/peta-umkm', icon: MapPin, activeMatch: (p) => p === '/peta-umkm' },
    ...(isLoggedIn
      ? [
          { label: 'Wishlist', to: '/wishlist', icon: Heart, activeMatch: (p) => p === '/wishlist' },
          {
            label: 'Pesanan',
            to: '/StatusPesanan',
            iconSrc: '/assets/ic-menu/Ic-Dikemas.gif',
            activeMatch: (p) => ['/statuspesanan', '/riwayatpesanan'].includes(p.toLowerCase()),
          },
          {
            label: 'Keranjang',
            to: '/keranjang',
            iconSrc: '/assets/ic-menu/Ic-Keranjang.gif',
            isEmphasized: true,
            activeMatch: (p) => p === '/keranjang',
          },
        ]
      : []),
  ];

  return (
    <>
      <HeaderSweetAlert
        show={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogoutConfirm}
        title="Konfirmasi Logout"
        text="Apakah Anda yakin ingin keluar?"
      />
      <HeaderSweetAlert
        show={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="Konfirmasi Hapus Akun"
        text="Apakah Anda yakin ingin menghapus akun Anda? Tindakan ini tidak dapat dibatalkan."
        confirmButtonColor="red"
      />

      {/* Top Dark Ink Promo Strip */}
      <div className="hidden lg:block bg-[#24333C] text-[#FFEEB3] text-[11px] sm:text-xs py-2 px-4 sm:px-6 lg:px-8 border-b border-black/15">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1">
          <span className="font-medium text-center sm:text-left">
            Gratis ongkir pengiriman lokal hingga 3 km • Pembayaran cepat dengan QRIS &amp; Midtrans
          </span>
          <div className="hidden sm:flex items-center gap-3 text-white/90">
            <Link to="/faq" className="hover:text-[#FFEEB3] transition-colors">
              Pusat Bantuan
            </Link>
            <span className="text-[#64748B]">|</span>
            <a href={getSellerPortalUrl('/seller-portal/register-seller')} className="hover:text-[#FFEEB3] transition-colors">
              Buka Toko UMKM
            </a>
            <span className="text-[#64748B]">|</span>
            <Link to="/about" className="hover:text-[#FFEEB3] transition-colors">
              Tentang Kami
            </Link>
            <span className="hidden lg:inline text-[#64748B]">|</span>
            <div className="hidden lg:block" ref={profileDropdownRef}>
              <ProfileDropdown
                isOpen={isProfileDropdownOpen}
                onToggle={() => setIsProfileDropdownOpen((p) => !p)}
                isLoggedIn={isLoggedIn}
                username={username}
                onLogout={() => {
                  setShowLogoutConfirm(true);
                  setIsProfileDropdownOpen(false);
                }}
                onDelete={() => {
                  setShowDeleteConfirm(true);
                  setIsProfileDropdownOpen(false);
                }}
                isProfileIncomplete={isProfileIncomplete}
                inTopbar
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Sticky White Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#DCE3E9] shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2 sm:px-6 lg:h-16 lg:flex-row lg:items-center lg:gap-4 lg:px-8 lg:py-0">
          <div className="flex min-w-0 items-center justify-between gap-2 lg:contents">
            {/* Logo */}
            <Link to="/home?sort=Semua" className="flex min-w-0 shrink-0 items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#24333C] bg-[#FFEEB3] p-1.5">
                <img src="/Logo-Aplikasi.svg" alt="Cihuy Store Logo" className="h-full w-full object-contain" />
              </div>
              <div className="leading-tight">
                <div className="text-xs font-extrabold tracking-tight text-[#24333C] sm:text-sm">CIHUY STORE</div>
                <div className="text-[9px] font-bold uppercase tracking-wide text-[#F47321] sm:text-[10px] sm:tracking-wider">
                  BELANJA PRODUK LOKAL
                </div>
              </div>
            </Link>

            {/* Compact controls stay beside the logo on small screens. */}
            <div className="flex shrink-0 items-center gap-2 lg:hidden">
              <Link
                to="/chat"
                aria-label="Chat dan hubungi kami"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#24333C] bg-[#FFEEB3] text-[#24333C] transition-colors hover:bg-[#ffe38a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                to="/keranjang"
                aria-label={`Keranjang${cartCount > 0 ? `, ${cartCount} barang` : ''}`}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#24333C] bg-[#FFEEB3] text-[#24333C] transition-colors hover:bg-[#ffe38a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
              >
                <img src="/assets/ic-menu/Ic-Keranjang.gif" alt="" aria-hidden="true" className="h-7 w-7 object-contain mix-blend-multiply" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-white bg-[#F47321] px-1 text-[9px] font-extrabold leading-none text-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>

          <div className={`${mobileSearchHidden ? 'hidden' : 'flex'} w-full min-w-0 lg:flex lg:min-w-[220px] lg:flex-1`}>
            <SearchComponent />
          </div>

          {/* Desktop navigation */}
          <nav className="hidden shrink-0 items-center gap-2 lg:flex" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const active = item.activeMatch(location.pathname, location.hash);
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={item.onClick}
                  aria-label={item.isEmphasized ? `Keranjang${cartCount > 0 ? `, ${cartCount} barang` : ''}` : undefined}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[6px] transition-colors border whitespace-nowrap ${
                    item.isEmphasized
                      ? 'relative h-12 w-12 rounded-full border border-[#24333C] bg-[#FFEEB3] text-[#24333C] hover:bg-[#ffe38a]'
                      : active
                        ? 'px-2.5 py-1.5 text-[11px] bg-[#FFEEB3] border-[#24333C] font-semibold text-[#24333C]'
                        : 'px-2.5 py-1.5 text-[11px] bg-white border-[#DCE3E9] font-medium text-[#24333C] hover:border-[#24333C] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {item.isEmphasized ? (
                    <>
                      <img
                        src={item.iconSrc}
                        alt=""
                        aria-hidden="true"
                        className="h-7 w-7 object-contain mix-blend-multiply"
                      />
                      {cartCount > 0 && (
                        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-white bg-[#F47321] px-1 text-[9px] font-extrabold leading-none text-white">
                          {cartCount}
                        </span>
                      )}
                    </>
                  ) : item.iconSrc ? (
                    <img
                      src={item.iconSrc}
                      alt=""
                      aria-hidden="true"
                      className="h-5 w-5 object-contain"
                    />
                  ) : Icon ? (
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {!item.isEmphasized && item.label}
                </Link>
              );
            })}
          </nav>

        </div>
      </header>
      <SidebarMobile isLoggedIn={isLoggedIn} />
    </>
  );
}
