import { motion } from 'framer-motion';
import PropTypes from 'prop-types';
import SellerDesign, { SellerSkeleton } from '../../../Ui/SellerListDesign';
import { useListSeller } from '../../../hooks/Seller/useListSeller';

// ListSeller component for displaying a list of sellers
const ListSeller = ({ title = 'DAFTAR TOKO BARU' }) => {
  // Initialize state and handlers from custom hook
  const { sellers, loading, error, visibleSellers, handleShowMore } = useListSeller();

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-red-500 font-inter text-sm">{error}</div>
      </div>
    );
  }

  return (
  
      <div className="py-6 px-4 bg-gray-50">
        {/* Section title */}
        
          <div className="sticky mb-20 top-16 z-20 backdrop-blur-sm">
        <h2 className="font-poppins font-bold text-xl mb-4 tracking-tight text-gray-900 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent text-center">
          {title}
        </h2>
        </div>
        {loading ? (
          /* Loading state with skeleton cards */
          <div className="flex overflow-x-auto gap-3 pb-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
            {Array(8).fill().map((_, index) => (
              <SellerSkeleton key={index} />
            ))}
          </div>
        ) : sellers.length === 0 ? (
          /* Empty state when no sellers are available */
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <img
              src="/assets/icon/Ic-NoKategori.svg"
              alt="Empty Box Icon"
              className="w-12 h-12 text-gray-400 mb-3"
            />
            <h2 className="text-sm font-inter font-semibold text-gray-800 mb-2">
              Tidak Ada Toko yang Tersedia
            </h2>
            <p className="text-xs text-gray-500 max-w-sm mb-4">
              Maaf, sepertinya belum ada toko yang tersedia. Jelajahi halaman lain untuk menemukan penawaran menarik!
            </p>
          </div>
        ) : (
          <>
            {/* Seller horizontal scroll */}
            <div className="flex overflow-x-auto gap-3 pb-4 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
              {sellers.slice(0, visibleSellers).map((seller) => (
                <motion.div
                  key={seller.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <SellerDesign seller={seller} />
                </motion.div>
              ))}
            </div>
            {sellers.length > visibleSellers && (
              /* Show More button for additional sellers */
              <div className="flex justify-center mt-4">
                <button
                  onClick={handleShowMore}
                  className="flex items-center gap-2 bg-white text-gray-700 font-poppins font-medium px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-yellow-400 transition-all duration-200 text-sm"
                >
                  Lihat Lainnya
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </>
        )}
      </div>
  );
};

ListSeller.propTypes = {
  title: PropTypes.string,
};

export default ListSeller;