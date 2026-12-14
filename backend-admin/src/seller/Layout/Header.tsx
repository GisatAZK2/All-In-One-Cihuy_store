import React, { useState, useEffect, useRef } from 'react';
import { Menu, Bell, User, LogOut, Settings, CheckCircle, Globe, Sun, Moon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { logout, getSellerProfile, getSellerSession, setSellerInfoCookie } from '../api/AuthGet';
import { showErrorMessage, showSuccessMessage, showConfirm, setTheme, setLanguage } from '../utils/ComponentsUtils';
import { useNotifications } from '../ui/notification';
import { translations } from '../translations/ComponentsTranslate';

const Header = ({ onMenuClick }: any) => {
  const navigate = useNavigate();
  const isAuthenticated = !!(localStorage.getItem('seller_token') || localStorage.getItem('token'));
  const [sellerId, setSellerId] = useState(() => localStorage.getItem('seller_id'));
  const userId = localStorage.getItem('user_id') || localStorage.getItem('userId');
  const [sellerName, setSellerName] = useState(translations.id.storeNamePlaceholder);
  const [sellerStatus, setSellerStatus] = useState(translations.id.premiumSeller);
  const [avatarUrl, setAvatarUrl] = useState<any>(null);
  const [totalFollowers, setTotalFollowers] = useState(0);
  const [followers, setFollowers] = useState<any[]>([]);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [isNotificationDropdownOpen, setIsNotificationDropdownOpen] = useState(false);
  const [isFollowersDropdownOpen, setIsFollowersDropdownOpen] = useState(false);
  const [showAlert, setShowAlert] = useState(false);
  const [displayedNotificationIds, setDisplayedNotificationIds] = useState<any[]>([]);
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [globalCooldown, setGlobalCooldown] = useState(false);
  const [cooldownTime, setCooldownTime] = useState(0);
  const userDropdownRef = useRef<any>(null);
  const notificationDropdownRef = useRef<any>(null);
  const followersDropdownRef = useRef<any>(null);
  const { notifications, markAsRead } = useNotifications();
  const latestUnreadNotification = notifications.filter(
    (notif) => !notif.read && !displayedNotificationIds.includes(notif.id)
  )[0];

  // Inisialisasi tema, bahasa, dan cooldown
  useEffect(() => {
    setTheme(currentTheme, setCurrentTheme);
    setLanguage(currentLanguage, setCurrentLanguage);

    const savedCooldown = localStorage.getItem('logoutCooldown');
    if (savedCooldown) {
      const { globalCooldown, cooldownTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = cooldownTime - elapsed;

      if (remainingTime > 0 && globalCooldown) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('logoutCooldown');
      }
    }
  }, []);

  // Mengatur timer untuk cooldown
  useEffect(() => {
    if (globalCooldown && cooldownTime > 0) {
      const cooldownData = {
        globalCooldown,
        cooldownTime,
        cooldownStartTime: Date.now(),
      };
      localStorage.setItem('logoutCooldown', JSON.stringify(cooldownData));
    } else {
      localStorage.removeItem('logoutCooldown');
    }
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    let interval;
    if (globalCooldown && cooldownTime > 0) {
      interval = setInterval(() => {
        setCooldownTime((prev) => {
          if (prev <= 1) {
            setGlobalCooldown(false);
            setCooldownTime(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const loadProfileForSeller = async (activeSellerId) => {
      try {
        const response = await getSellerProfile(activeSellerId);
        setSellerName(response.seller.store_name || translations[currentLanguage].storeNamePlaceholder);
        setSellerStatus(response.seller.role || translations[currentLanguage].premiumSeller);
        setAvatarUrl(response.seller.profile_seller || response.seller.store_image_url || null);
        setTotalFollowers(response.seller.total_followers || 0);
        const validFollowers = Array.isArray(response.seller.followers)
          ? response.seller.followers.filter((follower) => follower && follower.id)
          : [];
        setFollowers(validFollowers);
      } catch (err) {
        console.error('Error fetching seller profile:', err);
        if (err.error?.includes('belum terdaftar sebagai seller')) {
          navigate('/register-seller');
        } else {
          showErrorMessage(translations[currentLanguage].errorTitle, translations[currentLanguage].errorLoadProfile);
        }
      }
    };

    const bootstrapSessionAndProfile = async () => {
      // Ensure seller_info cookie + seller_id exist when arriving from Storefront login
      try {
        const session = await getSellerSession();
        if (session?.seller_id) {
          localStorage.setItem('seller_id', session.seller_id);
          if (session.user_id) localStorage.setItem('user_id', session.user_id);
          if (session.email) localStorage.setItem('email', session.email);
          setSellerInfoCookie(session);
          setSellerId(session.seller_id);
          await loadProfileForSeller(session.seller_id);
          return;
        }
      } catch (sessionErr) {
        if (sessionErr?.status === 403) {
          navigate('/register-seller');
          return;
        }
      }

      if (sellerId) {
        await loadProfileForSeller(sellerId);
      } else if (userId) {
        navigate('/register-seller');
      }
    };

    bootstrapSessionAndProfile();
  }, [isAuthenticated, sellerId, userId, navigate, currentLanguage]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target)) {
        setIsUserDropdownOpen(false);
      }
      if (notificationDropdownRef.current && !notificationDropdownRef.current.contains(event.target)) {
        setIsNotificationDropdownOpen(false);
      }
      if (followersDropdownRef.current && !followersDropdownRef.current.contains(event.target)) {
        setIsFollowersDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (latestUnreadNotification) {
      setShowAlert(true);
      setDisplayedNotificationIds((prev) => [...prev, latestUnreadNotification.id]);
      const timer = setTimeout(() => {
        setShowAlert(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [latestUnreadNotification]);

  const handleLogout = async () => {
    if (globalCooldown) {
      showErrorMessage(
        translations[currentLanguage].errorTitle,
        translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', cooldownTime)
      );
      return;
    }

    const result = await showConfirm(
      translations[currentLanguage].confirmLogout,
      translations[currentLanguage].confirmLogoutText,
      translations[currentLanguage].confirmLogoutButton,
      translations[currentLanguage].cancel
    );
    if (result.isConfirmed) {
      setGlobalCooldown(true);
      setCooldownTime(11);
      try {
        await logout();
        showSuccessMessage(translations[currentLanguage].successTitle, translations[currentLanguage].successLogout, () => {
          localStorage.removeItem('token');
          localStorage.removeItem('seller_id');
          localStorage.removeItem('user_id');
          window.location.href = '/login';
        });
      } catch (err) {
        setGlobalCooldown(false);
        setCooldownTime(0);
        console.error('Logout error:', err);
        showErrorMessage(translations[currentLanguage].errorTitle, translations[currentLanguage].errorLogout);
      }
    }
    setIsUserDropdownOpen(false);
  };

  const handleAvatarError = (e) => {
    e.currentTarget.src = '/images/fallback-placeholder.png';
  };

  const toggleLanguage = () => {
    const newLanguage = currentLanguage === 'id' ? 'en' : 'id';
    setLanguage(newLanguage, setCurrentLanguage);
  };

  const toggleTheme = () => {
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    setTheme(newTheme, setCurrentTheme);
  };

  return (
    <header className={`fixed top-0 left-0 right-0 shadow-sm border-b z-40 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <button
              onClick={onMenuClick}
              className={`p-2 rounded-md ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-300 hover:bg-gray-700' : 'text-gray-400 hover:text-gray-500 hover:bg-gray-100'} lg:hidden`}
              aria-label="Toggle menu"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div className="flex lg:hidden items-center justify-center flex-1">
              <img
                src="/Logo-Aplikasi.svg"
                alt="Cihuy Store Logo"
                className="h-8 w-8"
              />
            </div>
            <div className="hidden lg:flex items-center space-x-3">
              <img
                src="/Logo-Aplikasi.svg"
                alt="Cihuy Store Logo"
                className="h-8 w-8"
              />
              <div>
                <h2 className={`text-xl font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  <span className="text-yellow-500">Cihuy</span>
                  <span>{translations[currentLanguage].cihuySellerr}</span>
                </h2>
                <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'} mt-1`}>
                  {translations[currentLanguage].manageStore}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="relative" ref={notificationDropdownRef}>
              <button
                onClick={() => setIsNotificationDropdownOpen(!isNotificationDropdownOpen)}
                className={`p-2 rounded-full relative ${currentTheme === 'dark' ? 'text-gray-400 hover:text-gray-300 hover:bg-gray-700' : 'text-gray-400 hover:text-gray-500 hover:bg-gray-100'}`}
                aria-label={translations[currentLanguage].notifications}
              >
                <Bell className="h-6 w-6" />
                {notifications.length > 0 && notifications.some(notif => !notif.read) && (
                  <span className="absolute top-0 right-0 h-2 w-2 bg-yellow-500 rounded-full"></span>
                )}
              </button>
              {showAlert && latestUnreadNotification && (
                <div className={`absolute right-[-150px] top-16 w-80 rounded-lg shadow-lg py-3 px-4 z-50 border animate-slide-down ${currentTheme === 'dark' ? 'bg-yellow-900/50 text-yellow-200 border-yellow-700' : 'bg-yellow-500/50 text-white border-yellow-600'}`}>
                  <p className="text-sm">{latestUnreadNotification.message}</p>
                </div>
              )}
              {isNotificationDropdownOpen && (
                <div className={`absolute right-0 mt-2 w-64 rounded-lg shadow-lg py-1 z-10 border max-h-64 overflow-y-auto ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                  <div className={`px-3 py-1 border-b ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                    <h3 className={`text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                      {translations[currentLanguage].latestNotifications}
                    </h3>
                  </div>
                  {notifications.slice(0, 3).length > 0 ? (
                    notifications.slice(0, 3).map((notif) => (
                      <div
                        key={notif.id}
                        className={`px-3 py-2 text-xs border-b last:border-b-0 ${currentTheme === 'dark' ? 'border-gray-700 hover:bg-yellow-900/50' : 'border-gray-100 hover:bg-yellow-50'} ${notif.read ? (currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500') : (currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900')}`}
                      >
                        <div className="flex items-start justify-between">
                          <p>{notif.message}</p>
                          {!notif.read && (
                            <button
                              onClick={() => markAsRead(notif.id)}
                              className="ml-2 text-yellow-500 hover:text-yellow-600"
                              title={translations[currentLanguage].markAsRead}
                            >
                              <CheckCircle className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                        <p className={`text-[10px] ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'} mt-0.5`}>{notif.time}</p>
                      </div>
                    ))
                  ) : (
                    <div className={`px-3 py-2 text-xs text-center ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {translations[currentLanguage].noNotifications}
                    </div>
                  )}
                </div>
              )}
            </div>
            {isAuthenticated && (
              <div className="relative" ref={userDropdownRef}>
                <button
                  onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                  className="flex items-center space-x-2 focus:outline-none"
                  aria-label={translations[currentLanguage].userMenu}
                >
                  <div className="hidden sm:block text-right">
                    <p className={`text-sm font-medium truncate max-w-[120px] ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                      {sellerName}
                    </p>
                    <p className={`text-xs truncate max-w-[120px] ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {sellerStatus} • {totalFollowers} {translations[currentLanguage].followers}
                    </p>
                  </div>
                  <div className={`h-8 w-8 rounded-full overflow-hidden flex items-center justify-center ${currentTheme === 'dark' ? 'bg-yellow-600' : 'bg-yellow-500'}`}>
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt="Avatar Toko"
                        className="h-full w-full object-cover"
                        onError={handleAvatarError}
                      />
                    ) : (
                      <User className="h-5 w-5 text-white" />
                    )}
                  </div>
                </button>
                {isUserDropdownOpen && (
                  <div className={`absolute right-0 mt-2 w-48 rounded-lg shadow-lg py-2 z-10 border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <button
                      onClick={() => {
                        setIsFollowersDropdownOpen(true);
                        setIsUserDropdownOpen(false);
                      }}
                      className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-yellow-900/50' : 'text-gray-700 hover:bg-yellow-50'} text-left`}
                    >
                      <User className="h-4 w-4 mr-2" />
                      {translations[currentLanguage].viewFollowers} ({totalFollowers})
                    </button>
                    <Link
                      to={`/edit-profile?id=${sellerId || userId}`}
                      className={`flex items-center px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-yellow-900/50' : 'text-gray-700 hover:bg-yellow-50'}`}
                      onClick={() => setIsUserDropdownOpen(false)}
                    >
                      <Settings className="h-4 w-4 mr-2" />
                      {translations[currentLanguage].editProfile}
                    </Link>
                    <button
                      onClick={handleLogout}
                      className={`flex items-center w-full px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-yellow-900/50 hover:text-red-400' : 'text-gray-700 hover:bg-yellow-50 hover:text-red-500'} text-left`}
                      disabled={globalCooldown}
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      {translations[currentLanguage].logout}
                    </button>
                  </div>
                )}
              </div>
            )}
            {isFollowersDropdownOpen && (
              <div className={`absolute right-0 mt-2 w-64 rounded-lg shadow-lg py-2 z-10 border max-h-64 overflow-y-auto ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`} ref={followersDropdownRef}>
                <div className={`px-3 py-1 border-b ${currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                  <h3 className={`text-xs font-medium ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                    {translations[currentLanguage].followers} ({totalFollowers})
                  </h3>
                </div>
                {followers.length > 0 ? (
                  followers
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .slice(0, 5)
                    .map((follower) => (
                      <div
                        key={follower.id}
                        className={`flex items-center px-4 py-2 text-sm ${currentTheme === 'dark' ? 'text-gray-300 hover:bg-yellow-900/50 border-gray-700' : 'text-gray-700 hover:bg-yellow-50 border-gray-100'} border-b last:border-b-0`}
                      >
                        <div className={`h-6 w-6 rounded-full overflow-hidden ${currentTheme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'} mr-2`}>
                          {follower.avatar ? (
                            <img
                              src={follower.avatar}
                              alt={follower.username || translations[currentLanguage].noFollowers}
                              className="h-full w-full object-cover"
                              onError={handleAvatarError}
                            />
                          ) : (
                            <User className={`h-4 w-4 m-auto ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                          )}
                        </div>
                        <span className="truncate">{follower.username || 'Unknown'}</span>
                      </div>
                    ))
                ) : (
                  <div className={`px-3 py-2 text-xs text-center ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {translations[currentLanguage].noFollowers}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;