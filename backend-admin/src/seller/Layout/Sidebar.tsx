import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  ChevronDown, 
  ChevronUp, 
  Bolt,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { setLanguage } from '../utils/ComponentsUtils';
import { translations } from '../translations/ComponentsTranslate';

// Utility function for consistent link styles
const getLinkStyles = (theme, isActive, isCollapsed) => {
  const baseStyles = `flex items-center text-sm font-medium rounded-xl transition-all duration-300 group relative ${
    isCollapsed ? 'justify-center px-3 py-3' : 'px-4 py-3'
  }`;
  const activeStyles = theme === 'dark' 
    ? 'bg-gradient-to-r from-yellow-900/50 to-yellow-800/50 text-yellow-200 shadow-lg' 
    : 'bg-gradient-to-r from-yellow-100 to-yellow-200 text-yellow-800 shadow-md';
  const inactiveStyles = theme === 'dark' 
    ? 'text-gray-300 hover:bg-gray-700/50 hover:text-yellow-200' 
    : 'text-gray-700 hover:bg-gray-100 hover:text-yellow-800';
  return `${baseStyles} ${isActive ? activeStyles : inactiveStyles}`;
};

// NavLink Component
const NavLink = ({ item, isActive, onClose, theme, isCollapsed }) => {
  const Icon = item.icon;
  return (
    <li className="relative">
      <Link
        to={item.path}
        onClick={onClose}
        className={getLinkStyles(theme, isActive(item.path), isCollapsed)}
        aria-label={item.label}
      >
        <Icon className={`h-5 w-5 group-hover:scale-110 transition-transform duration-200 ${
          isCollapsed ? '' : 'mr-3'
        }`} />
        {!isCollapsed && <span>{item.label}</span>}
        {!isCollapsed && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-yellow-500 rounded-r-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        )}
        {isCollapsed && (
          <span className="hidden group-hover:block absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-gray-800 text-white text-xs rounded px-2 py-1 z-50 whitespace-nowrap">
            {item.label}
          </span>
        )}
      </Link>
    </li>
  );
};

// Collapsible Section Component
const CollapsibleSection = ({ title, items, isActive, onClose, theme, isCollapsed }) => {
  const [isOpen, setIsOpen] = useState(true);
  
  if (isCollapsed) {
    return (
      <div className="mb-4">
        <div className="px-3 py-2 text-center">
          <div className="w-1 h-1 bg-gray-400 rounded-full mx-auto mb-1"></div>
          <div className="w-1 h-1 bg-gray-400 rounded-full mx-auto"></div>
        </div>
        <ul className="space-y-1">
          {items.map((item) => (
            <NavLink 
              key={item.path} 
              item={item} 
              isActive={isActive} 
              onClose={onClose} 
              theme={theme} 
              isCollapsed={isCollapsed}
            />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center w-full px-4 py-2 text-sm font-semibold ${
          theme === 'dark' ? 'text-gray-300 hover:text-yellow-200' : 'text-gray-700 hover:text-yellow-800'
        } transition-colors duration-200`}
        aria-expanded={isOpen}
      >
        {isOpen ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
        {title}
      </button>
      {isOpen && (
        <ul className="space-y-1 px-3">
          {items.map((item) => (
            <NavLink 
              key={item.path} 
              item={item} 
              isActive={isActive} 
              onClose={onClose} 
              theme={theme} 
              isCollapsed={isCollapsed}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

const Sidebar = ({ isOpen, onClose, onCollapseChange }) => {
  const location = useLocation();
  const [currentLanguage, setCurrentLanguage] = useState(localStorage.getItem('language') || 'id');
  const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'light');
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Apply theme immediately
  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  // Initialize language
  useEffect(() => {
    setLanguage(currentLanguage, setCurrentLanguage);
  }, [currentLanguage]);

  // Load collapsed state from localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('sidebarCollapsed');
    if (savedState) {
      const collapsed = JSON.parse(savedState);
      setIsCollapsed(collapsed);
      onCollapseChange(collapsed);
    }
  }, [onCollapseChange]);

  // Save collapsed state to localStorage and notify parent
  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', JSON.stringify(isCollapsed));
    onCollapseChange(isCollapsed);
  }, [isCollapsed, onCollapseChange]);

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };

  const isActive = (path) => location.pathname === path;

  const menuGroups = [
    {
      title: translations[currentLanguage].storeManagement,
      items: [
        { path: '/dashboard', icon: Home, label: translations[currentLanguage].dashboard },
        { path: '/orders', icon: ShoppingCart, label: translations[currentLanguage].manageOrders },
        { path: '/products', icon: Package, label: translations[currentLanguage].products },
        { path: '/add-product', icon: Plus, label: translations[currentLanguage].addProduct },
      ],
    },
    {
      title: translations[currentLanguage].promotions,
      items: [
        { path: '/flash-sales', icon: Bolt, label: translations[currentLanguage].flashSale },
        { path: '/discounts', icon: Tag, label: translations[currentLanguage].storeDiscount },
        { path: '/event-global', icon: Globe, label: translations[currentLanguage].eventGlobal },
      ],
    },
    {
      title: translations[currentLanguage].engagement,
      items: [
        { path: '/reviews', icon: Star, label: translations[currentLanguage].reviews },
        { path: '/messages', icon: MessageCircle, label: translations[currentLanguage].messages },
      ],
    },
    {
      title: translations[currentLanguage].account,
      items: [
        { path: '/finance', icon: Wallet, label: translations[currentLanguage].finance },
        { path: '/settings', icon: Settings, label: translations[currentLanguage].settings },
      ],
    },
  ];

  const sidebarWidth = isCollapsed ? 'w-20' : 'w-72';

  return (
    <>
      {/* Mobile overlay - hanya untuk mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-gray-900/60 backdrop-blur-md z-30 lg:hidden transition-opacity duration-300"
          onClick={onClose}
          aria-label={translations[currentLanguage].closeSidebar}
        />
      )}

      {/* Sidebar */}
      <div
        className={`
          fixed top-16 left-0 z-40 shadow-xl transform transition-all duration-300 ease-in-out
          h-[calc(100vh-4rem)] lg:top-16 lg:h-[calc(100vh-4rem)]
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${sidebarWidth}
          ${currentTheme === 'dark' ? 'bg-gradient-to-b from-gray-900 to-gray-800' : 'bg-gradient-to-b from-white to-gray-50'}
        `}
      >
        <div className="flex flex-col h-full">
          {/* Toggle Button - Hanya tampil di desktop */}
          <div className={`p-4 border-b hidden lg:block ${
            currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          }`}>
            <button
              onClick={toggleCollapse}
              className={`
                flex items-center justify-center w-full p-2 rounded-md transition-colors duration-200
                ${
                  currentTheme === 'dark' 
                    ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' 
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                }
              `}
              aria-label={isCollapsed ? translations[currentLanguage].expandSidebar : translations[currentLanguage].collapseSidebar}
            >
              <div className="flex items-center justify-center">
                {isCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <>
                    <ChevronLeft className="h-4 w-4 mr-2" />
                    <span className="text-sm font-medium">{translations[currentLanguage].collapse}</span>
                  </>
                )}
              </div>
            </button>
          </div>

          {/* Menu */}
          <nav 
            className="flex-1 overflow-y-auto" 
            role="navigation" 
            aria-label={translations[currentLanguage].mainNavigation}
          >
            
            {menuGroups.map((group, index) => (
              <CollapsibleSection
                key={index}
                title={group.title}
                items={group.items}
                isActive={isActive}
                onClose={onClose}
                theme={currentTheme}
                isCollapsed={isCollapsed}
              />
            ))}
          </nav>

          {/* Footer */}
          <div className={`p-4 border-t ${
            currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
          } mt-auto`}>
            <div className={`flex flex-col items-center gap-2 ${
              isCollapsed ? 'text-center' : ''
            }`}>
              {!isCollapsed && (
                <p className={`text-sm ${
                  currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  © {new Date().getFullYear()} CihuyStore {translations[currentLanguage].allRightsReserved}.
                </p>
              )}
              {isCollapsed && (
                <div className="flex flex-col items-center">
                  <div className="w-2 h-2 bg-gray-400 rounded-full mb-1"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;