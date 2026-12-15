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
      <div className="bg-[#FFFDF7] border border-[#DCE3E9] rounded-2xl p-6 text-center text-[#C82828] text-xs font-semibold">
        {error}
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white border border-[#DCE3E9] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-1.5">
              Mitra Pilihan
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#24333C]">
              {title}
            </h2>
          </div>
          {sellers.length > visibleSellers && (
            <button
              type="button"
              onClick={handleShowMore}
              className="px-3.5 py-1.5 rounded-[8px] border border-[#DCE3E9] bg-[#F8FAFC] hover:border-[#24333C] text-xs font-bold text-[#24333C] transition-colors cursor-pointer"
            >
              Lihat Lainnya →
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex overflow-x-auto gap-4 pb-2">
            {Array(4).fill().map((_, index) => (
              <SellerSkeleton key={index} />
            ))}
          </div>
        ) : sellers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center bg-[#F8FAFC] rounded-xl border border-[#DCE3E9]">
            <img
              src="/assets/icon/Ic-NoKategori.svg"
              alt="Empty Box Icon"
              className="w-12 h-12 mb-3 opacity-80"
            />
            <h3 className="text-sm font-bold text-[#24333C] mb-1">
              Tidak Ada Toko yang Tersedia
            </h3>
            <p className="text-xs text-[#526470] max-w-sm">
              Belum ada toko mitra yang dapat ditampilkan saat ini.
            </p>
          </div>
        ) : (
          <div className="flex overflow-x-auto gap-4 pb-2">
            {sellers.slice(0, visibleSellers).map((seller) => (
              <motion.div
                key={seller.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <SellerDesign seller={seller} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

ListSeller.propTypes = {
  title: PropTypes.string,
};

export default ListSeller;