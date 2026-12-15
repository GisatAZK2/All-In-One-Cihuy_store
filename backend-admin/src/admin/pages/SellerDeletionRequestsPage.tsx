'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  Clock,
  UserMinus,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CrudModal,
  DataTableShell,
  DataToolbar,
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterpriseSecondaryButtonClass,
  enterpriseSelectClass,
} from '@/components/ui/enterprise-kit';

export default function SellerDeletionRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isProcessDialogOpen, setIsProcessDialogOpen] = useState(false);
  const [processStatus, setProcessStatus] = useState<'approved' | 'rejected'>('approved');
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/seller-deletion-requests', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRequests(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat daftar permintaan hapus');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat permintaan');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const openProcessModal = (req: any) => {
    setSelectedRequest(req);
    setProcessStatus('approved');
    setAdminNotes(req.admin_notes || '');
    setIsProcessDialogOpen(true);
  };

  const handleProcessRequest = async () => {
    if (!selectedRequest) return;
    try {
      setProcessing(true);
      const token = localStorage.getItem('admin_token');

      const response = await fetch(`/api/seller-deletion-requests/${selectedRequest.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: processStatus,
          admin_notes: adminNotes,
        }),
      });

      if (response.ok) {
        toast.success(`Permintaan berhasil ${processStatus === 'approved' ? 'disetujui' : 'ditolak'}`);
        setIsProcessDialogOpen(false);
        setSelectedRequest(null);
        fetchRequests();
      } else {
        toast.error('Gagal memproses permintaan');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memproses permintaan');
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return { variant: 'warning' as const, label: 'Pending' };
      case 'approved':
        return { variant: 'success' as const, label: 'Disetujui' };
      case 'rejected':
        return { variant: 'danger' as const, label: 'Ditolak' };
      default:
        return { variant: 'neutral' as const, label: status || 'Lainnya' };
    }
  };

  const filteredRequests = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return requests.filter((req) => {
      const matchQuery =
        req.sellers?.name?.toLowerCase().includes(q) ||
        req.sellers?.store_name?.toLowerCase().includes(q) ||
        req.reason?.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (statusTab !== 'all' && req.status !== statusTab) return false;
      return true;
    });
  }, [requests, searchTerm, statusTab]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KURASI & UMKM"
        title="Permintaan Hapus Akun Seller"
        subtitle="Tinjau permohonan penutupan akun toko dari seller UMKM beserta catatan persetujuannya."
        actions={
          <button
            type="button"
            onClick={fetchRequests}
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
            label: 'Total Permohonan',
            value: requests.length,
            hint: 'Riwayat pengajuan tutup toko',
            icon: <UserMinus className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Menunggu Review',
            value: requests.filter((r) => r.status === 'pending').length,
            hint: 'Belum diputuskan admin',
            icon: <Clock className="w-4 h-4" />,
            tone: 'butter',
          },
          {
            label: 'Disetujui',
            value: requests.filter((r) => r.status === 'approved').length,
            hint: 'Akun resmi dinonaktifkan',
            icon: <CheckCircle className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Ditolak',
            value: requests.filter((r) => r.status === 'rejected').length,
            hint: 'Masih ada kewajiban aktif',
            icon: <XCircle className="w-4 h-4" />,
            tone: 'danger',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Cari nama seller, toko, atau alasan..."
        activeTab={statusTab}
        onTabChange={(k) => setStatusTab(k as any)}
        tabs={[
          { key: 'all', label: 'Semua', count: requests.length },
          {
            key: 'pending',
            label: 'Menunggu',
            count: requests.filter((r) => r.status === 'pending').length,
          },
          {
            key: 'approved',
            label: 'Disetujui',
            count: requests.filter((r) => r.status === 'approved').length,
          },
          {
            key: 'rejected',
            label: 'Ditolak',
            count: requests.filter((r) => r.status === 'rejected').length,
          },
        ]}
      />

      <DataTableShell
        loading={loading}
        isEmpty={filteredRequests.length === 0}
        emptyTitle="Belum ada permintaan penghapusan"
        emptyDescription="Permintaan tutup toko dari seller akan muncul di tabel ini."
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-4">Seller &amp; Toko</th>
              <th className="py-3.5 px-4">Alasan</th>
              <th className="py-3.5 px-4">Tanggal Ajuan</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {filteredRequests.map((req) => {
              const badge = getStatusBadge(req.status);
              return (
                <tr key={req.id} className="hover:bg-[#FFFDF7]">
                  <td className="py-3.5 pl-5 pr-4">
                    <div className="font-bold text-[#24333C]">{req.sellers?.store_name || '-'}</div>
                    <div className="text-xs text-[#526470]">
                      {req.sellers?.name || '-'} • {req.sellers?.email || '-'}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="text-xs text-[#526470] line-clamp-2">
                      {req.reason || 'Tidak ada alasan'}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526470] whitespace-nowrap">
                    {req.created_at ? new Date(req.created_at).toLocaleDateString('id-ID') : '-'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge variant={badge.variant}>{badge.label}</StatusBadge>
                  </td>
                  <td className="py-3.5 px-4 pr-5">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRequest(req);
                          setIsViewDialogOpen(true);
                        }}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                        title="Lihat Detail"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {req.status === 'pending' ? (
                        <button
                          type="button"
                          onClick={() => openProcessModal(req)}
                          className="px-3 py-1.5 rounded-lg bg-[#F47321] hover:bg-[#D96218] text-white text-xs font-bold cursor-pointer"
                        >
                          Proses
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableShell>

      <CrudModal
        open={isViewDialogOpen && Boolean(selectedRequest)}
        onClose={() => setIsViewDialogOpen(false)}
        badge="DETAIL PERMOHONAN"
        title={selectedRequest?.sellers?.store_name || 'Detail Permintaan'}
        subtitle={selectedRequest?.sellers?.email}
        footer={
          <button
            type="button"
            onClick={() => setIsViewDialogOpen(false)}
            className={`${enterpriseSecondaryButtonClass} w-full`}
          >
            Tutup
          </button>
        }
      >
        {selectedRequest ? (
          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="font-bold text-[#526470] uppercase mb-1">Alasan Seller</div>
              <p className="text-[#24333C]">{selectedRequest.reason || 'Tidak ada alasan'}</p>
            </div>
            {selectedRequest.admin_notes ? (
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
                <div className="font-bold text-[#526470] uppercase mb-1">Catatan Admin</div>
                <p className="text-[#24333C]">{selectedRequest.admin_notes}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </CrudModal>

      <CrudModal
        open={isProcessDialogOpen && Boolean(selectedRequest)}
        onClose={() => setIsProcessDialogOpen(false)}
        badge="KEPUTUSAN ADMIN"
        title="Proses Permohonan Penutupan Toko"
        subtitle={selectedRequest?.sellers?.store_name}
        onPrimary={handleProcessRequest}
        primaryLabel={processStatus === 'approved' ? 'Setujui Penutupan' : 'Tolak Permohonan'}
        primaryVariant={processStatus === 'approved' ? 'danger' : 'primary'}
        primaryLoading={processing}
      >
        <div>
          <label className={enterpriseLabelClass} htmlFor="del-decision">
            Keputusan
          </label>
          <select
            id="del-decision"
            className={enterpriseSelectClass}
            value={processStatus}
            onChange={(e) => setProcessStatus(e.target.value as any)}
          >
            <option value="approved">Setujui (Approved)</option>
            <option value="rejected">Tolak (Rejected)</option>
          </select>
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="del-notes">
            Catatan untuk Seller
          </label>
          <textarea
            id="del-notes"
            rows={3}
            className={enterpriseInputClass}
            placeholder="Berikan penjelasan singkat keputusan..."
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
          />
        </div>
      </CrudModal>
    </div>
  );
}
