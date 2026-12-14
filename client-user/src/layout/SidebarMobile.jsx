import { Link, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  FaCheckCircle,
  FaEnvelope,
  FaFacebook,
  FaHome,
  FaInfoCircle,
  FaInstagram,
  FaQuestionCircle,
  FaTimes,
  FaTwitter,
} from 'react-icons/fa';

function SidebarMobile({ isOpen, onClose }) {
  const location = useLocation();

  const navItems = [
    { path: '/home', label: 'HOME', icon: FaHome },
    { path: '/about', label: 'ABOUT US', icon: FaInfoCircle },
    { path: '/faq', label: 'FAQ', icon: FaQuestionCircle },
    { path: '/contact', label: 'CONTACT', icon: FaEnvelope }
  ];

  // Social media links from environment variables
  const socialLinks = [
    { platform: 'facebook', icon: FaFacebook, url: ((import.meta.env.VITE_FACEBOOK_URL || import.meta.env.NEXT_PUBLIC_FACEBOOK_URL) || ''), label: 'Follow us on Facebook' },
    { platform: 'instagram', icon: FaInstagram, url: ((import.meta.env.VITE_INSTAGRAM_URL || import.meta.env.NEXT_PUBLIC_INSTAGRAM_URL) || ''), label: 'Follow us on Instagram' },
    { platform: 'twitter', icon: FaTwitter, url: ((import.meta.env.VITE_TWITTER_URL || import.meta.env.NEXT_PUBLIC_TWITTER_URL) || ''), label: 'Follow us on Twitter' }
  ];

  return (
    <>
      {/* Overlay with backdrop blur */}
      <div
        className={`fixed inset-0 backdrop-blur-sm bg-opacity-30 z-20 transition-opacity duration-300 sm:hidden ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div
        className={`fixed top-0 right-0 w-64 h-full bg-white shadow-2xl z-30 transform transition-all duration-300 ease-out sm:hidden ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header with logo */}
        <div className="flex justify-between items-center p-5 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div 
              className="w-8 h-8 bg-contain bg-no-repeat bg-center"
              data-name="Logo-Aplikasi"
              style={{ backgroundImage: `url('/Logo-Aplikasi.svg')` }}
              aria-label="App Logo"
            />
            <h1 className="font-['Poppins'] font-bold text-gray-900 text-xl">
              <span className="text-amber-500">Cihuy</span> Store
            </h1>
          </div>
          <button
            className="p-2 rounded-full hover:bg-gray-100 active:scale-95 transition-all duration-150"
            onClick={onClose}
            aria-label="Close Menu"
          >
            <FaTimes className="text-gray-500 hover:text-gray-700 text-lg" aria-hidden="true" />
          </button>
        </div>
        
        {/* Navigation */}
        <nav className="flex flex-col p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`relative flex items-center px-4 py-3 rounded-lg transition-all duration-200 ${
                location.pathname === item.path
                  ? 'bg-amber-50 text-amber-600 font-medium'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-amber-500'
              }`}
              onClick={onClose}
            >
              <item.icon className="mr-3 text-lg" aria-hidden="true" />
              <span className="flex-grow font-['Roboto']">{item.label}</span>
              {location.pathname === item.path && (
                <FaCheckCircle className="text-amber-500" aria-hidden="true" />
              )}
            </Link>
          ))}
        </nav>
        
        {/* Footer with social links */}
        <div className="absolute bottom-0 left-0 right-0 p-5 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-500 text-center mb-3 font-['Roboto']">
            © {new Date().getFullYear()} Cihuy Store. All rights reserved.
          </p>
          <div className="flex justify-center space-x-4">
            {socialLinks.map((social) => (
              <a 
                key={social.platform}
                href={social.url || '#'} // Fallback to '#' if URL is not defined
                className="text-gray-400 hover:text-amber-500 transition-colors text-lg"
                aria-label={social.label}
                target="_blank" // Open in new tab
                rel="noopener noreferrer" // Security best practice
              >
                <social.icon aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

SidebarMobile.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default SidebarMobile;
