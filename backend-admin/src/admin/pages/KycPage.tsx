'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ShieldCheck, Check, X, RefreshCw, ExternalLink, Clock, CheckCircle2, XCircle } from 'lucide-react';
import {
  CrudModal,
  DataToolbar,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

export default function KycPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [inspectItem, setInspectItem] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const fetchKyc = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/kyc', { headers: authHeaders(), credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setSubmissions(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('Gagal memuat daftar pengajuan KYC UMKM');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKyc();
  }, []);

  const handleReview = async (id: string, decision: 'approved' | 'rejected') => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/kyc/${id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ decision, notes: notesMap[id] || '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses KYC');
      toast.success(
        decision === 'approved'
          ? 'UMKM disetujui & diberi badge Terverifikasi'
          : 'Pengajuan KYC ditolak'
      );
      setInspectItem(null);
      fetchKyc();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return submissions.filter((item) => {
      const storeName = (item.seller?.store_name || item.store_name || '').toLowerCase();
      const owner = (item.owner_full_name || '').toLowerCase();
      const matchQuery = storeName.includes(q) || owner.includes(q);
      if (!matchQuery) return false;
      if (statusTab !== 'all' && item.status !== statusTab) return false;
      return true;
    });
  }, [submissions, searchTerm, statusTab]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KURASI & UMKM"
        title="Verifikasi KYC UMKM"
        subtitle="Audit KTP, NIB, dan foto toko pelaku usaha untuk memberikan lencana UMKM Terverifikasi."
        actions={
          <button
            type="button"
            onClick={fetchKyc}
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
            label: 'Total Pengajuan',
            value: submissions.length,
            hint: 'Seluruh berkas KYC masuk',
            icon: <ShieldCheck className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Menunggu Review',
            value: submissions.filter((s) => s.status === 'pending').length,
            hint: 'Perlu keputusan kurator',
            icon: <Clock className="w-4 h-4" />,
            tone: 'butter',
          },
          {
            label: 'Disetujui',
            value: submissions.filter((s) => s.status === 'approved').length,
            hint: 'Mendapat badge terverifikasi',
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Ditolak',
            value: submissions.filter((s) => s.status === 'rejected').length,
            hint: 'Memerlukan perbaikan berkas',
            icon: <XCircle className="w-4 h-4" />,
            tone: 'danger',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Cari nama toko atau pemilik..."
        activeTab={statusTab}
        onTabChange={(k) => setStatusTab(k as any)}
        tabs={[
          { key: 'all', label: 'Semua', count: submissions.length },
          {
            key: 'pending',
            label: 'Menunggu',
            count: submissions.filter((s) => s.status === 'pending').length,
          },
          {
            key: 'approved',
            label: 'Disetujui',
            count: submissions.filter((s) => s.status === 'approved').length,
          },
          {
            key: 'rejected',
            label: 'Ditolak',
            count: submissions.filter((s) => s.status === 'rejected').length,
          },
        ]}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#DDE5EA] rounded-2xl p-12 text-center">
          <p className="text-sm font-bold text-[#24333C]">Tidak ada pengajuan KYC UMKM</p>
          <p className="text-xs text-[#526470] mt-1">
            Berkas verifikasi baru dari seller UMKM akan tampil di antrian ini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#DDE5EA] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#24333C]/40 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#24333C]">
                      {item.seller?.store_name || item.store_name || 'Toko UMKM'}
                    </h3>
                    <p className="text-xs text-[#526470] mt-0.5">
                      Pemilik: <strong className="text-[#24333C]">{item.owner_full_name || '-'}</strong>
                    </p>
                    <p className="text-xs text-[#526470]">
                      KTP: {item.ktp_number_masked || '-'} • NIB: {item.nib_number || '-'}
                    </p>
                  </div>
                  <StatusBadge
                    variant={
                      item.status === 'approved'
                        ? 'success'
                        : item.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                    }
                  >
                    {item.status === 'approved'
                      ? 'Disetujui'
                      : item.status === 'rejected'
                        ? 'Ditolak'
                        : 'Pending'}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {item.ktp_image_url ? (
                    <a
                      href={item.ktp_image_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] font-semibold text-[#24333C]"
                    >
                      <span>Foto KTP</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                  {item.business_doc_url ? (
                    <a
                      href={item.business_doc_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] font-semibold text-[#24333C]"
                    >
                      <span>Dokumen NIB</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                  {item.store_photo_url ? (
                    <a
                      href={item.store_photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDE5EA] bg-[#F8FAFC] hover:border-[#24333C] font-semibold text-[#24333C]"
                    >
                      <span>Foto Toko</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : null}
                </div>
              </div>

              {item.status === 'pending' ? (
                <div className="space-y-3 pt-3 border-t border-[#DDE5EA]">
                  <textarea
                    rows={2}
                    className={enterpriseInputClass}
                    placeholder="Catatan verifikasi atau alasan penolakan (opsional)..."
                    value={notesMap[item.id] || ''}
                    onChange={(e) =>
                      setNotesMap((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleReview(item.id, 'rejected')}
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] hover:bg-[#FEE2E2] text-xs font-bold cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Tolak</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReview(item.id, 'approved')}
                      disabled={submitting}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0D7A52] hover:bg-[#095C3D] text-white text-xs font-bold cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Setujui UMKM</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-3 border-t border-[#DDE5EA] flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#526470] truncate">
                    Catatan: {item.review_notes || 'Tidak ada catatan tambahan'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectItem(item)}
                    className="font-bold text-[#F47321] hover:underline shrink-0 cursor-pointer"
                  >
                    Tinjau Berkas
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <CrudModal
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        badge="BERKAS KYC UMKM"
        title={inspectItem?.seller?.store_name || inspectItem?.store_name || 'Detail KYC'}
        subtitle={`Pemilik: ${inspectItem?.owner_full_name || '-'}`}
        footer={
          <button
            type="button"
            onClick={() => setInspectItem(null)}
            className={`${enterpriseSecondaryButtonClass} w-full`}
          >
            Tutup
          </button>
        }
      >
        {inspectItem ? (
          <div className="space-y-3 text-xs text-[#24333C]">
            <div>
              <span className={enterpriseLabelClass}>Nomor KTP (Tersamar)</span>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] font-mono">
                {inspectItem.ktp_number_masked || '-'}
              </div>
            </div>
            <div>
              <span className={enterpriseLabelClass}>Nomor Induk Berusaha (NIB)</span>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] font-mono">
                {inspectItem.nib_number || '-'}
              </div>
            </div>
            <div>
              <span className={enterpriseLabelClass}>Catatan Kurator</span>
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
                {inspectItem.review_notes || 'Tidak ada catatan'}
              </div>
            </div>
          </div>
        ) : null}
      </CrudModal>
    </div>
  );
}
