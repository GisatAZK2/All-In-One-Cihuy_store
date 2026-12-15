'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Edit,
  Trash2,
  Eye,
  MapPin,
  Phone,
  Mail,
  Store,
  RefreshCw,
  ShieldCheck,
  Ban,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CrudModal,
  DataTableShell,
  DataToolbar,
  KpiStrip,
  PageHeader,
  PaginationFooter,
  StatusBadge,
  TogglePill,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const PAGE_SIZE = 8;

export default function SellersPage() {
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'verified' | 'suspended'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const [selectedSeller, setSelectedSeller] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<any>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    store_name: '',
    store_address: '',
    business_name: '',
    is_delivery_available: false,
    delivery_fee: '',
  });

  useEffect(() => {
    fetchSellers();
  }, []);

  const fetchSellers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/sellers', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSellers(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat daftar seller');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat seller');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (seller: any) => {
    setSelectedSeller(seller);
    setEditForm({
      name: seller?.name || '',
      email: seller?.email || '',
      phone: seller?.phone || '',
      store_name: seller?.store_name || '',
      store_address: seller?.store_address || '',
      business_name: seller?.business_name || '',
      is_delivery_available: Boolean(seller?.is_delivery_available),
      delivery_fee: seller?.delivery_fee || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleConfirmSuspendRestore = async () => {
    if (!suspendTarget) return;
    const isSuspended = Boolean(suspendTarget.is_suspended);
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      const endpoint = isSuspended
        ? `/api/sellers/${suspendTarget.id}/restore`
        : `/api/sellers/${suspendTarget.id}/suspend`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        credentials: 'include',
        body: JSON.stringify({ reason: suspendReason.trim() || 'Pelanggaran kebijakan' }),
      });
      if (response.ok) {
        toast.success(isSuspended ? 'Toko diaktifkan kembali' : 'Toko disuspend sementara');
        setSuspendTarget(null);
        setSuspendReason('');
        fetchSellers();
      } else {
        toast.error('Gagal mengubah status toko');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memperbarui status toko');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkRestore = async () => {
    if (!selectedIds.length) return;
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/sellers/${id}/restore`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            credentials: 'include',
            body: JSON.stringify({ reason: 'Pemulihan massal admin' }),
          })
        )
      );
      toast.success(`${selectedIds.length} toko dipulihkan`);
      setSelectedIds([]);
      fetchSellers();
    } catch {
      toast.error('Gagal memproses aksi massal');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSeller = async () => {
    if (!deleteTarget) return;
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/sellers/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success('Seller berhasil dihapus');
        setDeleteTarget(null);
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        fetchSellers();
      } else {
        toast.error('Gagal menghapus seller');
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus seller');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSeller = async () => {
    if (!selectedSeller) return;
    if (!editForm.name.trim() || !editForm.email.trim()) {
      toast.error('Nama pemilik dan email wajib diisi');
      return;
    }
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/sellers/${selectedSeller.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        toast.success('Data seller berhasil diperbarui');
        setIsEditDialogOpen(false);
        setSelectedSeller(null);
        fetchSellers();
      } else {
        toast.error('Gagal memperbarui seller');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memperbarui seller');
    } finally {
      setSaving(false);
    }
  };

  const filteredSellers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return sellers.filter((seller) => {
      const matchesQuery =
        seller.name?.toLowerCase().includes(q) ||
        seller.email?.toLowerCase().includes(q) ||
        seller.store_name?.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (statusFilter === 'active') return !seller.is_suspended;
      if (statusFilter === 'verified') return Boolean(seller.is_kyc_verified);
      if (statusFilter === 'suspended') return Boolean(seller.is_suspended);
      return true;
    });
  }, [sellers, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSellers.length / PAGE_SIZE));
  const pagedSellers = filteredSellers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KURASI & UMKM"
        title="Kelola Sellers UMKM"
        subtitle="Kelola profil toko, status verifikasi KYC, layanan pengiriman, serta pengaktifan/penangguhan akun mitra."
        actions={
          <button
            type="button"
            onClick={fetchSellers}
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
            label: 'Total Sellers',
            value: sellers.length,
            hint: 'Semua toko UMKM terdaftar',
            icon: <Store className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'UMKM Terverifikasi',
            value: sellers.filter((s) => s.is_kyc_verified).length,
            hint: 'Lolos verifikasi KTP/NIB',
            icon: <ShieldCheck className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Delivery Tersedia',
            value: sellers.filter((s) => s.is_delivery_available).length,
            hint: 'Mendukung pengantaran lokal',
            icon: <Truck className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Toko Disuspend',
            value: sellers.filter((s) => s.is_suspended).length,
            hint: 'Dinonaktifkan sementara',
            icon: <Ban className="w-4 h-4" />,
            tone: 'danger',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Cari nama toko, pemilik, atau email..."
        activeTab={statusFilter}
        onTabChange={(key) => {
          setStatusFilter(key as any);
          setPage(1);
        }}
        tabs={[
          { key: 'all', label: 'Semua', count: sellers.length },
          { key: 'active', label: 'Aktif', count: sellers.filter((s) => !s.is_suspended).length },
          {
            key: 'verified',
            label: 'Terverifikasi',
            count: sellers.filter((s) => s.is_kyc_verified).length,
          },
          {
            key: 'suspended',
            label: 'Disuspend',
            count: sellers.filter((s) => s.is_suspended).length,
          },
        ]}
        selectedCount={selectedIds.length}
        onClearSelection={() => setSelectedIds([])}
        bulkActions={
          <button
            type="button"
            onClick={handleBulkRestore}
            disabled={saving}
            className="px-2 py-0.5 rounded-md bg-white border border-[#24333C] text-[11px] font-bold hover:bg-[#ECF7F3] cursor-pointer"
          >
            Pulihkan Terpilih
          </button>
        }
      />

      <DataTableShell
        loading={loading}
        isEmpty={pagedSellers.length === 0}
        emptyTitle="Tidak ada seller ditemukan"
        emptyDescription="Coba ubah kata kunci pencarian atau pilih tab filter status yang berbeda."
        footer={
          <PaginationFooter
            page={page}
            totalPages={totalPages}
            totalItems={filteredSellers.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-2 w-10">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#F47321] rounded border-[#DDE5EA]"
                  checked={pagedSellers.length > 0 && pagedSellers.every((s) => selectedIds.includes(s.id))}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? pagedSellers.map((s) => s.id) : [])
                  }
                  aria-label="Pilih semua seller di halaman ini"
                />
              </th>
              <th className="py-3.5 px-4">Toko &amp; Pemilik</th>
              <th className="py-3.5 px-4">Kontak</th>
              <th className="py-3.5 px-4">Delivery</th>
              <th className="py-3.5 px-4">Status Toko</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {pagedSellers.map((seller) => {
              const suspended = Boolean(seller.is_suspended);
              return (
                <tr key={seller.id} className="hover:bg-[#FFFDF7] transition-colors">
                  <td className="py-3.5 pl-5 pr-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[#F47321] rounded border-[#DDE5EA]"
                      checked={selectedIds.includes(seller.id)}
                      onChange={() => toggleSelect(seller.id)}
                      aria-label={`Pilih ${seller.store_name || seller.name}`}
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#FFEEB3] border border-[#24333C]/15 flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4 text-[#24333C]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[#24333C] truncate">
                            {seller.store_name || 'Nama Toko Belum Diatur'}
                          </span>
                          {seller.is_kyc_verified ? (
                            <StatusBadge variant="success" className="text-[10px] py-0.5">
                              <ShieldCheck className="w-3 h-3" /> Terverifikasi
                            </StatusBadge>
                          ) : null}
                        </div>
                        <div className="text-xs text-[#526470] truncate">
                          {seller.name} • {seller.business_name || 'UMKM'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1 text-xs text-[#526470]">
                      <div className="flex items-center gap-1.5 text-[#24333C] font-medium">
                        <Mail className="w-3.5 h-3.5 text-[#8EA8C3]" />
                        <span>{seller.email}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#8EA8C3]" />
                        <span>{seller.phone || '-'}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      <StatusBadge variant={seller.is_delivery_available ? 'info' : 'neutral'}>
                        {seller.is_delivery_available ? 'Tersedia' : 'Ambil di Toko'}
                      </StatusBadge>
                      {seller.delivery_fee ? (
                        <div className="text-xs font-semibold text-[#526470]">
                          Rp {parseInt(seller.delivery_fee, 10).toLocaleString('id-ID')}
                        </div>
                      ) : null}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <TogglePill
                        checked={!suspended}
                        onChange={() => {
                          setSuspendTarget(seller);
                          setSuspendReason('');
                        }}
                        label={`Ubah status ${seller.store_name || seller.name}`}
                      />
                      <StatusBadge variant={suspended ? 'danger' : 'success'}>
                        {suspended ? 'Disuspend' : 'Aktif'}
                      </StatusBadge>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 pr-5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSeller(seller);
                          setIsViewDialogOpen(true);
                        }}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                        title="Lihat Detail"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(seller)}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                        title="Edit Seller"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSuspendTarget(seller);
                          setSuspendReason('');
                        }}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#F47321] inline-flex items-center justify-center text-[#526470] hover:text-[#F47321] cursor-pointer"
                        title={suspended ? 'Aktifkan Kembali' : 'Suspend Toko'}
                      >
                        {suspended ? <RotateCcw className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(seller)}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                        title="Hapus Seller"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableShell>

      {/* Detail Modal */}
      <CrudModal
        open={isViewDialogOpen && Boolean(selectedSeller)}
        onClose={() => setIsViewDialogOpen(false)}
        badge="DETAIL TOKO UMKM"
        title={selectedSeller?.store_name || selectedSeller?.name || 'Detail Seller'}
        subtitle={`ID Mitra: ${selectedSeller?.id || '-'}`}
        size="lg"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setIsViewDialogOpen(false)}
              className={enterpriseSecondaryButtonClass}
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={() => {
                setIsViewDialogOpen(false);
                if (selectedSeller) openEditModal(selectedSeller);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-sm font-semibold cursor-pointer"
            >
              Edit Data Seller
            </button>
          </div>
        }
      >
        {selectedSeller ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
                <div className="text-[11px] font-bold uppercase text-[#526470]">Pemilik &amp; Usaha</div>
                <div className="text-sm font-bold text-[#24333C] mt-1">{selectedSeller.name}</div>
                <div className="text-xs text-[#526470]">{selectedSeller.business_name || '-'}</div>
              </div>
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
                <div className="text-[11px] font-bold uppercase text-[#526470]">Kontak Resmi</div>
                <div className="text-sm font-semibold text-[#24333C] mt-1">{selectedSeller.email}</div>
                <div className="text-xs text-[#526470]">{selectedSeller.phone || 'Belum ada nomor'}</div>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[11px] font-bold uppercase text-[#526470] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F47321]" /> Alamat Toko
              </div>
              <p className="text-sm text-[#24333C] mt-1">
                {selectedSeller.store_address || 'Belum ada alamat lengkap.'}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[#DDE5EA]">
                <div className="text-[#526470]">Status Akun</div>
                <div className="mt-1">
                  <StatusBadge variant={selectedSeller.is_suspended ? 'danger' : 'success'}>
                    {selectedSeller.is_suspended ? 'Disuspend' : 'Aktif'}
                  </StatusBadge>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#DDE5EA]">
                <div className="text-[#526470]">Verifikasi KYC</div>
                <div className="mt-1">
                  <StatusBadge variant={selectedSeller.is_kyc_verified ? 'success' : 'warning'}>
                    {selectedSeller.is_kyc_verified ? 'Terverifikasi' : 'Belum KYC'}
                  </StatusBadge>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#DDE5EA]">
                <div className="text-[#526470]">Ongkir Toko</div>
                <div className="font-bold text-[#24333C] mt-1.5">
                  {selectedSeller.delivery_fee
                    ? `Rp ${parseInt(selectedSeller.delivery_fee, 10).toLocaleString('id-ID')}`
                    : 'Gratis / Default'}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </CrudModal>

      {/* Edit Seller Modal */}
      <CrudModal
        open={isEditDialogOpen && Boolean(selectedSeller)}
        onClose={() => setIsEditDialogOpen(false)}
        badge="EDIT MITRA"
        title="Perbarui Data Seller"
        subtitle={selectedSeller?.store_name || selectedSeller?.name}
        size="lg"
        onPrimary={handleUpdateSeller}
        primaryLabel="Simpan Perubahan"
        primaryLoading={saving}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="edit-seller-name">
              Nama Pemilik
            </label>
            <input
              id="edit-seller-name"
              className={enterpriseInputClass}
              value={editForm.name}
              onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="edit-seller-email">
              Email
            </label>
            <input
              id="edit-seller-email"
              type="email"
              className={enterpriseInputClass}
              value={editForm.email}
              onChange={(e) => setEditForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="edit-seller-phone">
              Telepon
            </label>
            <input
              id="edit-seller-phone"
              className={enterpriseInputClass}
              value={editForm.phone}
              onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="edit-seller-business">
              Nama Badan Usaha
            </label>
            <input
              id="edit-seller-business"
              className={enterpriseInputClass}
              value={editForm.business_name}
              onChange={(e) => setEditForm((p) => ({ ...p, business_name: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="edit-store-name">
            Nama Toko
          </label>
          <input
            id="edit-store-name"
            className={enterpriseInputClass}
            value={editForm.store_name}
            onChange={(e) => setEditForm((p) => ({ ...p, store_name: e.target.value }))}
          />
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="edit-store-address">
            Alamat Toko
          </label>
          <textarea
            id="edit-store-address"
            rows={3}
            className={enterpriseInputClass}
            value={editForm.store_address}
            onChange={(e) => setEditForm((p) => ({ ...p, store_address: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
          <label className="flex items-center justify-between p-3.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] cursor-pointer">
            <span className="text-xs font-bold text-[#24333C]">Layanan Delivery Lokal</span>
            <TogglePill
              checked={editForm.is_delivery_available}
              onChange={() =>
                setEditForm((p) => ({ ...p, is_delivery_available: !p.is_delivery_available }))
              }
            />
          </label>
          <div>
            <label className={enterpriseLabelClass} htmlFor="edit-delivery-fee">
              Biaya Delivery Dasar (Rp)
            </label>
            <input
              id="edit-delivery-fee"
              type="number"
              className={enterpriseInputClass}
              value={editForm.delivery_fee}
              onChange={(e) => setEditForm((p) => ({ ...p, delivery_fee: e.target.value }))}
              disabled={!editForm.is_delivery_available}
            />
          </div>
        </div>
      </CrudModal>

      {/* Suspend / Restore Modal */}
      <CrudModal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        badge={suspendTarget?.is_suspended ? 'PULIHKAN TOKO' : 'SUSPEND TOKO'}
        title={
          suspendTarget?.is_suspended
            ? `Aktifkan kembali ${suspendTarget?.store_name || suspendTarget?.name}?`
            : `Tangguhkan ${suspendTarget?.store_name || suspendTarget?.name}?`
        }
        subtitle="Perubahan status langsung memengaruhi visibilitas produk toko di Storefront pembeli."
        onPrimary={handleConfirmSuspendRestore}
        primaryLabel={suspendTarget?.is_suspended ? 'Aktifkan Toko' : 'Suspend Toko'}
        primaryVariant={suspendTarget?.is_suspended ? 'primary' : 'danger'}
        primaryLoading={saving}
      >
        {!suspendTarget?.is_suspended ? (
          <div>
            <label className={enterpriseLabelClass} htmlFor="suspend-reason">
              Alasan Penangguhan
            </label>
            <textarea
              id="suspend-reason"
              rows={3}
              className={enterpriseInputClass}
              placeholder="Contoh: Ketidaksesuaian dokumen produk atau pelanggaran kebijakan layanan..."
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
            />
          </div>
        ) : (
          <p className="text-sm text-[#526470]">
            Toko akan kembali aktif dan pembeli dapat melihat produk serta melakukan transaksi kembali.
          </p>
        )}
      </CrudModal>

      {/* Delete Confirm Modal */}
      <CrudModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        badge="HAPUS PERMANENT"
        title="Hapus Akun Seller?"
        subtitle={`Data toko "${deleteTarget?.store_name || deleteTarget?.name}" akan dihapus permanen.`}
        onPrimary={handleDeleteSeller}
        primaryLabel="Hapus Seller"
        primaryVariant="danger"
        primaryLoading={saving}
      >
        <p className="text-sm text-[#526470]">
          Pastikan tidak ada transaksi aktif sebelum melanjutkan penghapusan akun mitra ini.
        </p>
      </CrudModal>
    </div>
  );
}
