import { useState, useEffect } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import ButtonUp from '../ui/ButtonUp';
import { Outlet } from 'react-router-dom';

const Layout = (_props?: any) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('light');
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#24333C]">
      <Header onMenuClick={toggleSidebar} />

      <div className="flex flex-1 min-h-0">
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onCollapseChange={() => {}}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            <Outlet />
          </main>

          <footer className="bg-[#24333C] text-[#D8E2E8] py-3.5 px-6 text-xs flex flex-col sm:flex-row items-center justify-between gap-2 mt-auto">
            <span>© 2026 Cihuy Store — Seller Center UMKM Terpadu.</span>
            <span className="text-[#B4D7CD]">Pembayaran QRIS &amp; Xendit • Penarikan Terenkripsi</span>
          </footer>
        </div>
      </div>

      <ButtonUp currentTheme="light" />
    </div>
  );
};

export default Layout;
