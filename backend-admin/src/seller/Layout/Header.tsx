import { useState, useEffect, useRef } from 'react';
import { Menu, Bell, User, LogOut, Settings, CheckCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { logout, getSellerProfile, getSellerSession, setSellerInfoCookie } from '../api/AuthGet';
import { showErrorMessage, showSuccessMessage, showConfirm, setLanguage } from '../utils/ComponentsUtils';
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

  useEffect(() => {
    setLanguage(currentLanguage, setCurrentLanguage);

    const savedCooldown = localStorage.getItem('logoutCooldown');
    if (savedCooldown) {
      const { globalCooldown: savedCd, cooldownTime: savedTime, cooldownStartTime } = JSON.parse(savedCooldown);
      const elapsed = Math.floor((Date.now() - cooldownStartTime) / 1000);
      const remainingTime = savedTime - elapsed;

      if (remainingTime > 0 && savedCd) {
        setGlobalCooldown(true);
        setCooldownTime(remainingTime);
      } else {
        localStorage.removeItem('logoutCooldown');
      }
    }
  }, []);

  useEffect(() => {
    if (globalCooldown && cooldownTime > 0) {
      localStorage.setItem(
        'logoutCooldown',
        JSON.stringify({
          globalCooldown,
          cooldownTime,
          cooldownStartTime: Date.now(),
        })
      );
    } else {
      localStorage.removeItem('logoutCooldown');
    }
  }, [globalCooldown, cooldownTime]);

  useEffect(() => {
    let interval: any;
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

    const loadProfileForSeller = async (activeSellerId: any) => {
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
      } catch (err: any) {
        console.error('Error fetching seller profile:', err);
        if (err.error?.includes('belum terdaftar sebagai seller')) {
          navigate('/register-seller');
        } else {
          showErrorMessage(translations[currentLanguage].errorTitle, translations[currentLanguage].errorLoadProfile);
        }
      }
    };

    const bootstrapSessionAndProfile = async () => {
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
      } catch (sessionErr: any) {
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
    const handleClickOutside = (event: any) => {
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
        translations[currentLanguage].cooldownMessage.replace('{cooldownTime}', String(cooldownTime))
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
          localStorage.removeItem('seller_token');
          localStorage.removeItem('seller_id');
          localStorage.removeItem('user_id');
          navigate('/login');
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

  const handleAvatarError = (e: any) => {
    e.currentTarget.style.display = 'none';
  };

  return (
    <header className="h-16 sticky top-0 z-40 bg-white border-b border-[#DDE5EA] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-[#24333C]"
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/dashboard" className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-[#FFEEB3] border border-[#24333C] p-1.5 flex items-center justify-center shrink-0">
            <img
              src="/Logo-Aplikasi.svg"
              alt="Cihuy Store Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-sm font-extrabold tracking-tight text-[#24333C] truncate">
              CIHUY SELLER
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F47321] truncate">
              SELLER CENTER UMKM
            </div>
          </div>
        </Link>

        <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] bg-[#E8F9F2] border border-[#B4D7CD] text-xs font-semibold text-[#059669]">
          <CheckCircle className="w-3.5 h-3.5" />
          <span>{sellerStatus || 'Toko Terverifikasi'}</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          to="/messages"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/20 text-xs font-semibold text-[#24333C] hover:border-[#24333C] transition-colors"
        >
          <span>Pesan Pembeli</span>
        </Link>
        <div className="relative" ref={notificationDropdownRef}>
          <button
            type="button"
            onClick={() => setIsNotificationDropdownOpen(!isNotificationDropdownOpen)}
            className="relative h-9 w-9 rounded-[8px] border border-[#DCE3E9] bg-white hover:border-[#24333C] flex items-center justify-center text-[#526470] transition-colors cursor-pointer"
            aria-label={translations[currentLanguage].notifications}
          >
            <Bell className="h-4 w-4" />
            {notifications.length > 0 && notifications.some((notif) => !notif.read) ? (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-[#F47321] rounded-full" />
            ) : null}
          </button>

          {showAlert && latestUnreadNotification ? (
            <div className="absolute right-0 top-12 w-72 rounded-xl border border-[#24333C] bg-[#FFEEB3] text-[#24333C] px-4 py-3 shadow-lg z-50 text-xs font-semibold">
              {latestUnreadNotification.message}
            </div>
          ) : null}

          {isNotificationDropdownOpen ? (
            <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#DDE5EA] bg-white shadow-xl py-2 z-50 max-h-72 overflow-y-auto">
              <div className="px-4 py-2 border-b border-[#DDE5EA]">
                <h3 className="text-xs font-bold text-[#24333C] uppercase tracking-wider">
                  {translations[currentLanguage].latestNotifications}
                </h3>
              </div>
              {notifications.slice(0, 5).length > 0 ? (
                notifications.slice(0, 5).map((notif) => (
                  <div
                    key={notif.id}
                    className={`px-4 py-2.5 text-xs border-b border-[#DDE5EA]/60 last:border-b-0 ${
                      notif.read ? 'text-[#526470]' : 'text-[#24333C] bg-[#FFFDF7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium leading-relaxed">{notif.message}</p>
                      {!notif.read ? (
                        <button
                          type="button"
                          onClick={() => markAsRead(notif.id)}
                          className="text-[#0D7A52] hover:opacity-80 shrink-0 cursor-pointer"
                          title={translations[currentLanguage].markAsRead}
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                    <p className="text-[10px] text-[#8EA8C3] mt-1">{notif.time}</p>
                  </div>
                ))
              ) : (
                <div className="px-4 py-4 text-xs text-center text-[#526470]">
                  {translations[currentLanguage].noNotifications}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {isAuthenticated ? (
          <div className="relative" ref={userDropdownRef}>
            <button
              type="button"
              onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
              className="flex items-center gap-2.5 pl-3 pr-2 py-1.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] transition-colors cursor-pointer"
              aria-label={translations[currentLanguage].userMenu}
            >
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-[#24333C] truncate max-w-[140px]">
                  {sellerName}
                </p>
                <p className="text-[11px] font-medium text-[#526470] truncate max-w-[140px]">
                  {sellerStatus} • {totalFollowers} {translations[currentLanguage].followers}
                </p>
              </div>
              <div className="h-7 w-7 rounded-lg bg-[#FFEEB3] border border-[#24333C]/20 overflow-hidden flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Avatar Toko"
                    className="h-full w-full object-cover"
                    onError={handleAvatarError}
                  />
                ) : (
                  <User className="h-4 w-4 text-[#24333C]" />
                )}
              </div>
            </button>

            {isUserDropdownOpen ? (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#DDE5EA] bg-white shadow-xl py-2 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setIsFollowersDropdownOpen(true);
                    setIsUserDropdownOpen(false);
                  }}
                  className="flex items-center w-full px-4 py-2 text-xs font-semibold text-[#24333C] hover:bg-[#FFFDF7] text-left cursor-pointer"
                >
                  <User className="h-3.5 w-3.5 mr-2.5 text-[#526470]" />
                  {translations[currentLanguage].viewFollowers} ({totalFollowers})
                </button>
                <Link
                  to={`/edit-profile?id=${sellerId || userId}`}
                  className="flex items-center px-4 py-2 text-xs font-semibold text-[#24333C] hover:bg-[#FFFDF7]"
                  onClick={() => setIsUserDropdownOpen(false)}
                >
                  <Settings className="h-3.5 w-3.5 mr-2.5 text-[#526470]" />
                  {translations[currentLanguage].editProfile}
                </Link>
                <div className="my-1 border-t border-[#DDE5EA]" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-2 text-xs font-bold text-[#C82828] hover:bg-[#FEF2F2] text-left cursor-pointer"
                  disabled={globalCooldown}
                >
                  <LogOut className="h-3.5 w-3.5 mr-2.5" />
                  {translations[currentLanguage].logout}
                </button>
              </div>
            ) : null}

            {isFollowersDropdownOpen ? (
              <div
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#DDE5EA] bg-white shadow-xl py-2 z-50 max-h-64 overflow-y-auto"
                ref={followersDropdownRef}
              >
                <div className="px-4 py-2 border-b border-[#DDE5EA]">
                  <h3 className="text-xs font-bold text-[#24333C] uppercase tracking-wider">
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
                        className="flex items-center px-4 py-2 text-xs text-[#24333C] border-b border-[#DDE5EA]/60 last:border-b-0"
                      >
                        <div className="h-6 w-6 rounded-full overflow-hidden bg-[#F8FAFC] border border-[#DDE5EA] mr-2.5 flex items-center justify-center shrink-0">
                          {follower.avatar ? (
                            <img
                              src={follower.avatar}
                              alt={follower.username || translations[currentLanguage].noFollowers}
                              className="h-full w-full object-cover"
                              onError={handleAvatarError}
                            />
                          ) : (
                            <User className="h-3.5 w-3.5 text-[#8EA8C3]" />
                          )}
                        </div>
                        <span className="truncate font-medium">{follower.username || 'Pembeli'}</span>
                      </div>
                    ))
                ) : (
                  <div className="px-4 py-4 text-xs text-center text-[#526470]">
                    {translations[currentLanguage].noFollowers}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
};

export default Header;
