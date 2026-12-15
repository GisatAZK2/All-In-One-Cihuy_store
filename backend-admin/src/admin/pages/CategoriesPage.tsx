'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Edit, Trash2, Eye, RefreshCw, Tag, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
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

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [uploading, setUploading] = useState(false);

  const [formState, setFormState] = useState({
    name: '',
    description: '',
    image: null as File | null,
    previewUrl: '',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/categories', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCategories(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat daftar kategori');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat kategori');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const uploadImageToSupabase = async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', 'category-images');
    formData.append('folder', 'categories');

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

  const openCreateModal = () => {
    setFormState({ name: '', description: '', image: null, previewUrl: '' });
    setIsCreateDialogOpen(true);
  };

  const openEditModal = (category: any) => {
    setSelectedCategory(category);
    setFormState({
      name: category.name || '',
      description: category.description || '',
      image: null,
      previewUrl: category.image_url || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormState((prev) => ({
        ...prev,
        image: file,
        previewUrl: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCategory = async () => {
    if (!formState.name.trim()) {
      toast.error('Nama kategori wajib diisi');
      return;
    }
    try {
      setUploading(true);
      let imageUrl = null;

      if (formState.image) {
        imageUrl = await uploadImageToSupabase(formState.image);
      }

      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formState.name,
          description: formState.description,
          image_url: imageUrl,
        }),
      });

      if (response.ok) {
        toast.success('Kategori berhasil dibuat');
        setIsCreateDialogOpen(false);
        fetchCategories();
      } else {
        toast.error('Gagal membuat kategori');
      }
    } catch {
      toast.error('Terjadi kesalahan saat membuat kategori');
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateCategory = async () => {
    if (!selectedCategory || !formState.name.trim()) {
      toast.error('Nama kategori wajib diisi');
      return;
    }
    try {
      setUploading(true);
      let imageUrl = selectedCategory.image_url;

      if (formState.image) {
        imageUrl = await uploadImageToSupabase(formState.image);
      }

      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/categories/${selectedCategory.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formState.name,
          description: formState.description,
          image_url: imageUrl,
        }),
      });

      if (response.ok) {
        toast.success('Kategori berhasil diperbarui');
        setIsEditDialogOpen(false);
        setSelectedCategory(null);
        fetchCategories();
      } else {
        toast.error('Gagal memperbarui kategori');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memperbarui kategori');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteTarget) return;
    try {
      setUploading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/categories/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success('Kategori berhasil dihapus');
        setDeleteTarget(null);
        fetchCategories();
      } else {
        toast.error('Gagal menghapus kategori');
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus kategori');
    } finally {
      setUploading(false);
    }
  };

  const filteredCategories = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return categories.filter(
      (cat) =>
        cat.name?.toLowerCase().includes(q) || cat.description?.toLowerCase().includes(q)
    );
  }, [categories, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));
  const pagedCategories = filteredCategories.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="KATALOG & PROMO"
        title="Kelola Kategori"
        subtitle="Atur kategori utama marketplace beserta ikon dan deskripsi agar penjelajahan pembeli rapi."
        actions={
          <>
            <button
              type="button"
              onClick={fetchCategories}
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
              <span>Tambah Kategori</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Kategori',
            value: categories.length,
            hint: 'Klasifikasi produk aktif',
            icon: <Tag className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Dengan Gambar',
            value: categories.filter((c) => Boolean(c.image_url)).length,
            hint: 'Siap tampil di beranda',
            icon: <ImageIcon className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Dengan Deskripsi',
            value: categories.filter((c) => Boolean(c.description)).length,
            hint: 'Memiliki keterangan lengkap',
            icon: <CheckCircle2 className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Ditampilkan',
            value: filteredCategories.length,
            hint: 'Hasil filter saat ini',
            icon: <Eye className="w-4 h-4" />,
            tone: 'butter',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Cari nama atau deskripsi kategori..."
      />

      <DataTableShell
        loading={loading}
        isEmpty={pagedCategories.length === 0}
        emptyTitle="Belum ada kategori"
        emptyDescription="Tambahkan kategori baru untuk mengelompokkan produk seller UMKM."
        emptyAction={
          <button type="button" onClick={openCreateModal} className={enterprisePrimaryButtonClass}>
            <Plus className="w-4 h-4" /> Tambah Kategori
          </button>
        }
        footer={
          <PaginationFooter
            page={page}
            totalPages={totalPages}
            totalItems={filteredCategories.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-4">Thumbnail</th>
              <th className="py-3.5 px-4">Nama Kategori</th>
              <th className="py-3.5 px-4">Deskripsi</th>
              <th className="py-3.5 px-4">Dibuat</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {pagedCategories.map((category) => (
              <tr key={category.id} className="hover:bg-[#FFFDF7] transition-colors">
                <td className="py-3.5 pl-5 pr-4">
                  {category.image_url ? (
                    <img
                      src={category.image_url}
                      alt={category.name}
                      className="w-11 h-11 object-cover rounded-xl border border-[#DDE5EA] bg-[#F8FAFC]"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-center text-[#8EA8C3]">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-bold text-[#24333C]">{category.name}</div>
                  <div className="mt-1">
                    <StatusBadge variant={category.image_url ? 'success' : 'neutral'} className="text-[10px] py-0.5">
                      {category.image_url ? 'Gambar Siap' : 'Ikon Default'}
                    </StatusBadge>
                  </div>
                </td>
                <td className="py-3.5 px-4 max-w-xs">
                  <p className="text-xs text-[#526470] line-clamp-2">
                    {category.description || 'Belum ada deskripsi kategori.'}
                  </p>
                </td>
                <td className="py-3.5 px-4 text-xs text-[#526470] whitespace-nowrap">
                  {category.created_at
                    ? new Date(category.created_at).toLocaleDateString('id-ID')
                    : '-'}
                </td>
                <td className="py-3.5 px-4 pr-5">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(category);
                        setIsViewDialogOpen(true);
                      }}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                      title="Lihat Detail"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(category)}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                      title="Edit Kategori"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(category)}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                      title="Hapus Kategori"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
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
        badge={isEditDialogOpen ? 'EDIT KATEGORI' : 'KATEGORI BARU'}
        title={isEditDialogOpen ? 'Perbarui Kategori Produk' : 'Tambah Kategori Produk'}
        subtitle="Kategori tampil di filter pencarian Storefront dan form unggah produk Seller."
        onPrimary={isEditDialogOpen ? handleUpdateCategory : handleCreateCategory}
        primaryLabel={isEditDialogOpen ? 'Simpan Perubahan' : 'Buat Kategori'}
        primaryLoading={uploading}
      >
        <div>
          <label className={enterpriseLabelClass} htmlFor="cat-name">
            Nama Kategori
          </label>
          <input
            id="cat-name"
            className={enterpriseInputClass}
            placeholder="Contoh: Kopi Nusantara"
            value={formState.name}
            onChange={(e) => setFormState((p) => ({ ...p, name: e.target.value }))}
            required
          />
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="cat-desc">
            Deskripsi Singkat
          </label>
          <textarea
            id="cat-desc"
            rows={3}
            className={enterpriseInputClass}
            placeholder="Jelaskan jenis produk dalam kategori ini..."
            value={formState.description}
            onChange={(e) => setFormState((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        <div>
          <label className={enterpriseLabelClass} htmlFor="cat-image">
            Gambar Kategori
          </label>
          <input
            id="cat-image"
            type="file"
            accept="image/*"
            className={enterpriseInputClass}
            onChange={(e) => handleImagePick(e.target.files?.[0] || null)}
          />
          {formState.previewUrl ? (
            <img
              src={formState.previewUrl}
              alt="Preview kategori"
              className="mt-3 w-28 h-28 object-cover rounded-xl border border-[#DDE5EA]"
            />
          ) : null}
        </div>
      </CrudModal>

      {/* Detail Modal */}
      <CrudModal
        open={isViewDialogOpen && Boolean(selectedCategory)}
        onClose={() => setIsViewDialogOpen(false)}
        badge="DETAIL KATEGORI"
        title={selectedCategory?.name || 'Detail Kategori'}
        subtitle={`ID Kategori: ${selectedCategory?.id || '-'}`}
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
        {selectedCategory ? (
          <div className="space-y-4">
            {selectedCategory.image_url ? (
              <img
                src={selectedCategory.image_url}
                alt={selectedCategory.name}
                className="w-28 h-28 object-cover rounded-xl border border-[#DDE5EA]"
              />
            ) : null}
            <div>
              <span className={enterpriseLabelClass}>Deskripsi</span>
              <p className="text-sm text-[#24333C] p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
                {selectedCategory.description || 'Tidak ada deskripsi'}
              </p>
            </div>
          </div>
        ) : null}
      </CrudModal>

      {/* Delete Modal */}
      <CrudModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        badge="HAPUS KATEGORI"
        title={`Hapus kategori "${deleteTarget?.name}"?`}
        subtitle="Produk yang memakai kategori ini mungkin perlu diklasifikasikan ulang."
        onPrimary={handleDeleteCategory}
        primaryLabel="Hapus Kategori"
        primaryVariant="danger"
        primaryLoading={uploading}
      >
        <p className="text-sm text-[#526470]">
          Tindakan ini akan menghapus kategori secara permanen dari katalog platform.
        </p>
      </CrudModal>
    </div>
  );
}
