'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Tag,
  Calendar,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  FileText,
  BarChart3,
  UserMinus,
  ShieldCheck,
  MessageSquare,
  Ticket,
  History,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const menuGroups = [
  {
    title: 'RINGKASAN',
    items: [
      { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { title: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
      { title: 'Reports', href: '/dashboard/reports', icon: FileText },
    ],
  },
  {
    title: 'KURASI & UMKM',
    items: [
      { title: 'Sellers UMKM', href: '/dashboard/sellers', icon: Users },
      { title: 'KYC UMKM', href: '/dashboard/kyc', icon: ShieldCheck },
      { title: 'Permintaan Hapus', href: '/dashboard/seller-deletion-requests', icon: UserMinus },
    ],
  },
  {
    title: 'KATALOG & PROMO',
    items: [
      { title: 'Kategori', href: '/dashboard/categories', icon: Tag },
      { title: 'Global Events', href: '/dashboard/events', icon: Calendar },
      { title: 'Voucher & Komisi', href: '/dashboard/vouchers', icon: Ticket },
    ],
  },
  {
    title: 'DUKUNGAN & SISTEM',
    items: [
      { title: 'Live Chat CS', href: '/dashboard/chat', icon: MessageSquare },
      { title: 'Audit Logs', href: '/dashboard/audit-logs', icon: History },
      { title: 'Admin Users', href: '/dashboard/admins', icon: Shield },
      { title: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
  },
];

export function Sidebar({
  mobileOpen = false,
  onCloseMobile,
  collapsed: controlledCollapsed,
  onToggleCollapse,
}: {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;

  const handleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const handleLogout = async () => {
    localStorage.removeItem('admin_token');
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    window.location.href = '/admin-login';
  };

  const sidebarContent = (
    <div
      className={cn(
        'flex flex-col h-full bg-white border-r border-[#DDE5EA] transition-all duration-200',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Top Collapse Bar */}
      <div className="px-3 py-3 border-b border-[#DDE5EA] flex items-center justify-between gap-2">
        {!collapsed ? (
          <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-[#526470]">
            Navigasi Admin
          </span>
        ) : null}
        <button
          type="button"
          onClick={handleCollapse}
          className={cn(
            'hidden lg:inline-flex items-center justify-center rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] text-[#24333C] transition-colors cursor-pointer',
            collapsed ? 'w-full py-2' : 'h-8 w-8'
          )}
          aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden inline-flex items-center justify-center h-8 w-8 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-[#24333C]"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5" aria-label="Menu Admin">
        {menuGroups.map((group) => (
          <div key={group.title}>
            {!collapsed ? (
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[#8EA8C3]">
                {group.title}
              </div>
            ) : (
              <div className="my-2 border-t border-[#DDE5EA]" />
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      title={collapsed ? item.title : undefined}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors border',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C] font-bold'
                          : 'bg-transparent border-transparent text-[#526470] font-medium hover:bg-[#F8FAFC] hover:text-[#24333C]'
                      )}
                    >
                      <Icon
                        className={cn(
                          'w-4 h-4 shrink-0',
                          isActive ? 'text-[#24333C]' : 'text-[#526470]'
                        )}
                      />
                      {!collapsed ? <span className="truncate">{item.title}</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-[#DDE5EA] bg-[#F8FAFC] space-y-2">
        <button
          type="button"
          onClick={handleLogout}
          className={cn(
            'w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[#DDE5EA] bg-white hover:border-[#C82828] hover:text-[#C82828] text-xs font-bold text-[#24333C] transition-colors cursor-pointer',
            collapsed && 'px-2'
          )}
          title="Keluar dari Panel Admin"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed ? <span>Keluar</span> : null}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 bg-[#24333C]/45 backdrop-blur-[2px] z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 h-[calc(100vh-4rem)] sticky top-16">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <aside
        className={cn(
          'fixed top-16 left-0 bottom-0 z-50 lg:hidden transition-transform duration-200',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {sidebarContent}
      </aside>
    </>
  );
}
