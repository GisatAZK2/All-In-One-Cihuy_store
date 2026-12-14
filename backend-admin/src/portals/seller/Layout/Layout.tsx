import React, { useState, useEffect } from 'react';
import Header from './Header';
import Sidebar from './Sidebar';
import ButtonUp from '../ui/ButtonUp';
import { Outlet } from 'react-router-dom';
import { setTheme } from '../utils/ComponentsUtils';

const Layout = (_props?: any) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setTheme(currentTheme, setCurrentTheme);
  }, [currentTheme]);

  // Load collapsed state from localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('sidebarCollapsed');
    if (savedState) {
      setIsCollapsed(JSON.parse(savedState));
    }
  }, []);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const mainContentMargin = isCollapsed ? 'lg:ml-20' : 'lg:ml-72';

  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Fixed Header */}
      <Header className="mt-100" onMenuClick={toggleSidebar} />
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)}
        onCollapseChange={setIsCollapsed}
      />
      <main className={`pt-16 min-h-screen transition-all duration-300 ${mainContentMargin}`}>
        <div className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
      {/* Scroll to Top Button */}
      <ButtonUp currentTheme={currentTheme} />
    </div>
  );
};

export default Layout;