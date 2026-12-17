'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, Menu, ShieldCheck } from 'lucide-react';
import { Sidebar } from '@/components/layout/sidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('admin_token');
      if (!token) {
        router.push('/admin-login');
        return;
      }
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFFDF7] text-[#24333C]">
        <div className="text-center space-y-3">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#DDE5EA] border-t-[#F47321] mx-auto" />
          <p className="text-xs font-semibold text-[#526470]">Memuat Admin Console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#24333C]">
      {/* Unified White Full-Width Top Header */}
      <header className="h-16 sticky top-0 z-40 bg-white border-b border-[#DDE5EA] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-[#24333C]"
            aria-label="Buka menu navigasi"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#FFEEB3] border border-[#24333C] p-1.5 flex items-center justify-center shrink-0">
              <img
                src="/Logo-Aplikasi.svg"
                alt="Cihuy Store Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-tight text-[#24333C]">
                CIHUY ADMIN
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#F47321]">
                ADMIN CONSOLE UMKM
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/seller-portal/dashboard"
            className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-[6px] border border-[#DCE3E9] bg-white hover:border-[#24333C] text-xs font-semibold text-[#24333C] transition-colors"
          >
            Portal Seller
          </a>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[#E8F9F2] border border-[#B4D7CD] text-xs font-semibold text-[#059669]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Super Administrator</span>
          </div>
          <div className="h-9 w-9 rounded-[8px] border border-[#DCE3E9] bg-white flex items-center justify-center text-[#526470]">
            <Bell className="w-4 h-4" />
          </div>
        </div>
      </header>

      {/* Body Grid: Sidebar + Main Canvas + Sticky Footer */}
      <div className="flex flex-1 min-h-0">
        <Sidebar
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>

          <footer className="bg-[#24333C] text-[#FFEEB3] py-3.5 px-6 text-xs flex flex-col sm:flex-row items-center justify-between gap-2 mt-auto">
            <span className="font-medium">© 2026 Cihuy Store — Admin Console Ekosistem UMKM.</span>
            <span className="text-white/90">Pembayaran QRIS &amp; Midtrans • Audit Aktif</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
