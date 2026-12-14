import React from 'react';
import { motion } from 'framer-motion';

// Data kategori
export const initialCategories = [
  {
    name: 'Buah-Buahan',
    icon: '/assets/ic-kategori/Ic-BuahBuahan.svg',
    category_id: '3c722a24-39f5-4e40-a72b-e110e96e3d80',
    color: 'bg-green-100',
  },
  {
    name: 'Sayuran',
    icon: '/assets/ic-kategori/Ic-Sayuran.svg',
    category_id: 'ede016ea-7f96-4ad4-9c7a-0432f66280e9',
    color: 'bg-emerald-100',
  },
  {
    name: 'Sembako',
    icon: '/assets/ic-kategori/Ic-Sembako.svg',
    category_id: 'e3a340d4-1adf-4633-ad5f-9da1325ed007',
    color: 'bg-amber-100',
  },
  {
    name: 'Makanan Ringan',
    icon: '/assets/ic-kategori/Ic-Snack.svg',
    category_id: '1453c189-4bcb-47ef-921c-5f4cf50bda6f',
    color: 'bg-rose-100',
  },
  {
    name: 'Makanan Berat',
    icon: '/assets/ic-kategori/Ic-MakananBerat.svg',
    category_id: '87aefa55-a9ba-4584-9be4-53742005e34d',
    color: 'bg-blue-100',
  },
];

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 100,
      damping: 10,
    },
  },
  hover: {
    y: -8,
    scale: 1.05,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 10,
    },
  },
};

const iconVariants = {
  initial: { scale: 1 },
  hover: {
    scale: 1.15,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 10,
    },
  },
};

const MenuKategoriUI = ({
  categories = initialCategories,
  loading,
  onCategoryClick,
  onImageError,
}) => {
  // Pisahkan makanan berat dari kategori lainnya untuk mobile
  const mainCategories = categories.filter(cat => cat.name !== 'Makanan Berat');
  const makananBerat = categories.find(cat => cat.name === 'Makanan Berat');

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="animate-pulse text-center">
          <div className="h-8 w-48 bg-gray-200 rounded-lg mb-6 mx-auto"></div>
          <div className="grid grid-cols-2 gap-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={`skeleton-${index}`} className="flex flex-col items-center">
                <div className="w-20 h-20 bg-gray-200 rounded-2xl mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8 text-center"
      >
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 font-sans mb-2">
          JELAJAHI{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-500 to-amber-500">
            KATEGORI
          </span>
        </h2>
        <p className="text-gray-500 font-sans text-sm sm:text-base max-w-xl mx-auto">
          Temukan produk terbaik di berbagai kategori.
        </p>
      </motion.div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="flex justify-center"
      >
        {/* Desktop Layout */}
        <div className="hidden sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6 w-full max-w-md sm:max-w-none">
          {categories.map((category) => (
            <motion.div
              key={category.category_id}
              variants={itemVariants}
              whileHover="hover"
              className="flex justify-center"
            >
              <motion.button
                onClick={() => onCategoryClick(category.category_id, category.name)}
                className="group relative bg-white p-4 sm:p-4 rounded-2xl text-center flex flex-col items-center justify-center hover:shadow-md transition-all duration-300 w-full h-full min-h-[140px] border border-gray-200 overflow-hidden"
                role="button"
                aria-label={`Pilih kategori ${category.name}`}
              >
                <div
                  className={`absolute inset-0 ${category.color} opacity-0 group-hover:opacity-20 transition-opacity duration-300`}
                ></div>

                <motion.div
                  className={`absolute w-24 h-24 rounded-full ${category.color} opacity-0 group-hover:opacity-30`}
                  initial={{ scale: 0.5 }}
                  whileHover={{ scale: 1.5, opacity: 0.3 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                />

                <div className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 mb-3 flex items-center justify-center">
                  <motion.img
                    src={category.icon}
                    alt={`${category.name} icon`}
                    className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
                    variants={iconVariants}
                    initial="initial"
                    whileHover="hover"
                    onError={() => onImageError(category.name)}
                  />
                </div>

                <p className="relative z-10 text-sm font-medium text-gray-800 font-sans group-hover:text-gray-900 transition-colors duration-300 mb-1 line-clamp-2">
                  {category.name}
                </p>

                <motion.div
                  className="relative z-10 h-0.5 w-6 bg-transparent group-hover:bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full mt-1"
                  initial={{ opacity: 0, width: 0 }}
                  whileHover={{ opacity: 1, width: 24 }}
                  transition={{ duration: 0.3 }}
                />
              </motion.button>
            </motion.div>
          ))}
        </div>

        {/* Mobile Layout */}
        <div className="sm:hidden w-full">
          {/* 4 Kategori utama (2x2 grid) */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {mainCategories.map((category) => (
              <motion.div
                key={category.category_id}
                variants={itemVariants}
                whileHover="hover"
                className="flex justify-center"
              >
                <motion.button
                  onClick={() => onCategoryClick(category.category_id, category.name)}
                  className="group relative bg-white p-3 rounded-xl text-center flex flex-col items-center justify-center hover:shadow-md transition-all duration-300 w-full h-full min-h-[120px] border border-gray-200 overflow-hidden"
                  role="button"
                  aria-label={`Pilih kategori ${category.name}`}
                >
                  <div
                    className={`absolute inset-0 ${category.color} opacity-0 group-hover:opacity-20 transition-opacity duration-300`}
                  ></div>

                  <motion.div
                    className={`absolute w-20 h-20 rounded-full ${category.color} opacity-0 group-hover:opacity-30`}
                    initial={{ scale: 0.5 }}
                    whileHover={{ scale: 1.5, opacity: 0.3 }}
                    transition={{ type: 'spring', stiffness: 200 }}
                  />

                  <div className="relative z-10 w-14 h-14 mb-2 flex items-center justify-center">
                    <motion.img
                      src={category.icon}
                      alt={`${category.name} icon`}
                      className="w-12 h-12 object-contain"
                      variants={iconVariants}
                      initial="initial"
                      whileHover="hover"
                      onError={() => onImageError(category.name)}
                    />
                  </div>

                  <p className="relative z-10 text-sm font-medium text-gray-800 font-sans group-hover:text-gray-900 transition-colors duration-300 mb-1 line-clamp-2">
                    {category.name}
                  </p>

                  <motion.div
                    className="relative z-10 h-0.5 w-6 bg-transparent group-hover:bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full mt-1"
                    initial={{ opacity: 0, width: 0 }}
                    whileHover={{ opacity: 1, width: 24 }}
                    transition={{ duration: 0.3 }}
                  />
                </motion.button>
              </motion.div>
            ))}
          </div>

          {/* Kategori Makanan Berat (full width di bawah) */}
          {makananBerat && (
            <motion.div
              variants={itemVariants}
              whileHover="hover"
              className="flex justify-center"
            >
              <motion.button
                onClick={() => onCategoryClick(makananBerat.category_id, makananBerat.name)}
                className="group relative bg-white p-3 rounded-xl text-center flex flex-col items-center justify-center hover:shadow-md transition-all duration-300 w-full min-h-[100px] border border-gray-200 overflow-hidden"
                role="button"
                aria-label={`Pilih kategori ${makananBerat.name}`}
              >
                <div
                  className={`absolute inset-0 ${makananBerat.color} opacity-0 group-hover:opacity-20 transition-opacity duration-300`}
                ></div>

                <motion.div
                  className={`absolute w-20 h-20 rounded-full ${makananBerat.color} opacity-0 group-hover:opacity-30`}
                  initial={{ scale: 0.5 }}
                  whileHover={{ scale: 1.5, opacity: 0.3 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                />

                <div className="relative z-10 w-14 h-14 mb-2 flex items-center justify-center">
                  <motion.img
                    src={makananBerat.icon}
                    alt={`${makananBerat.name} icon`}
                    className="w-12 h-12 object-contain"
                    variants={iconVariants}
                    initial="initial"
                    whileHover="hover"
                    onError={() => onImageError(makananBerat.name)}
                  />
                </div>

                <p className="relative z-10 text-sm font-medium text-gray-800 font-sans group-hover:text-gray-900 transition-colors duration-300 mb-1 line-clamp-2">
                  {makananBerat.name}
                </p>

                <motion.div
                  className="relative z-10 h-0.5 w-6 bg-transparent group-hover:bg-gradient-to-r from-yellow-400 to-amber-500 rounded-full mt-1"
                  initial={{ opacity: 0, width: 0 }}
                  whileHover={{ opacity: 1, width: 24 }}
                  transition={{ duration: 0.3 }}
                />
              </motion.button>
            </motion.div>
          )}
        </div>
      </motion.div>
    </section>
  );
};

export default React.memo(MenuKategoriUI);