import { Link, useLocation } from 'react-router-dom';

const tabs = [
  { to: '/StatusPesanan', label: 'Status Pesanan', match: '/statuspesanan' },
  { to: '/RiwayatPesanan', label: 'Riwayat Pesanan', match: '/riwayatpesanan' },
];

export default function OrderSectionTabs() {
  const { pathname } = useLocation();
  const currentPath = pathname.toLowerCase();

  return (
    <nav
      className="mb-6 flex gap-2 rounded-2xl border border-[#DDE5EA] bg-white p-1.5"
      aria-label="Menu pesanan"
    >
      {tabs.map((tab) => {
        const active = currentPath === tab.match;
        return (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={active ? 'page' : undefined}
            className={`flex-1 rounded-xl border py-2.5 text-center text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] ${
              active
                ? 'border-[#24333C] bg-[#FFEEB3] text-[#24333C]'
                : 'border-transparent text-[#526470] hover:bg-[#F8FAFC] hover:text-[#24333C]'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
