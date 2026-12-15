'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Eye,
  RefreshCw,
  Calendar,
  Image as ImageIcon,
  Clock,
  CheckCircle2,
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
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const PAGE_SIZE = 8;

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'upcoming' | 'ended'>('all');
  const [page, setPage] = useState(1);

  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  const [formState, setFormState] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    min_stock: '',
    min_discount: '',
    categories: [] as string[],
    banner: null as File | null,
    previewUrl: '',
  });

  useEffect(() => {
    fetchEvents();
    fetchCategories();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/events', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setEvents(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat daftar event');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat event');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/categories', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        const data = await response.json();
        setCategoriesList(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const uploadImageToSupabase = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', 'event-banners');
    formData.append('folder', 'events');

    const token = localStorage.getItem('admin_token');
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (response.ok) {
      const data = await response.json();
      return data.url;
    }
    throw new Error('Upload gagal');
  };

  const getEventStatus = (event: any) => {
    const now = new Date();
    const startTime = new Date(event.start_time);
    const endTime = new Date(event.end_time);

    if (now < startTime) return { key: 'upcoming', label: 'Mendatang', variant: 'info' as const };
    if (now >= startTime && now <= endTime)
      return { key: 'active', label: 'Aktif', variant: 'success' as const };
    return { key: 'ended', label: 'Selesai', variant: 'danger' as const };
  };

  const openCreateModal = () => {
    setFormState({
      title: '',
      description: '',
      start_time: '',
      end_time: '',
      min_stock: '',
      min_discount: '',
      categories: [],
      banner: null,
      previewUrl: '',
    });
    setIsCreateDialogOpen(true);
  };

  const openEditModal = (event: any) => {
    let parsedCategories: string[] = [];
    if (Array.isArray(event?.categories)) {
      parsedCategories = event.categories;
    } else if (typeof event?.categories === 'string') {
      try {
        parsedCategories = JSON.parse(event.categories);
      } catch {
        parsedCategories = [];
      }
    }
    setSelectedEvent(event);
    setFormState({
      title: event?.title || '',
      description: event?.description || '',
      start_time: event?.start_time ? new Date(event.start_time).toISOString().slice(0, 16) : '',
      end_time: event?.end_time ? new Date(event.end_time).toISOString().slice(0, 16) : '',
      min_stock: event?.min_stock ? String(event.min_stock) : '',
      min_discount: event?.min_discount ? String(event.min_discount) : '',
      categories: parsedCategories,
      banner: null,
      previewUrl: event?.banner_url || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleBannerPick = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormState((prev) => ({
        ...prev,
        banner: file,
        previewUrl: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateEvent = async () => {
    if (!formState.title.trim() || !formState.start_time || !formState.end_time) {
      toast.error('Judul dan waktu mulai/selesai event wajib diisi');
      return;
    }
    try {
      setUploading(true);
      let bannerUrl = null;
      if (formState.banner) {
        bannerUrl = await uploadImageToSupabase(formState.banner);
      }

      const eventData = {
        title: formState.title,
        description: formState.description,
        banner_url: bannerUrl,
        start_time: formState.start_time,
        end_time: formState.end_time,
        categories: formState.categories,
        min_stock: formState.min_stock ? parseInt(formState.min_stock, 10) : null,
        min_discount: formState.min_discount ? parseFloat(formState.min_discount) : null,
      };

      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(eventData),
      });

      if (response.ok) {
        toast.success('Event global berhasil dibuat');
        setIsCreateDialogOpen(false);
        fetchEvents();
      } else {
        toast.error('Gagal membuat event');
      }
    } catch {
      toast.error('Terjadi kesalahan saat membuat event');
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateEvent = async () => {
    if (!selectedEvent || !formState.title.trim()) {
      toast.error('Judul event wajib diisi');
      return;
    }
    try {
      setUploading(true);
      let bannerUrl = selectedEvent.banner_url;
      if (formState.banner) {
        bannerUrl = await uploadImageToSupabase(formState.banner);
      }

      const eventData = {
        title: formState.title,
        description: formState.description,
        banner_url: bannerUrl,
        start_time: formState.start_time,
        end_time: formState.end_time,
        categories: formState.categories,
        min_stock: formState.min_stock ? parseInt(formState.min_stock, 10) : null,
        min_discount: formState.min_discount ? parseFloat(formState.min_discount) : null,
      };

      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/events/${selectedEvent.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(eventData),
      });

      if (response.ok) {
        toast.success('Event berhasil diperbarui');
        setIsEditDialogOpen(false);
        setSelectedEvent(null);
        fetchEvents();
      } else {
        toast.error('Gagal memperbarui event');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memperbarui event');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    try {
      setUploading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/events/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success('Event berhasil dihapus');
        setDeleteTarget(null);
        fetchEvents();
      } else {
        toast.error('Gagal menghapus event');
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus event');
    } finally {
      setUploading(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return events.filter((event) => {
      const matchQuery =
        event.title?.toLowerCase().includes(q) || event.description?.toLowerCase().includes(q);
      if (!matchQuery) return false;
      const status = getEventStatus(event);
      if (statusTab !== 'all' && status.key !== statusTab) return false;
      return true;
    });
  }, [events, searchTerm, statusTab]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));
  const pagedEvents = filteredEvents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KATALOG & PROMO"
        title="Event & Kampanye Global"
        subtitle="Kelola kampanye promosi lintas toko dengan syarat stok minimum, diskon minimum, dan kategori peserta."
        actions={
          <>
            <button
              type="button"
              onClick={fetchEvents}
              className={enterpriseSecondaryButtonClass}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className={enterprisePrimaryButtonClass}
            >
              <Plus className="w-4 h-4" />
              <span>Buat Event</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Event',
            value: events.length,
            hint: 'Kampanye terjadwal',
            icon: <Calendar className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Sedang Berjalan',
            value: events.filter((e) => getEventStatus(e).key === 'active').length,
            hint: 'Aktif di Storefront & Seller',
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Mendatang',
            value: events.filter((e) => getEventStatus(e).key === 'upcoming').length,
            hint: 'Siap dibuka untuk pendaftar',
            icon: <Clock className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Selesai',
            value: events.filter((e) => getEventStatus(e).key === 'ended').length,
            hint: 'Arsip kampanye lalu',
            icon: <Calendar className="w-4 h-4" />,
            tone: 'neutral',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Cari judul atau deskripsi event..."
        activeTab={statusTab}
        onTabChange={(k) => {
          setStatusTab(k as any);
          setPage(1);
        }}
        tabs={[
          { key: 'all', label: 'Semua', count: events.length },
          {
            key: 'active',
            label: 'Aktif',
            count: events.filter((e) => getEventStatus(e).key === 'active').length,
          },
          {
            key: 'upcoming',
            label: 'Mendatang',
            count: events.filter((e) => getEventStatus(e).key === 'upcoming').length,
          },
          {
            key: 'ended',
            label: 'Selesai',
            count: events.filter((e) => getEventStatus(e).key === 'ended').length,
          },
        ]}
      />

      <DataTableShell
        loading={loading}
        isEmpty={pagedEvents.length === 0}
        emptyTitle="Belum ada event global"
        emptyDescription="Buat event kampanye baru agar seller dapat mendaftarkan produk unggulan mereka."
        emptyAction={
          <button type="button" onClick={openCreateModal} className={enterprisePrimaryButtonClass}>
            <Plus className="w-4 h-4" /> Buat Event
          </button>
        }
        footer={
          <PaginationFooter
            page={page}
            totalPages={totalPages}
            totalItems={filteredEvents.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-4">Banner</th>
              <th className="py-3.5 px-4">Kampanye</th>
              <th className="py-3.5 px-4">Periode</th>
              <th className="py-3.5 px-4">Persyaratan</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {pagedEvents.map((event) => {
              const status = getEventStatus(event);
              return (
                <tr key={event.id} className="hover:bg-[#FFFDF7] transition-colors">
                  <td className="py-3.5 pl-5 pr-4">
                    {event.banner_url ? (
                      <img
                        src={event.banner_url}
                        alt={event.title}
                        className="w-20 h-11 object-cover rounded-xl border border-[#DDE5EA] bg-[#F8FAFC]"
                      />
                    ) : (
                      <div className="w-20 h-11 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-center text-[#8EA8C3]">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-bold text-[#24333C] truncate">{event.title}</div>
                    <p className="text-xs text-[#526470] line-clamp-1 mt-0.5">
                      {event.description || 'Tanpa deskripsi'}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526470] whitespace-nowrap">
                    <div>Mulai: {new Date(event.start_time).toLocaleDateString('id-ID')}</div>
                    <div>Akhir: {new Date(event.end_time).toLocaleDateString('id-ID')}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#526470]">
                    <div>Min Stok: {event.min_stock ?? '-'}</div>
                    <div>Min Diskon: {event.min_discount ? `${event.min_discount}%` : '-'}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge variant={status.variant}>{status.label}</StatusBadge>
                  </td>
                  <td className="py-3.5 px-4 pr-5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEvent(event);
                          setIsViewDialogOpen(true);
                        }}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                        title="Lihat Detail"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(event)}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                        title="Edit Event"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(event)}
                        className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                        title="Hapus Event"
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

      {/* Create / Edit Modal */}
      <CrudModal
        open={isCreateDialogOpen || isEditDialogOpen}
        onClose={() => {
          setIsCreateDialogOpen(false);
          setIsEditDialogOpen(false);
        }}
        badge={isEditDialogOpen ? 'EDIT EVENT' : 'EVENT GLOBAL BARU'}
        title={isEditDialogOpen ? 'Perbarui Event Kampanye' : 'Buat Event Kampanye Global'}
        subtitle="Atur jadwal, syarat keikutsertaan produk, serta kategori UMKM yang diperbolehkan."
        size="lg"
        onPrimary={isEditDialogOpen ? handleUpdateEvent : handleCreateEvent}
        primaryLabel={isEditDialogOpen ? 'Simpan Event' : 'Publikasikan Event'}
        primaryLoading={uploading}
      >
        <div>
          <label className={enterpriseLabelClass} htmlFor="event-title">
            Judul Kampanye
          </label>
          <input
            id="event-title"
            className={enterpriseInputClass}
            placeholder="Contoh: Festival UMKM Akhir Bulan"
            value={formState.title}
            onChange={(e) => setFormState((p) => ({ ...p, title: e.target.value }))}
            required
          />
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="event-desc">
            Deskripsi Kampanye
          </label>
          <textarea
            id="event-desc"
            rows={2}
            className={enterpriseInputClass}
            value={formState.description}
            onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={enterpriseLabelClass} htmlFor="event-start">
              Waktu Mulai
            </label>
            <input
              id="event-start"
              type="datetime-local"
              className={enterpriseInputClass}
              value={formState.start_time}
              onChange={(e) => setFormState((p) => ({ ...p, start_time: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="event-end">
              Waktu Berakhir
            </label>
            <input
              id="event-end"
              type="datetime-local"
              className={enterpriseInputClass}
              value={formState.end_time}
              onChange={(e) => setFormState((p) => ({ ...p, end_time: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="event-stock">
              Stok Minimum Produk
            </label>
            <input
              id="event-stock"
              type="number"
              className={enterpriseInputClass}
              placeholder="Contoh: 10"
              value={formState.min_stock}
              onChange={(e) => setFormState((p) => ({ ...p, min_stock: e.target.value }))}
            />
          </div>
          <div>
            <label className={enterpriseLabelClass} htmlFor="event-discount">
              Diskon Minimum (%)
            </label>
            <input
              id="event-discount"
              type="number"
              className={enterpriseInputClass}
              placeholder="Contoh: 15"
              value={formState.min_discount}
              onChange={(e) => setFormState((p) => ({ ...p, min_discount: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <span className={enterpriseLabelClass}>Kategori Peserta</span>
          <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] max-h-36 overflow-y-auto">
            {categoriesList.map((cat) => {
              const checked = formState.categories.includes(cat.name);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setFormState((p) => ({
                      ...p,
                      categories: checked
                        ? p.categories.filter((c) => c !== cat.name)
                        : [...p.categories, cat.name],
                    }))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-[#FFEEB3] border-[#24333C] text-[#24333C]'
                      : 'bg-white border-[#DDE5EA] text-[#526470] hover:border-[#24333C]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="event-banner">
            Banner Kampanye
          </label>
          <input
            id="event-banner"
            type="file"
            accept="image/*"
            className={enterpriseInputClass}
            onChange={(e) => handleBannerPick(e.target.files?.[0] || null)}
          />
          {formState.previewUrl ? (
            <img
              src={formState.previewUrl}
              alt="Preview banner"
              className="mt-3 w-full max-h-36 object-cover rounded-xl border border-[#DDE5EA]"
            />
          ) : null}
        </div>
      </CrudModal>

      {/* View Detail Modal */}
      <CrudModal
        open={isViewDialogOpen && Boolean(selectedEvent)}
        onClose={() => setIsViewDialogOpen(false)}
        badge="DETAIL EVENT"
        title={selectedEvent?.title || 'Detail Kampanye'}
        size="lg"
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
        {selectedEvent ? (
          <div className="space-y-4 text-sm text-[#24333C]">
            {selectedEvent.banner_url ? (
              <img
                src={selectedEvent.banner_url}
                alt={selectedEvent.title}
                className="w-full max-h-44 object-cover rounded-xl border border-[#DDE5EA]"
              />
            ) : null}
            <p className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA] text-xs text-[#526470]">
              {selectedEvent.description || 'Tidak ada deskripsi'}
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[#DDE5EA]">
                <div className="text-[#526470]">Mulai</div>
                <div className="font-bold mt-1">
                  {new Date(selectedEvent.start_time).toLocaleString('id-ID')}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-[#DDE5EA]">
                <div className="text-[#526470]">Berakhir</div>
                <div className="font-bold mt-1">
                  {new Date(selectedEvent.end_time).toLocaleString('id-ID')}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </CrudModal>

      {/* Delete Modal */}
      <CrudModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        badge="HAPUS EVENT"
        title={`Hapus event "${deleteTarget?.title}"?`}
        subtitle="Event akan dihapus dari daftar kampanye aktif."
        onPrimary={handleDeleteEvent}
        primaryLabel="Hapus Event"
        primaryVariant="danger"
        primaryLoading={uploading}
      >
        <p className="text-sm text-[#526470]">
          Pastikan tidak ada seller yang masih membutuhkan riwayat kampanye ini sebelum dihapus.
        </p>
      </CrudModal>
    </div>
  );
}
