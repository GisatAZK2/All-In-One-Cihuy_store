import { Heart, Home, LogIn, MapPin, UserPlus, UserRound } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const navItems = [
  {
    to: '/home?sort=Semua',
    label: 'Beranda',
    icon: Home,
    isActive: (pathname) => pathname === '/' || pathname === '/home',
  },
  {
    to: '/peta-umkm',
    label: 'Peta UMKM Terdekat',
    icon: MapPin,
    isActive: (pathname) => pathname === '/peta-umkm',
  },
  {
    to: '/wishlist',
    label: 'Wishlist',
    icon: Heart,
    isActive: (pathname) => pathname === '/wishlist',
  },
  {
    to: '/akun',
    label: 'Akun',
    icon: UserRound,
    isActive: (pathname) => pathname === '/akun',
  },
];

export default function SidebarMobile({ isLoggedIn }) {
  const { pathname } = useLocation();
  const visibleNavItems = isLoggedIn
    ? navItems
    : [
        ...navItems.slice(0, 2),
        { to: '/register', label: 'Daftar', icon: UserPlus, isActive: (path) => path === '/register', isAction: true },
        { to: '/login', label: 'Masuk', icon: LogIn, isActive: (path) => path === '/login', isAction: true },
      ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#DDE5EA] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Navigasi bawah"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 px-2 pt-1">
        {visibleNavItems.map((item) => {
          const active = item.isActive(pathname);
          const Icon = item.icon;

          return (
            <Link
              key={item.label}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[3.75rem] flex-col items-center justify-center gap-1 rounded-lg px-0.5 text-center text-[9px] font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321] sm:text-[10px] ${
                item.isAction
                  ? item.label === 'Masuk'
                    ? 'bg-[#24333C] text-white hover:bg-[#344955]'
                    : 'border border-[#DDE5EA] bg-white text-[#24333C] hover:bg-[#FFF7E0]'
                  : active
                    ? 'bg-[#FFEEB3] text-[#24333C]'
                    : 'text-[#526470] hover:bg-[#F8FAFC] hover:text-[#24333C]'
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.isAction ? (item.label === 'Masuk' ? 'text-white' : 'text-[#F47321]') : active ? 'text-[#24333C]' : 'text-[#526470]'
                }`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
