'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Ticket, Percent, Lock, Plus, Trash2, RefreshCw } from 'lucide-react';
import {
  CrudModal,
  DataTableShell,
  DataToolbar,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
  enterpriseSelectClass,
} from '@/components/ui/enterprise-kit';

export default function VouchersCommissionsPage() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [escrows, setEscrows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'vouchers' | 'commissions' | 'escrows'>('vouchers');

  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minPurchase, setMinPurchase] = useState('50000');
  const [quotaTotal, setQuotaTotal] = useState('200');
  const [saving, setSaving] = useState(false);

  const [feeName, setFeeName] = useState('Aturan Komisi Platform');
  const [feeBps, setFeeBps] = useState('250');

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const loadAll = async () => {
    try {
      setLoading(true);
      const [vRes, cRes, eRes] = await Promise.all([
        fetch('/api/vouchers', { headers: authHeaders(), credentials: 'include' }),
        fetch('/api/commissions', { headers: authHeaders(), credentials: 'include' }),
        fetch('/api/escrows', { headers: authHeaders(), credentials: 'include' }),
      ]);
      if (vRes.ok) setVouchers(await vRes.json());
      if (cRes.ok) setCommissions(await cRes.json());
      if (eRes.ok) setEscrows(await eRes.json());
    } catch {
      toast.error('Gagal memuat data voucher & escrow');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createVoucher = async () => {
    if (!code.trim() || !title.trim()) {
      toast.error('Kode dan judul voucher wajib diisi');
      return;
    }
    try {
      setSaving(true);
      const now = new Date();
      const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const res = await fetch('/api/vouchers', {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          title: title.trim(),
          discount_type: discountType,
          discount_value: Number(discountValue),
          min_purchase: Number(minPurchase || 0),
          quota_total: Number(quotaTotal || 100),
          start_time: now.toISOString(),
          end_time: end.toISOString(),
        }),
      });
      if (res.ok) {
        toast.success('Voucher platform berhasil dibuat');
        setCode('');
        setTitle('');
        setIsVoucherModalOpen(false);
        loadAll();
      } else {
        toast.error('Gagal membuat voucher');
      }
    } finally {
      setSaving(false);
    }
  };

  const deleteVoucher = async (id: string) => {
    const res = await fetch(`/api/vouchers/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      toast.success('Voucher dihapus');
      loadAll();
    } else {
      toast.error('Gagal menghapus voucher');
    }
  };

  const saveCommission = async () => {
    const res = await fetch('/api/commissions', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: JSON.stringify({ name: feeName, fee_bps: Number(feeBps || 250), is_active: true }),
    });
    if (res.ok) {
      toast.success('Aturan komisi escrow tersimpan');
      loadAll();
    } else {
      toast.error('Gagal menyimpan aturan komisi');
    }
  };

  const filteredVouchers = vouchers.filter((v) => {
    const q = searchTerm.toLowerCase();
    return v.code?.toLowerCase().includes(q) || v.title?.toLowerCase().includes(q);
  });

  const filteredEscrows = escrows.filter((e) =>
    String(e.order_id || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KATALOG & PROMO"
        title="Voucher, Komisi & Escrow"
        subtitle="Kelola kode promo platform, tarif komisi transaksi QRIS/Midtrans, serta pantau dana penahanan escrow."
        actions={
          <>
            <button
              type="button"
              onClick={loadAll}
              className={enterpriseSecondaryButtonClass}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => setIsVoucherModalOpen(true)}
              className={enterprisePrimaryButtonClass}
            >
              <Plus className="w-4 h-4" />
              <span>Buat Voucher</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Voucher Aktif',
            value: vouchers.length,
            hint: 'Promo tingkat platform',
            icon: <Ticket className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Aturan Komisi',
            value: commissions.length,
            hint: 'Tarif berbasis basis points',
            icon: <Percent className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Catatan Escrow',
            value: escrows.length,
            hint: 'Dana order dalam penahanan',
            icon: <Lock className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Komisi Default',
            value: commissions[0]
              ? `${Number(commissions[0].fee_percentage ?? Number(commissions[0].fee_bps || 0) / 100).toFixed(2)}%`
              : '2.50%',
            hint: 'Potongan per transaksi sukses',
            icon: <Percent className="w-4 h-4" />,
            tone: 'butter',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Cari kode voucher atau ID order escrow..."
        activeTab={activeTab}
        onTabChange={(k) => setActiveTab(k as any)}
        tabs={[
          { key: 'vouchers', label: 'Voucher Platform', count: vouchers.length },
          { key: 'commissions', label: 'Aturan Komisi', count: commissions.length },
          { key: 'escrows', label: 'Escrow Holds', count: escrows.length },
        ]}
      />

      {activeTab === 'vouchers' ? (
        <DataTableShell
          loading={loading}
          isEmpty={filteredVouchers.length === 0}
          emptyTitle="Belum ada voucher platform"
          emptyDescription="Buat voucher promo untuk meningkatkan konversi belanja UMKM."
          emptyAction={
            <button
              type="button"
              onClick={() => setIsVoucherModalOpen(true)}
              className={enterprisePrimaryButtonClass}
            >
              <Plus className="w-4 h-4" /> Buat Voucher
            </button>
          }
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
                <th className="py-3.5 pl-5 pr-4">Kode</th>
                <th className="py-3.5 px-4">Judul Promo</th>
                <th className="py-3.5 px-4">Diskon &amp; Min. Belanja</th>
                <th className="py-3.5 px-4">Kuota</th>
                <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5EA] text-sm">
              {filteredVouchers.map((v) => (
                <tr key={v.id} className="hover:bg-[#FFFDF7]">
                  <td className="py-3.5 pl-5 pr-4">
                    <StatusBadge variant="butter" className="font-mono font-bold">
                      {v.code}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-[#24333C]">{v.title}</div>
                    <div className="text-xs text-[#526470]">Scope: {v.scope || 'platform'}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#24333C]">
                    <div className="font-bold text-[#F47321]">
                      {v.discount_type === 'percentage'
                        ? `${v.discount_value}%`
                        : `Rp ${Number(v.discount_value || 0).toLocaleString('id-ID')}`}
                    </div>
                    <div className="text-[#526470]">
                      Min: Rp {Number(v.min_purchase || 0).toLocaleString('id-ID')}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#24333C]">
                    {v.quota_used || 0} / {v.quota_total}
                  </td>
                  <td className="py-3.5 px-4 pr-5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteVoucher(v.id)}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                      title="Hapus Voucher"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTableShell>
      ) : null}

      {activeTab === 'commissions' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#24333C]">Tambah / Perbarui Komisi Platform</h2>
            <div>
              <label className={enterpriseLabelClass} htmlFor="fee-name">
                Nama Aturan
              </label>
              <input
                id="fee-name"
                className={enterpriseInputClass}
                value={feeName}
                onChange={(e) => setFeeName(e.target.value)}
              />
            </div>
            <div>
              <label className={enterpriseLabelClass} htmlFor="fee-bps">
                Komisi Basis Points (250 = 2.50%)
              </label>
              <input
                id="fee-bps"
                type="number"
                className={enterpriseInputClass}
                value={feeBps}
                onChange={(e) => setFeeBps(e.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={saveCommission}
              className={`${enterprisePrimaryButtonClass} w-full`}
            >
              Simpan Aturan Komisi
            </button>
          </section>

          <section className="lg:col-span-7 bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[#24333C]">Daftar Aturan Komisi Aktif</h2>
            {commissions.length === 0 ? (
              <p className="text-xs text-[#526470]">Belum ada aturan komisi tersimpan.</p>
            ) : (
              commissions.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]"
                >
                  <span className="text-xs font-bold text-[#24333C]">{c.name}</span>
                  <StatusBadge variant="info">
                    {Number(c.fee_percentage ?? Number(c.fee_bps || 0) / 100).toFixed(2)}%
                  </StatusBadge>
                </div>
              ))
            )}
          </section>
        </div>
      ) : null}

      {activeTab === 'escrows' ? (
        <DataTableShell
          loading={loading}
          isEmpty={filteredEscrows.length === 0}
          emptyTitle="Belum ada catatan escrow"
          emptyDescription="Catatan dana escrow per order akan tampil secara otomatis saat transaksi berlangsung."
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
                <th className="py-3.5 pl-5 pr-4">Order ID</th>
                <th className="py-3.5 px-4">Nilai Bruto</th>
                <th className="py-3.5 px-4">Fee Platform</th>
                <th className="py-3.5 px-4">Net Seller</th>
                <th className="py-3.5 px-4 text-right pr-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5EA] text-sm">
              {filteredEscrows.map((e) => (
                <tr key={e.id} className="hover:bg-[#FFFDF7]">
                  <td className="py-3.5 pl-5 pr-4 font-mono text-xs font-bold text-[#24333C]">
                    #{String(e.order_id || '').slice(0, 10)}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold text-[#24333C]">
                    Rp {Number(e.gross_amount || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526470]">
                    Rp {Number(e.platform_fee ?? e.platform_fee_amount ?? 0).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-bold text-[#0D7A52]">
                    Rp {Number(e.net_seller_amount || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3.5 px-4 pr-5 text-right">
                    <StatusBadge
                      variant={
                        e.status === 'released'
                          ? 'success'
                          : e.status === 'refunded'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {e.status}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTableShell>
      ) : null}

      <CrudModal
        open={isVoucherModalOpen}
        onClose={() => setIsVoucherModalOpen(false)}
        badge="VOUCHER PLATFORM"
        title="Buat Voucher Promo Baru"
        subtitle="Voucher berlaku di halaman Checkout Pembeli selama kuota masih tersedia."
        onPrimary={createVoucher}
        primaryLabel="Simpan Voucher"
        primaryLoading={saving}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="voucher-code">
              Kode Voucher
            </label>
            <input
              id="voucher-code"
              className={enterpriseInputClass}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CIHUY20"
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="voucher-title">
              Judul Promo
            </label>
            <input
              id="voucher-title"
              className={enterpriseInputClass}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Diskon UMKM Lokal"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="voucher-type">
              Tipe Diskon
            </label>
            <select
              id="voucher-type"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
              className={enterpriseSelectClass}
            >
              <option value="percentage">Persentase (%)</option>
              <option value="fixed">Nominal (Rp)</option>
            </select>
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="voucher-value">
              Nilai Diskon
            </label>
            <input
              id="voucher-value"
              type="number"
              className={enterpriseInputClass}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="voucher-min">
              Min. Belanja (Rp)
            </label>
            <input
              id="voucher-min"
              type="number"
              className={enterpriseInputClass}
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="voucher-quota">
            Kuota Total
          </label>
          <input
            id="voucher-quota"
            type="number"
            className={enterpriseInputClass}
            value={quotaTotal}
            onChange={(e) => setQuotaTotal(e.target.value)}
          />
        </div>
      </CrudModal>
    </div>
  );
}
