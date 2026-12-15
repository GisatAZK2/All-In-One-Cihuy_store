import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Globe,
  ShoppingCart,
  Package,
  Plus,
  Tag,
  Star,
  MessageCircle,
  Wallet,
  Settings,
  Bolt,
  ChevronLeft,
  ChevronRight,
  Ticket,
  ShieldCheck,
  LogOut,
  X,
} from 'lucide-react';
import { setLanguage } from '../utils/ComponentsUtils';
import { translations } from '../translations/ComponentsTranslate';
import { logout } from '../api/AuthGet';

const Sidebar = ({ isOpen, onClose, onCollapseChange }: any) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setLanguage(currentLanguage, setCurrentLanguage);
  }, [currentLanguage]);

  useEffect(() => {
    const savedState = localStorage.getItem('sidebarCollapsed');
    if (savedState) {
      const collapsed = JSON.parse(savedState);
      setIsCollapsed(collapsed);
      onCollapseChange?.(collapsed);
    }
  }, [onCollapseChange]);

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', JSON.stringify(isCollapsed));
    onCollapseChange?.(isCollapsed);
  }, [isCollapsed, onCollapseChange]);

  const isActive = (path: string) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  const menuGroups = [
    {
      title: 'MANAJEMEN TOKO',
      items: [
        { path: '/dashboard', icon: Home, label: translations[currentLanguage].dashboard },
        { path: '/orders', icon: ShoppingCart, label: translations[currentLanguage].manageOrders },
        { path: '/products', icon: Package, label: translations[currentLanguage].products },
        { path: '/add-product', icon: Plus, label: translations[currentLanguage].addProduct },
      ],
    },
    {
      title: 'PROMOSI & EVENT',
      items: [
        { path: '/flash-sales', icon: Bolt, label: translations[currentLanguage].flashSale },
        { path: '/discounts', icon: Tag, label: translations[currentLanguage].storeDiscount },
        { path: '/vouchers', icon: Ticket, label: 'Voucher Toko' },
        { path: '/event-global', icon: Globe, label: translations[currentLanguage].eventGlobal },
      ],
    },
    {
      title: 'LAYANAN & ULASAN',
      items: [
        { path: '/reviews', icon: Star, label: translations[currentLanguage].reviews },
        { path: '/messages', icon: MessageCircle, label: translations[currentLanguage].messages },
      ],
    },
    {
      title: 'KEUANGAN & AKUN',
      items: [
        { path: '/finance', icon: Wallet, label: translations[currentLanguage].finance },
        { path: '/kyc', icon: ShieldCheck, label: 'Verifikasi KYC UMKM' },
        { path: '/settings', icon: Settings, label: translations[currentLanguage].settings },
      ],
    },
  ];

  const handleQuickLogout = async () => {
    try {
      await logout();
    } catch {
      // fallback clear
    }
    localStorage.removeItem('token');
    localStorage.removeItem('seller_token');
    localStorage.removeItem('seller_id');
    localStorage.removeItem('user_id');
    navigate('/login');
  };

  const sidebarWidth = isCollapsed ? 'w-20' : 'w-64';

  const sidebarContent = (
    <div className={`flex flex-col h-full bg-white border-r border-[#DDE5EA] transition-all duration-200 ${sidebarWidth}`}>
      {/* Top Collapse Bar */}
      <div className="px-3 py-3 border-b border-[#DDE5EA] flex items-center justify-between gap-2">
        {!isCollapsed ? (
          <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#526470]">
            Navigasi Toko
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={`hidden lg:inline-flex items-center justify-center rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] text-[#24333C] transition-colors cursor-pointer ${
            isCollapsed ? 'w-full py-2' : 'h-8 w-8'
          }`}
          aria-label={isCollapsed ? translations[currentLanguage].expandSidebar : translations[currentLanguage].collapseSidebar}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden inline-flex items-center justify-center h-8 w-8 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-[#24333C]"
          aria-label={translations[currentLanguage].closeSidebar}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" role="navigation" aria-label={translations[currentLanguage].mainNavigation}>
        {menuGroups.map((group) => (
          <div key={group.title}>
            {!isCollapsed ? (
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8EA8C3]">
                {group.title}
              </div>
            ) : (
              <div className="my-2 border-t border-[#DDE5EA]" />
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.path);
                return (
                  <li key={item.path}>
                    <Link
                      to={item.path}
                      onClick={onClose}
                      title={isCollapsed ? item.label : undefined}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors border ${
                        isCollapsed ? 'justify-center px-2' : ''
                      } ${
                        active
                          ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C] font-bold'
                          : 'bg-transparent border-transparent text-[#526470] font-medium hover:bg-[#F8FAFC] hover:text-[#24333C]'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#24333C]' : 'text-[#526470]'}`} />
                      {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Action */}
      <div className="p-3 border-t border-[#DDE5EA] bg-[#F8FAFC]">
        <button
          type="button"
          onClick={handleQuickLogout}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#DDE5EA] bg-white hover:border-[#C82828] hover:text-[#C82828] text-xs font-bold text-[#24333C] transition-colors cursor-pointer ${
            isCollapsed ? 'px-2' : ''
          }`}
          title="Keluar dari Seller Center"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed ? <span>Keluar</span> : null}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {isOpen ? (
        <div
          className="fixed inset-0 bg-[#24333C]/45 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={onClose}
          aria-label={translations[currentLanguage].closeSidebar}
        />
      ) : null}

      <aside className="hidden lg:block shrink-0 h-[calc(100vh-4rem)] sticky top-16">
        {sidebarContent}
      </aside>

      <aside
        className={`fixed top-16 left-0 bottom-0 z-50 lg:hidden transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
};

export default Sidebar;
