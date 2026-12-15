import React, { useEffect, useState } from 'react';
import { Ticket, Plus, Trash2, RefreshCw } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';
import {
  CrudModal,
  DataTableShell,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
  enterpriseSelectClass,
} from '@/components/ui/enterprise-kit';

const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

function sellerHeaders() {
  const token = localStorage.getItem('seller_token') || localStorage.getItem('token') || '';
  return {
    'x-api-key': API_KEY,
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function SellerVouchers() {
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('10');
  const [minPurchase, setMinPurchase] = useState('30000');
  const [quotaTotal, setQuotaTotal] = useState('100');

  const loadVouchers = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${APP_URL}/seller/V1/vouchers`, {
        headers: sellerHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      setVouchers(Array.isArray(data?.vouchers) ? data.vouchers : []);
    } catch {
      showError('Gagal memuat voucher toko');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVouchers();
  }, []);

  const handleCreate = async () => {
    if (!code.trim() || !title.trim()) {
      showError('Kode dan nama voucher wajib diisi');
      return;
    }
    try {
      setSaving(true);
      const now = new Date();
      const end = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const res = await fetch(`${APP_URL}/seller/V1/vouchers`, {
        method: 'POST',
        headers: sellerHeaders(),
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
        showSuccess('Voucher toko berhasil dibuat');
        setCode('');
        setTitle('');
        setIsModalOpen(false);
        loadVouchers();
      } else {
        const err = await res.json().catch(() => ({}));
        showError(err.error || 'Gagal membuat voucher');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`${APP_URL}/seller/V1/vouchers/${id}`, {
      method: 'DELETE',
      headers: sellerHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      showSuccess('Voucher dihapus');
      loadVouchers();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="PROMOSI & EVENT"
        title="Voucher Promo Toko"
        subtitle="Terbitkan kode voucher eksklusif untuk meningkatkan transaksi pembeli di toko UMKM Anda."
        actions={
          <>
            <button
              type="button"
              onClick={loadVouchers}
              className={enterpriseSecondaryButtonClass}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className={enterprisePrimaryButtonClass}
            >
              <Plus className="w-4 h-4" />
              <span>Terbitkan Voucher</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Voucher Toko',
            value: vouchers.length,
            hint: 'Aktif selama masa berlaku',
            icon: <Ticket className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Total Kuota Terpakai',
            value: vouchers.reduce((s, v) => s + Number(v.quota_used || 0), 0),
            hint: 'Klaim pembeli di checkout',
            icon: <Ticket className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Total Sisa Kuota',
            value: vouchers.reduce(
              (s, v) => s + Math.max(0, Number(v.quota_total || 0) - Number(v.quota_used || 0)),
              0
            ),
            hint: 'Kuota promo tersedia',
            icon: <Ticket className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Jenis Promo',
            value: 'Persentase & Nominal',
            hint: 'Otomatis divalidasi server',
            icon: <Ticket className="w-4 h-4" />,
            tone: 'butter',
          },
        ]}
      />

      <DataTableShell
        loading={loading}
        isEmpty={vouchers.length === 0}
        emptyTitle="Belum ada voucher toko"
        emptyDescription="Klik tombol Terbitkan Voucher untuk membuat promo pertama toko Anda."
        emptyAction={
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={enterprisePrimaryButtonClass}
          >
            <Plus className="w-4 h-4" /> Terbitkan Voucher
          </button>
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-4">Kode</th>
              <th className="py-3.5 px-4">Nama Promo</th>
              <th className="py-3.5 px-4">Potongan</th>
              <th className="py-3.5 px-4">Kuota</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {vouchers.map((v) => (
              <tr key={v.id} className="hover:bg-[#FFFDF7]">
                <td className="py-3.5 pl-5 pr-4">
                  <StatusBadge variant="butter" className="font-mono font-bold">
                    {v.code}
                  </StatusBadge>
                </td>
                <td className="py-3.5 px-4 font-bold text-[#24333C]">{v.title}</td>
                <td className="py-3.5 px-4 text-xs font-bold text-[#F47321]">
                  {v.discount_type === 'percentage'
                    ? `${v.discount_value}%`
                    : `Rp ${Number(v.discount_value).toLocaleString('id-ID')}`}
                </td>
                <td className="py-3.5 px-4 text-xs text-[#526470]">
                  {v.quota_used || 0} / {v.quota_total}
                </td>
                <td className="py-3.5 px-4 pr-5 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(v.id)}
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

      <CrudModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        badge="VOUCHER TOKO"
        title="Terbitkan Voucher Promo Toko"
        onPrimary={handleCreate}
        primaryLabel="Terbitkan Voucher"
        primaryLoading={saving}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="sv-code">
              Kode Voucher
            </label>
            <input
              id="sv-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="TOKOHEMAT10"
              className={enterpriseInputClass}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="sv-title">
              Nama Promo
            </label>
            <input
              id="sv-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Diskon Pelanggan Tetap"
              className={enterpriseInputClass}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="sv-type">
              Tipe Potongan
            </label>
            <select
              id="sv-type"
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as any)}
              className={enterpriseSelectClass}
            >
              <option value="percentage">Persentase (%)</option>
              <option value="fixed">Nominal Tetap (Rp)</option>
            </select>
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="sv-val">
              Nilai Diskon
            </label>
            <input
              id="sv-val"
              type="number"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className={enterpriseInputClass}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="sv-min">
              Min. Belanja (Rp)
            </label>
            <input
              id="sv-min"
              type="number"
              value={minPurchase}
              onChange={(e) => setMinPurchase(e.target.value)}
              className={enterpriseInputClass}
            />
          </div>
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="sv-quota">
            Kuota Pemakaian
          </label>
          <input
            id="sv-quota"
            type="number"
            value={quotaTotal}
            onChange={(e) => setQuotaTotal(e.target.value)}
            className={enterpriseInputClass}
          />
        </div>
      </CrudModal>
    </div>
  );
}
