import { Search, X } from 'lucide-react';

export default function OrderListControls({
  query,
  onQueryChange,
  filter,
  onFilterChange,
  filterLabel = 'Status pesanan',
  filterOptions = [],
  resultCount,
}) {
  return (
    <section className="space-y-2" aria-label="Cari dan filter pesanan">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Cari pesanan</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526470]" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Cari nomor pesanan, produk, atau toko"
            className="min-h-11 w-full rounded-lg border border-[#DDE5EA] bg-white py-2 pl-10 pr-10 text-sm text-[#24333C] placeholder:text-[#74838C] focus:border-[#24333C] focus:outline-none focus:ring-2 focus:ring-[#F47321]/40"
          />
          {query ? <button type="button" onClick={() => onQueryChange('')} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-[#526470] hover:bg-[#F5F7F8]"><X className="h-4 w-4" /></button> : null}
        </label>
        <label className="flex min-h-11 items-center gap-2 rounded-lg border border-[#DDE5EA] bg-white px-3 sm:w-56">
          <span className="shrink-0 text-xs font-semibold text-[#526470]">{filterLabel}</span>
          <select value={filter} onChange={(event) => onFilterChange(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#24333C] focus:outline-none">
            <option value="all">Semua</option>
            {filterOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <p className="text-xs text-[#526470]" aria-live="polite">{resultCount} pesanan</p>
    </section>
  );
}
