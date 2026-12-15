import PropTypes from 'prop-types';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage,
  totalPages,
  hasNextPage,
  onPageChange,
  ariaLabel = 'Navigasi halaman',
  className = '',
}) {
  const knownTotal = Number.isInteger(totalPages) && totalPages > 0;
  const canGoBack = currentPage > 1;
  const canGoForward = knownTotal ? currentPage < totalPages : hasNextPage;

  if (!canGoBack && !canGoForward) return null;

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex items-center justify-between gap-3 border-t border-[#DDE5EA] py-4 sm:justify-center ${className}`}
    >
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={!canGoBack}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[#DDE5EA] bg-white px-2.5 text-sm font-semibold text-[#24333C] transition-colors hover:border-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kembali</span>
      </button>
      <span className="min-w-20 text-center text-sm font-semibold text-[#24333C] sm:min-w-24" aria-live="polite">
        Halaman {currentPage}{knownTotal ? ` dari ${totalPages}` : ''}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={!canGoForward}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[#DDE5EA] bg-white px-2.5 text-sm font-semibold text-[#24333C] transition-colors hover:border-[#24333C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
      >
        <span>Lanjut</span>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  );
}

Pagination.propTypes = {
  currentPage: PropTypes.number.isRequired,
  totalPages: PropTypes.number,
  hasNextPage: PropTypes.bool,
  onPageChange: PropTypes.func.isRequired,
  ariaLabel: PropTypes.string,
  className: PropTypes.string,
};
