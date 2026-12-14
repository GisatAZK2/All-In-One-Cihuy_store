import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import {
  FaBars,
  FaChevronDown,
  FaEdit,
  FaEnvelope,
  FaHome,
  FaInfoCircle,
  FaMapMarkerAlt,
  FaQuestionCircle,
  FaSearch,
  FaSignInAlt,
  FaSignOutAlt,
  FaTimes,
  FaTrashAlt,
  FaUser,
  FaWallet,
} from 'react-icons/fa';
import PropTypes from 'prop-types';
import Swal from 'sweetalert2';
import { getUser, deleteUser } from '../api/AuthGet';
import { SearchComponent } from '../handlers/searchHandlers';
import { useHandleDropdownSelect } from '../handlers/DropdownHeadersHandlers';
import HeaderSweetAlert from '../Ui/HeaderAlert';
import SidebarMobile from './SidebarMobile';
import CompleteProfileBubble from '../Ui/CompleteProfileBubble';

// Clear only buyer session state without disturbing seller or admin cookies/storage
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
  document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  fetch('/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
};

function DropdownLokasi({ isOpen, onToggle }) {
  const [selectedOption, setSelectedOption] = useState('Terdekat');
  const [arrowRotation, setArrowRotation] = useState(0);
  const options = ['Terdekat', 'Terlaris', 'Terhemat'];
  const handleSelect = useHandleDropdownSelect(setSelectedOption, onToggle);
  const navigate = useNavigate();

  const handleToggle = (e) => {
    e.stopPropagation();
    setArrowRotation(isOpen ? 0 : 180);
    onToggle();
  };

  const handleOptionClick = (option, e) => {
    handleSelect(option, e);
    navigate(`/home?sort=${encodeURIComponent(option)}`);
  };

  return (
    <div className="relative" data-name="Dropdown-Lokasi">
      <div
        className="flex items-center space-x-2 cursor-pointer group bg-gray-100 rounded-full px-4 py-2 transition-all duration-300 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white shadow-md"
        onClick={handleToggle}
      >
        <FaMapMarkerAlt className="text-base group-hover:text-white" aria-hidden="true" />
        <span className="font-poppins font-semibold text-sm text-gray-800 group-hover:text-white">
          {selectedOption}
        </span>
        <FaChevronDown
          className="text-base transition-transform duration-300 group-hover:text-white"
          style={{ transform: `rotate(${arrowRotation}deg)` }}
          aria-hidden="true"
        />
      </div>
      <div
        className={`absolute top-full left-0 mt-2 w-44 bg-white border border-gray-200 rounded-xl shadow-xl z-20 transform transition-all duration-300 ease-in-out ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
      >
        {options.map((option) => (
          <div
            key={option}
            className="px-4 py-3 text-sm font-poppins font-medium text-gray-800 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white cursor-pointer transition-all duration-200 transform hover:scale-105 rounded-lg"
            onClick={(e) => handleOptionClick(option, e)}
          >
            {option}
          </div>
        ))}
      </div>
    </div>
  );
}

DropdownLokasi.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

function IcUser() {
  const avatar = localStorage.getItem('avatar');

  return (
    <div
      className="w-11 h-11 rounded-full bg-gray-100 overflow-hidden flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-lg"
      data-name="Ic-user"
    >
      {avatar ? (
        <img
          src={avatar}
          alt="User Avatar"
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <FaUser className="text-gray-600 text-xl hover:text-[#FBBF24] transition-colors duration-300" aria-hidden="true" />
      )}
    </div>
  );
}

function ProfileDropdown({ isOpen, onToggle, isLoggedIn, username, onLogout, onDelete, isProfileIncomplete }) {
  const navigate = useNavigate();
  const userId = localStorage.getItem('userId');

  const handleLogin = (e) => {
    e.stopPropagation();
    navigate('/login');
    onToggle();
  };

  const handleEditProfile = (e) => {
    e.stopPropagation();
    if (userId) {
      navigate(`/edit-profile?id=${userId}`);
    } else {
      navigate('/login');
    }
    onToggle();
  };

  const handleFinance = (e) => {
    e.stopPropagation();
    if (userId) {
      navigate('/finance');
    } else {
      navigate('/login');
    }
    onToggle();
  };

  const handleLogoutClick = (e) => {
    e.stopPropagation();
    onLogout();
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    onDelete();
  };

  return (
    <div className="relative" data-name="Profile-Dropdown">
      <div className="cursor-pointer group relative" onClick={(e) => { e.stopPropagation(); onToggle(); }}>
        <IcUser />
        <CompleteProfileBubble isProfileIncomplete={isProfileIncomplete} />
      </div>
      <div
        className={`absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-xl shadow-xl z-20 transform transition-all duration-300 ease-in-out ${isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
      >
        {isLoggedIn ? (
          <>
            <div className="px-4 py-4 border-b border-gray-200 bg-gray-50 rounded-t-xl">
              <p className="font-poppins font-semibold text-gray-800 text-sm">{username || 'Memuat...'}</p>
              <p className="text-xs text-gray-500 font-roboto">Pelanggan</p>
            </div>
            <button
              className="w-full text-left px-4 py-3 text-sm font-poppins font-medium text-blue-600 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white transition-all duration-200 flex items-center space-x-3 rounded-lg"
              onClick={handleEditProfile}
            >
              <FaEdit className="text-base" aria-hidden="true" />
              <span>Edit Profil</span>
            </button>
            <button
              className="w-full text-left px-4 py-3 text-sm font-poppins font-medium text-blue-600 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white transition-all duration-200 flex items-center space-x-3 rounded-lg"
              onClick={handleFinance}
            >
              <FaWallet className="text-base" aria-hidden="true" />
              <span>Keuangan</span>
            </button>
            <button
              className="w-full text-left px-4 py-3 text-sm font-poppins font-medium text-red-600 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white transition-all duration-200 flex items-center space-x-3 rounded-lg"
              onClick={handleLogoutClick}
            >
              <FaSignOutAlt className="text-base" aria-hidden="true" />
              <span>Keluar</span>
            </button>
            <button
              className="w-full text-left px-4 py-3 text-sm font-poppins font-medium text-red-700 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white transition-all duration-200 flex items-center space-x-3 rounded-lg"
              onClick={handleDeleteClick}
            >
              <FaTrashAlt className="text-base" aria-hidden="true" />
              <span>Hapus Akun</span>
            </button>
          </>
        ) : (
          <button
            className="w-full text-left px-4 py-3 text-sm font-poppins font-medium text-green-600 hover:bg-gradient-to-r hover:from-yellow-400 hover:to-yellow-500 hover:text-white transition-all duration-200 flex items-center space-x-3 rounded-lg"
            onClick={handleLogin}
          >
            <FaSignInAlt className="text-base" aria-hidden="true" />
            <span>Masuk</span>
          </button>
        )}
      </div>
    </div>
  );
}

ProfileDropdown.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  isLoggedIn: PropTypes.bool.isRequired,
  username: PropTypes.string,
  onLogout: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  isProfileIncomplete: PropTypes.bool.isRequired,
};

export default function Header() {
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [isProfileIncomplete, setIsProfileIncomplete] = useState(false);
  const [isLogoPopupOpen, setIsLogoPopupOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const headerRef = useRef(null);
  const locationDropdownRef = useRef(null);
  const profileDropdownRef = useRef(null);
  const logoPopupRef = useRef(null);

  useEffect(() => {
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
    setIsLoggedIn(loggedIn);
    if (loggedIn) {
      const userId = localStorage.getItem('userId');
      const storedUsername = localStorage.getItem('username');
      const storedAvatar = localStorage.getItem('avatar');
      if (!userId) {
        clearBuyerSession();
        setIsLoggedIn(false);
        setUsername('');
        setIsProfileIncomplete(false);
        navigate('/login');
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
          if (data.user.avatar) {
            localStorage.setItem('avatar', data.user.avatar);
          } else {
            localStorage.removeItem('avatar');
          }
          setIsProfileIncomplete(!data.user.username || !data.user.avatar || !data.user.alamat_lengkap || !data.user.kode_pos);
        })
        .catch((error) => {
          const isAuthenticationError = error?.status === 401 || (
            error?.status === 403 && [
              'Sesi login tidak valid.',
              'Tidak ada sesi login atau tidak boleh akses data user lain.',
            ].includes(error?.error)
          );
          if (isAuthenticationError) {
            clearBuyerSession();
            setIsLoggedIn(false);
            setUsername('');
            setIsProfileIncomplete(false);
            navigate('/login');
          } else {
            console.warn('Gagal mengambil data pengguna:', error);
            setUsername(storedUsername || '');
            setIsProfileIncomplete(!storedUsername || !storedAvatar);
          }
        });
    } else {
      setUsername('');
      localStorage.removeItem('avatar');
      setIsProfileIncomplete(false);
    }

    const handleClickOutside = (event) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target) &&
        (!locationDropdownRef.current || !locationDropdownRef.current.contains(event.target)) &&
        (!profileDropdownRef.current || !profileDropdownRef.current.contains(event.target)) &&
        (!logoPopupRef.current || !logoPopupRef.current.contains(event.target))
      ) {
        setIsLocationDropdownOpen(false);
        setIsProfileDropdownOpen(false);
        setIsMobileMenuOpen(false);
        setIsSearchOpen(false);
        setIsLogoPopupOpen(false);
      }
    };

    if (isLogoPopupOpen) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.body.classList.remove('overflow-hidden');
    };
  }, [navigate, isLogoPopupOpen]);

  const handleLogout = () => {
    setShowLogoutConfirm(true);
    setShowDeleteConfirm(false);
    setIsProfileDropdownOpen(false);
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
    setShowLogoutConfirm(false);
    setIsProfileDropdownOpen(false);
  };

  const handleLogoutConfirm = async () => {
    clearBuyerSession();

    setIsLoggedIn(false);
    setUsername('');
    setIsProfileIncomplete(false);
    setIsProfileDropdownOpen(false);
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    setShowLogoutConfirm(false);

    await Swal.fire({
      icon: 'success',
      title: 'Logout Berhasil',
      text: 'Anda telah keluar dari akun Anda.',
      confirmButtonText: 'OK',
      timer: 2000,
      timerProgressBar: true,
    });

    navigate('/login');
  };

  const handleDeleteConfirm = async () => {
    const userId = localStorage.getItem('userId');
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (!userId || !token) {
      setShowDeleteConfirm(false);
      await Swal.fire({
        icon: 'error',
        title: 'Gagal Menghapus Akun',
        text: 'Sesi login tidak valid. Silakan login kembali.',
        confirmButtonText: 'OK',
      });
      localStorage.removeItem('isLoggedIn');
      localStorage.removeItem('userId');
      clearBuyerSession();
      navigate('/login');
      return;
    }

    try {
      console.log('Menghapus pengguna untuk userId:', userId);
      await deleteUser(userId);
      clearBuyerSession();
      setIsLoggedIn(false);
      setUsername('');
      setIsProfileIncomplete(false);
      setIsProfileDropdownOpen(false);
      setIsMobileMenuOpen(false);
      setIsSearchOpen(false);
      setShowDeleteConfirm(false);
      await Swal.fire({
        icon: 'success',
        title: 'Akun Dihapus',
        text: 'Akun Anda telah berhasil dihapus.',
        confirmButtonText: 'OK',
      });
      navigate('/login');
    } catch (error) {
      console.error('Delete user error:', error);
      setShowDeleteConfirm(false);
      let errorMessage = error.error || 'Gagal menghapus akun. Silakan coba lagi.';
      if (error.status === 403) {
        errorMessage = 'Akses ditolak: API key tidak valid atau tidak disediakan.';
      } else if (error.status === 401) {
        errorMessage = 'Sesi login tidak valid. Silakan login kembali.';
        localStorage.clear();
        clearCookies();
        navigate('/login');
      } else if (error.status === 500) {
        errorMessage = 'Server error: Tidak dapat menghapus akun saat ini. Silakan coba lagi nanti.';
      }
      await Swal.fire({
        icon: 'error',
        title: 'Gagal Menghapus Akun',
        text: errorMessage,
        confirmButtonText: 'OK',
      });
    }
  };

  const handleLogoClick = (e) => {
    e.stopPropagation();
    setIsLogoPopupOpen(true);
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    setIsLocationDropdownOpen(false);
    setIsProfileDropdownOpen(false);
  };

  const handleLogoNavigate = () => {
    setIsLogoPopupOpen(false);
    if (isLoggedIn) {
      navigate('/home');
    } else {
      navigate('/login');
    }
  };

  const handleMobileMenuClose = () => {
    setIsMobileMenuOpen(false);
    setIsSearchOpen(false);
    setIsLocationDropdownOpen(false);
    setIsProfileDropdownOpen(false);
    setIsLogoPopupOpen(false);
  };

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
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 transition-opacity duration-300"
          onClick={handleMobileMenuClose}
        />
      )}
      {isLogoPopupOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-70 flex items-center justify-center">
          <div
            ref={logoPopupRef}
            className="relative bg-white rounded-lg shadow-xl p-6 max-w-sm w-full mx-4 flex flex-col items-center"
            role="dialog"
            aria-modal="true"
            aria-label="Logo Popup"
          >
            <img
              src="/Logo-Aplikasi.svg"
              alt="Logo Aplikasi"
              className="w-64 h-64 object-contain mb-4"
              onError={(e) => (e.target.src = '/placeholder-image.png')}
            />
            <button
              className="bg-yellow-500 text-white font-poppins font-medium py-2 px-6 rounded-full hover:bg-yellow-600 transition-colors duration-300"
              onClick={handleLogoNavigate}
              aria-label={isLoggedIn ? 'KEMBALI' : 'MASUK'}
            >
              {isLoggedIn ? 'KEMBALI' : 'MASUK'}
            </button>
          </div>
        </div>
      )}
      <header
        ref={headerRef}
        className="fixed top-0 left-0 w-full bg-white h-16 px-4 sm:px-6 md:px-8 lg:px-10 py-2 shadow-lg z-60"
      >
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-4">
            <div
              className="w-12 h-12 bg-center bg-cover bg-no-repeat cursor-pointer transition-all duration-300 hover:scale-125 hover:shadow-lg transform"
              data-name="Logo-Aplikasi"
              style={{ backgroundImage: `url('/Logo-Aplikasi.svg')` }}
              onClick={handleLogoClick}
              aria-label="Open logo popup"
            />
            <div ref={locationDropdownRef}>
              <DropdownLokasi
                isOpen={isLocationDropdownOpen}
                onToggle={() => {
                  setIsLocationDropdownOpen(!isLocationDropdownOpen);
                  setIsProfileDropdownOpen(false);
                  setIsMobileMenuOpen(false);
                  setIsSearchOpen(false);
                  setIsLogoPopupOpen(false);
                }}
              />
            </div>
          </div>
          <div className="hidden sm:flex flex-1 mx-6">
            <div className="relative w-full max-w-xl">
              <SearchComponent
                className="w-full border border-gray-200 rounded-full pl-10 pr-4 py-2 focus-within:ring-2 focus-within:ring-[#FBBF24] focus-within:shadow-md transition-all duration-300 bg-gray-50"
              />
              <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-base" aria-hidden="true" />
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <nav className="hidden sm:flex items-center space-x-8">
              <Link
                to="/home"
                className="relative flex items-center space-x-2 font-poppins font-semibold text-gray-800 text-sm hover:text-[#FBBF24] hover:bg-gray-100 px-3 py-2 rounded-lg transition-all duration-300 group"
              >
                <FaHome className="text-base group-hover:text-[#FBBF24]" aria-hidden="true" />
                <span>HOME</span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-[#FBBF24] transition-all duration-300 ${location.pathname === '/home' ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                />
              </Link>
              <Link
                to="/about"
                className="relative flex items-center space-x-2 font-poppins font-semibold text-gray-800 text-sm hover:text-[#FBBF24] hover:bg-gray-100 px-3 py-2 rounded-lg transition-all duration-300 group"
              >
                <FaInfoCircle className="text-base group-hover:text-[#FBBF24]" aria-hidden="true" />
                <span>ABOUT US</span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-[#FBBF24] transition-all duration-300 ${location.pathname === '/about' ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                />
              </Link>
              <Link
                to="/faq"
                className="relative flex items-center space-x-2 font-poppins font-semibold text-gray-800 text-sm hover:text-[#FBBF24] hover:bg-gray-100 px-3 py-2 rounded-lg transition-all duration-300 group"
              >
                <FaQuestionCircle className="text-base group-hover:text-[#FBBF24]" aria-hidden="true" />
                <span>FAQ</span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-[#FBBF24] transition-all duration-300 ${location.pathname === '/faq' ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                />
              </Link>
              <Link
                to="/contact"
                className="relative flex items-center space-x-2 font-poppins font-semibold text-gray-800 text-sm hover:text-[#FBBF24] hover:bg-gray-100 px-3 py-2 rounded-lg transition-all duration-300 group"
              >
                <FaEnvelope className="text-base group-hover:text-[#FBBF24]" aria-hidden="true" />
                <span>CONTACT</span>
                <span
                  className={`absolute bottom-0 left-0 h-0.5 bg-[#FBBF24] transition-all duration-300 ${location.pathname === '/contact' ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                />
              </Link>
            </nav>
            <button
              className="sm:hidden p-3 rounded-full hover:bg-gray-100 transition-all duration-300"
              onClick={(e) => {
                e.stopPropagation();
                setIsSearchOpen(!isSearchOpen);
                setIsLocationDropdownOpen(false);
                setIsProfileDropdownOpen(false);
                setIsMobileMenuOpen(false);
                setIsLogoPopupOpen(false);
              }}
              aria-label={isSearchOpen ? 'Tutup Pencarian' : 'Buka Pencarian'}
            >
              <FaSearch className="text-gray-600 text-lg hover:text-[#FBBF24]" aria-hidden="true" />
            </button>
            <div ref={profileDropdownRef}>
              <ProfileDropdown
                isOpen={isProfileDropdownOpen}
                onToggle={() => {
                  setIsProfileDropdownOpen(!isProfileDropdownOpen);
                  setIsLocationDropdownOpen(false);
                  setIsMobileMenuOpen(false);
                  setIsSearchOpen(false);
                  setIsLogoPopupOpen(false);
                }}
                isLoggedIn={isLoggedIn}
                username={username}
                onLogout={handleLogout}
                onDelete={handleDelete}
                isProfileIncomplete={isProfileIncomplete}
              />
            </div>
            <button
              className="sm:hidden p-3 rounded-full hover:bg-gray-100 transition-all duration-300"
              onClick={(e) => {
                e.stopPropagation();
                setIsMobileMenuOpen(!isMobileMenuOpen);
                setIsLocationDropdownOpen(false);
                setIsProfileDropdownOpen(false);
                setIsSearchOpen(false);
                setIsLogoPopupOpen(false);
              }}
              aria-label={isMobileMenuOpen ? 'Tutup Menu' : 'Buka Menu'}
            >
              {isMobileMenuOpen ? (
                <FaTimes className="text-gray-600 text-lg hover:text-[#FBBF24] transition-transform duration-300 rotate-180" aria-hidden="true" />
              ) : (
                <FaBars className="text-gray-600 text-lg hover:text-[#FBBF24] transition-transform duration-300" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <div
          className={`mt-3 w-full sm:hidden transition-all duration-300 ease-in-out ${isSearchOpen ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
            }`}
        >
          <div className="relative">
            <SearchComponent
              className="w-full border border-gray-200 rounded-full pl-10 pr-4 py-2 focus-within:ring-2 focus-within:ring-[#FBBF24] focus-within:shadow-md transition-all duration-300 bg-gray-50"
            />
            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-base" aria-hidden="true" />
          </div>
        </div>
        <SidebarMobile
          isOpen={isMobileMenuOpen}
          onClose={handleMobileMenuClose}
        />
      </header>
    </>
  );
}
