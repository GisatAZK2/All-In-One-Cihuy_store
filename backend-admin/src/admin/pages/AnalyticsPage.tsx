'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Tag,
  ShoppingCart,
  Package,
  DollarSign,
  RefreshCw,
  CreditCard,
  ArrowUpDown,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DataTableShell,
  DataToolbar,
  KpiStrip,
  PageHeader,
  PaginationFooter,
  StatusBadge,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const PAGE_SIZE = 10;

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<any>({});
  const [transactions, setTransactions] = useState<any[]>([]);
  const [balances, setBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'transactions' | 'balances'>('transactions');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');

      const [analyticsRes, transactionsRes, balancesRes] = await Promise.all([
        fetch('/api/analytics', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/seller-balance-transactions', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/seller-balances', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (analyticsRes.ok && transactionsRes.ok && balancesRes.ok) {
        setAnalytics(await analyticsRes.json());
        setTransactions(await transactionsRes.json());
        setBalances(await balancesRes.json());
      } else {
        toast.error('Gagal memuat data analitik');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat analitik');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount || 0);

  const formatTransactionType = (type: string) => {
    switch (type) {
      case 'credit':
        return { label: 'Kredit', variant: 'success' as const };
      case 'debit':
        return { label: 'Debit', variant: 'danger' as const };
      case 'withdrawal':
        return { label: 'Penarikan', variant: 'warning' as const };
      case 'move_to_withdrawable':
        return { label: 'Tersedia', variant: 'info' as const };
      default:
        return { label: type || 'Lainnya', variant: 'neutral' as const };
    }
  };

  const getTransactionSource = (metadata: any) => {
    if (!metadata) return 'Manual';
    if (typeof metadata === 'object') return metadata?.source || 'System';
    try {
      const parsed = JSON.parse(metadata);
      return parsed?.source || 'Unknown';
    } catch {
      return 'Unknown';
    }
  };

  const filteredTx = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return transactions.filter(
      (t) =>
        t.sellers?.name?.toLowerCase().includes(q) ||
        t.sellers?.store_name?.toLowerCase().includes(q) ||
        t.type?.toLowerCase().includes(q)
    );
  }, [transactions, searchTerm]);

  const filteredBalances = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return balances.filter(
      (b) =>
        b.sellers?.name?.toLowerCase().includes(q) ||
        b.sellers?.store_name?.toLowerCase().includes(q) ||
        b.sellers?.email?.toLowerCase().includes(q)
    );
  }, [balances, searchTerm]);

  const activeList = activeTab === 'transactions' ? filteredTx : filteredBalances;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const pagedList = activeList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="RINGKASAN"
        title="Analitik & Saldo Ekosistem"
        subtitle="Pantau statistik pengguna, volume pesanan, pendapatan platform, serta arus kas dan saldo mitra UMKM."
        actions={
          <button
            type="button"
            onClick={fetchAnalytics}
            className={enterpriseSecondaryButtonClass}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Sellers UMKM',
            value: loading ? '...' : (analytics.sellers ?? 0).toLocaleString('id-ID'),
            hint: `${analytics.categories ?? 0} kategori aktif`,
            icon: <Users className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Total Pembeli',
            value: loading ? '...' : (analytics.users ?? 0).toLocaleString('id-ID'),
            hint: `${analytics.products ?? 0} produk • ${analytics.variants ?? 0} varian`,
            icon: <Activity className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Total Pesanan',
            value: loading ? '...' : (analytics.orders ?? 0).toLocaleString('id-ID'),
            hint: 'Pesanan masuk terproses',
            icon: <ShoppingCart className="w-4 h-4" />,
            tone: 'butter',
          },
          {
            label: 'Total Pendapatan',
            value: loading ? '...' : formatCurrency(analytics.revenue || 0),
            hint: 'Akumulasi transaksi marketplace',
            icon: <DollarSign className="w-4 h-4" />,
            tone: 'orange',
          },
        ]}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Produk', val: analytics.products ?? 0, icon: Package },
          { label: 'Varian Produk', val: analytics.variants ?? 0, icon: Tag },
          { label: 'Kategori', val: analytics.categories ?? 0, icon: Tag },
          { label: 'Rekening Mitra Terdaftar', val: balances.filter((b) => b.bank_code).length, icon: CreditCard },
        ].map((mini) => {
          const Icon = mini.icon;
          return (
            <div
              key={mini.label}
              className="bg-white border border-[#DDE5EA] rounded-2xl p-4 flex items-center justify-between"
            >
              <div>
                <div className="text-[11px] font-bold uppercase text-[#526470]">{mini.label}</div>
                <div className="text-lg font-extrabold text-[#24333C] mt-0.5 tabular-nums">
                  {loading ? '...' : Number(mini.val).toLocaleString('id-ID')}
                </div>
              </div>
              <Icon className="w-4 h-4 text-[#8EA8C3]" />
            </div>
          );
        })}
      </div>

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Cari nama seller, toko, atau tipe transaksi..."
        activeTab={activeTab}
        onTabChange={(k) => {
          setActiveTab(k as any);
          setPage(1);
        }}
        tabs={[
          { key: 'transactions', label: 'Riwayat Transaksi Saldo', count: transactions.length },
          { key: 'balances', label: 'Saldo Seller UMKM', count: balances.length },
        ]}
      />

      {activeTab === 'transactions' ? (
        <DataTableShell
          loading={loading}
          isEmpty={pagedList.length === 0}
          emptyTitle="Belum ada riwayat transaksi saldo"
          emptyDescription="Mutasi kredit, debit, dan penarikan dana seller akan tercatat di tabel ini."
          footer={
            <PaginationFooter
              page={page}
              totalPages={totalPages}
              totalItems={filteredTx.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          }
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
                <th className="py-3.5 pl-5 pr-4">Seller &amp; Toko</th>
                <th className="py-3.5 px-4">Tipe Mutasi</th>
                <th className="py-3.5 px-4">Nominal</th>
                <th className="py-3.5 px-4">Waktu</th>
                <th className="py-3.5 px-4 pr-5">Sumber</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5EA] text-sm">
              {pagedList.map((transaction) => {
                const typeInfo = formatTransactionType(transaction.type);
                return (
                  <tr key={transaction.id} className="hover:bg-[#FFFDF7]">
                    <td className="py-3.5 pl-5 pr-4">
                      <div className="font-bold text-[#24333C]">{transaction.sellers?.name || '-'}</div>
                      <div className="text-xs text-[#526470]">
                        {transaction.sellers?.store_name || '-'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge variant={typeInfo.variant}>{typeInfo.label}</StatusBadge>
                    </td>
                    <td className="py-3.5 px-4 font-bold tabular-nums">
                      <span
                        className={
                          transaction.amount > 0 ? 'text-[#0D7A52]' : 'text-[#C82828]'
                        }
                      >
                        {formatCurrency(Math.abs(transaction.amount || 0))}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#526470]">
                      <div>{new Date(transaction.created_at).toLocaleDateString('id-ID')}</div>
                      <div>{new Date(transaction.created_at).toLocaleTimeString('id-ID')}</div>
                    </td>
                    <td className="py-3.5 px-4 pr-5 text-xs text-[#526470]">
                      {getTransactionSource(transaction.metadata)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
      ) : (
        <DataTableShell
          loading={loading}
          isEmpty={pagedList.length === 0}
          emptyTitle="Belum ada data saldo seller"
          emptyDescription="Rekapitulasi saldo tertahan maupun siap cair tiap UMKM akan muncul di sini."
          footer={
            <PaginationFooter
              page={page}
              totalPages={totalPages}
              totalItems={filteredBalances.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          }
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
                <th className="py-3.5 pl-5 pr-4">Seller &amp; Toko</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Total Saldo</th>
                <th className="py-3.5 px-4">Siap Dicairkan</th>
                <th className="py-3.5 px-4 pr-5">Rekening</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5EA] text-sm">
              {pagedList.map((balance) => (
                <tr key={balance.seller_id} className="hover:bg-[#FFFDF7]">
                  <td className="py-3.5 pl-5 pr-4">
                    <div className="font-bold text-[#24333C]">{balance.sellers?.name || '-'}</div>
                    <div className="text-xs text-[#526470]">
                      {balance.sellers?.store_name || '-'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526470]">{balance.sellers?.email || '-'}</td>
                  <td className="py-3.5 px-4 font-bold text-[#24333C] tabular-nums">
                    {formatCurrency(balance.balance)}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#0D7A52] tabular-nums">
                    {formatCurrency(balance.withdrawable_balance)}
                  </td>
                  <td className="py-3.5 px-4 pr-5 text-xs">
                    {balance.bank_code ? (
                      <div>
                        <div className="font-bold text-[#24333C]">{balance.bank_code}</div>
                        <div className="text-[#526470]">{balance.account_holder_name}</div>
                      </div>
                    ) : (
                      <span className="text-[#8EA8C3] flex items-center gap-1">
                        <ArrowUpDown className="w-3.5 h-3.5" /> Belum diatur
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTableShell>
      )}
    </div>
  );
}
