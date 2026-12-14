import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaFacebook, FaInstagram, FaTwitter } from 'react-icons/fa';
import { initialCategories } from '../Ui/MenuKategori';

const sanitizeName = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const Footer = () => {
  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    setLoadingCategories(true);
    setTimeout(() => {
      setCategories(initialCategories);
      setLoadingCategories(false);
    }, 500);
  }, []);

  const handleCategoryClick = (categoryId, categoryName) => {
    const sanitizedName = sanitizeName(categoryName);
    window.location.href = `/kategori/${sanitizedName}/${categoryId}?categoryName=${encodeURIComponent(categoryName)}#top`;
  };

  const handleDownloadClick = () => {
    const event = new Event('showInstallPrompt');
    window.dispatchEvent(event);
  };

  const handleDaftarSellerClick = () => {
    window.open('https://sellercihuy.sytes.net', '_blank');
  };


  const currentPath = window.location.pathname;

  const linkVariants = {
    hover: {
      scale: 1.05,
      color: '#eab308',
      transition: { duration: 0.3, ease: 'easeOut' },
    },
    rest: {
      scale: 1,
      color: '#d1d5db',
      transition: { duration: 0.3, ease: 'easeOut' },
    },
    active: {
      scale: 1,
      color: '#eab308',
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  const iconVariants = {
    hover: {
      scale: 1.2,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
    rest: {
      scale: 1,
      transition: { duration: 0.3, ease: 'easeOut' },
    },
  };

  return (
    <footer className="bg-gray-900 text-gray-300 w-full py-8 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center sm:items-start">
          <motion.img
            alt="Logo CIHUY Store"
            className="w-20 h-20 mb-3 filter brightness-0 invert"
            src="/Logo-Aplikasi.svg"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          />
          <p className="text-xs text-gray-400 text-center sm:text-left max-w-xs leading-relaxed">
            CIHUY Store - Belanja online mudah, cepat, dan terpercaya. Produk segar untuk kebutuhan harian Anda!
          </p>
        </div>

        {/* Grid Kolom */}
        <div className="flex flex-row flex-wrap gap-6 mb-8 justify-between">
          {/* Kategori */}
          <div className="flex-1 min-w-[120px]">
            <h3 className="text-base font-semibold text-white mb-3">Kategori :</h3>
            {loadingCategories ? (
              <ul className="space-y-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <li key={index} className="animate-pulse">
                    <div className="h-4 bg-gray-700 rounded w-3/4" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="space-y-2">
                {categories.map((category) => {
                  const categoryPath = `/kategori/${sanitizeName(category.name)}/${category.category_id}`;
                  return (
                    <li key={category.category_id} className="relative">
                      <div className="relative inline-block">
                        <motion.button
                          onClick={() => handleCategoryClick(category.category_id, category.name)}
                          className="text-gray-300 text-sm flex items-center gap-2"
                          variants={linkVariants}
                          initial="rest"
                          whileHover="hover"
                          animate={currentPath === categoryPath ? 'active' : 'rest'}
                        >
                          <img
                            src={category.icon}
                            alt={`${category.name} icon`}
                            className="w-4 h-4 object-contain"
                            onError={(e) => {
                              e.target.src = '/assets/icon/Ic-NoKategori.svg';
                              console.log(`Image error for category: ${category.name}`);
                            }}
                          />
                          <span>{category.name}</span>
                        </motion.button>
                        {currentPath === categoryPath && (
                          <motion.div
                            className="absolute bottom-0 left-6 right-0 h-0.5 bg-yellow-500"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Bantuan */}
          <div className="flex-1 min-w-[120px]">
            <h3 className="text-base font-semibold text-white mb-3">Bantuan :</h3>
            <ul className="space-y-2">
              {[
                { name: 'Pusat Bantuan', path: '/faq' },
                { name: 'Pengembalian', path: '/bantuan/pengembalian' },
                { name: 'Status Pesanan', path: '/StatusPesanan' },
              ].map((item) => (
                <li key={item.name} className="relative">
                  <div className="relative inline-block">
                    <motion.button
                      onClick={() => (window.location.href = item.path)}
                      className="text-gray-300 text-sm inline-block"
                      variants={linkVariants}
                      initial="rest"
                      whileHover="hover"
                      animate={currentPath === item.path ? 'active' : 'rest'}
                    >
                      {item.name}
                    </motion.button>
                    {currentPath === item.path && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Tentang Kami */}
          <div className="flex-1 min-w-[120px]">
            <h3 className="text-base font-semibold text-white mb-3">Tentang Kami :</h3>
            <ul className="space-y-2">
              {[
                { name: 'Tentang CIHUYStore', path: '/about' },
                { name: 'Kebijakan Privasi', path: '/kebijakan-privasi' },
                { name: 'Syarat & Ketentuan', path: '/syarat-ketentuan' },
              ].map((item) => (
                <li key={item.name} className="relative">
                  <div className="relative inline-block">
                    <motion.button
                      onClick={() => (window.location.href = item.path)}
                      className="text-gray-300 text-sm inline-block"
                      variants={linkVariants}
                      initial="rest"
                      whileHover="hover"
                      animate={currentPath === item.path ? 'active' : 'rest'}
                    >
                      {item.name}
                    </motion.button>
                    {currentPath === item.path && (
                      <motion.div
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-500"
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.3, ease: 'easeOut' }}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Download */}
          <div className="flex-1 min-w-[120px]">
            <h3 className="text-base font-semibold text-white mb-3">Download :</h3>
            <ul className="space-y-2">
              <li>
                <motion.button
                  onClick={handleDownloadClick}
                  className="text-gray-300 text-sm inline-block"
                  variants={linkVariants}
                  initial="rest"
                  whileHover="hover"
                >
                  Download Aplikasi
                </motion.button>
              </li>
            </ul>
          </div>

          {/* Daftar Seller */}
          <div className="flex-2 min-w-[120px]">
            <h3 className="text-base font-semibold text-white mb-3">Daftar Ke Seller :</h3>
            <ul className="space-y-2">
              <li>
                <motion.button
                  onClick={handleDaftarSellerClick}
                  className="text-gray-300 text-sm inline-block"
                  variants={linkVariants}
                  initial="rest"
                  whileHover="hover"
                >
                  Bergabung Seller CihuyStore
                </motion.button>
              </li>
            </ul>
          </div>
        </div>

        {/* Sosmed */}
        <div className="border-t border-gray-700 pt-4 flex flex-col sm:flex-row justify-between items-center">
          <div className="flex space-x-4 mb-4 sm:mb-0">
            {[
              { href: 'https://instagram.com/cihuystore', icon: FaInstagram },
              { href: 'https://twitter.com/cihuystore', icon: FaTwitter },
              { href: 'https://facebook.com/cihuystore', icon: FaFacebook },
            ].map((social, index) => (
              <motion.a
                key={index}
                href={social.href}
                className="text-gray-300"
                variants={iconVariants}
                initial="rest"
                whileHover="hover"
              >
                <social.icon className="text-lg" aria-hidden="true" />
              </motion.a>
            ))}
          </div>
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} CIHUY Store. Hak Cipta Dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
