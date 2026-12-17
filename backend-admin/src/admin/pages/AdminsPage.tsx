'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Edit, Trash2, Eye, RefreshCw, Shield, Crown, User } from 'lucide-react';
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
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
  enterpriseSelectClass,
} from '@/components/ui/enterprise-kit';
import PasswordInput from '@/components/PasswordInput';

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleTab, setRoleTab] = useState<'all' | 'superadmin' | 'admin' | 'visitor'>('all');

  const [selectedAdmin, setSelectedAdmin] = useState<any>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const [formState, setFormState] = useState({
    username: '',
    email: '',
    password: '',
    role: 'admin',
  });

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/admins', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAdmins(Array.isArray(data) ? data : []);
      } else {
        toast.error('Gagal memuat daftar admin');
      }
    } catch (error) {
      toast.error('Terjadi kesalahan saat memuat admin');
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = () => {
    setFormState({ username: '', email: '', password: '', role: 'admin' });
    setIsCreateDialogOpen(true);
  };

  const openEditModal = (admin: any) => {
    setSelectedAdmin(admin);
    setFormState({
      username: admin.username || '',
      email: admin.email || '',
      password: '',
      role: admin.role || 'admin',
    });
    setIsEditDialogOpen(true);
  };

  const handleCreateAdmin = async () => {
    if (!formState.username.trim() || !formState.email.trim() || !formState.password.trim()) {
      toast.error('Username, email, dan kata sandi wajib diisi');
      return;
    }
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/admins', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formState),
      });

      if (response.ok) {
        toast.success('Admin baru berhasil dibuat');
        setIsCreateDialogOpen(false);
        fetchAdmins();
      } else {
        const err = await response.json();
        toast.error(err.error || 'Gagal membuat admin');
      }
    } catch {
      toast.error('Terjadi kesalahan saat membuat admin');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateAdmin = async () => {
    if (!selectedAdmin) return;
    try {
      setSaving(true);
      const adminData: Record<string, any> = {
        username: formState.username,
        email: formState.email,
        role: formState.role,
      };
      if (formState.password) {
        adminData.password = formState.password;
      }

      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/admins/${selectedAdmin.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(adminData),
      });

      if (response.ok) {
        toast.success('Data admin berhasil diperbarui');
        setIsEditDialogOpen(false);
        setSelectedAdmin(null);
        fetchAdmins();
      } else {
        const err = await response.json();
        toast.error(err.error || 'Gagal memperbarui admin');
      }
    } catch {
      toast.error('Terjadi kesalahan saat memperbarui admin');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAdmin = async () => {
    if (!deleteTarget) return;
    try {
      setSaving(true);
      const token = localStorage.getItem('admin_token');
      const response = await fetch(`/api/admins/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast.success('Admin berhasil dihapus');
        setDeleteTarget(null);
        fetchAdmins();
      } else {
        toast.error('Gagal menghapus admin');
      }
    } catch {
      toast.error('Terjadi kesalahan saat menghapus admin');
    } finally {
      setSaving(false);
    }
  };

  const filteredAdmins = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return admins.filter((admin) => {
      const matchQuery =
        admin.username?.toLowerCase().includes(q) ||
        admin.email?.toLowerCase().includes(q) ||
        admin.role?.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (roleTab !== 'all' && admin.role !== roleTab) return false;
      return true;
    });
  }, [admins, searchTerm, roleTab]);

  return (
    <div className="space-y-6">
      <PageHeader
        badge="DUKUNGAN & SISTEM"
        title="Kelola Admin & Hak Akses"
        subtitle="Atur akun administrator ekosistem, peran akses (Superadmin/Admin/Visitor), dan keamanan login."
        actions={
          <>
            <button
              type="button"
              onClick={fetchAdmins}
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
              <span>Tambah Admin</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Akun Admin',
            value: admins.length,
            hint: 'Pengelola console aktif',
            icon: <Shield className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Superadmin',
            value: admins.filter((a) => a.role === 'superadmin').length,
            hint: 'Akses penuh sistem',
            icon: <Crown className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Admin Operasional',
            value: admins.filter((a) => a.role === 'admin').length,
            hint: 'Kurasi & dukungan CS',
            icon: <Shield className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Visitor / Auditor',
            value: admins.filter((a) => a.role === 'visitor').length,
            hint: 'Akses baca laporan',
            icon: <User className="w-4 h-4" />,
            tone: 'neutral',
          },
        ]}
      />

      <DataToolbar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Cari username atau email admin..."
        activeTab={roleTab}
        onTabChange={(k) => setRoleTab(k as any)}
        tabs={[
          { key: 'all', label: 'Semua', count: admins.length },
          {
            key: 'superadmin',
            label: 'Superadmin',
            count: admins.filter((a) => a.role === 'superadmin').length,
          },
          {
            key: 'admin',
            label: 'Admin',
            count: admins.filter((a) => a.role === 'admin').length,
          },
          {
            key: 'visitor',
            label: 'Visitor',
            count: admins.filter((a) => a.role === 'visitor').length,
          },
        ]}
      />

      <DataTableShell
        loading={loading}
        isEmpty={filteredAdmins.length === 0}
        emptyTitle="Belum ada admin ditemukan"
        emptyDescription="Tambahkan administrator baru untuk membantu pengelolaan marketplace."
        emptyAction={
          <button type="button" onClick={openCreateModal} className={enterprisePrimaryButtonClass}>
            <Plus className="w-4 h-4" /> Tambah Admin
          </button>
        }
      >
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#DDE5EA] text-[11px] font-bold uppercase tracking-wider text-[#526470]">
              <th className="py-3.5 pl-5 pr-4">Username</th>
              <th className="py-3.5 px-4">Email</th>
              <th className="py-3.5 px-4">Peran (Role)</th>
              <th className="py-3.5 px-4">Dibuat</th>
              <th className="py-3.5 px-4 text-right pr-5">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DDE5EA] text-sm">
            {filteredAdmins.map((admin) => (
              <tr key={admin.id} className="hover:bg-[#FFFDF7]">
                <td className="py-3.5 pl-5 pr-4 font-bold text-[#24333C]">{admin.username}</td>
                <td className="py-3.5 px-4 text-xs text-[#526470]">{admin.email}</td>
                <td className="py-3.5 px-4">
                  <StatusBadge
                    variant={
                      admin.role === 'superadmin'
                        ? 'danger'
                        : admin.role === 'admin'
                          ? 'info'
                          : 'neutral'
                    }
                  >
                    {admin.role}
                  </StatusBadge>
                </td>
                <td className="py-3.5 px-4 text-xs text-[#526470]">
                  {admin.created_at
                    ? new Date(admin.created_at).toLocaleDateString('id-ID')
                    : '-'}
                </td>
                <td className="py-3.5 px-4 pr-5">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAdmin(admin);
                        setIsViewDialogOpen(true);
                      }}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                      title="Lihat Detail"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(admin)}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#24333C] inline-flex items-center justify-center text-[#526470] hover:text-[#24333C] cursor-pointer"
                      title="Edit Admin"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(admin)}
                      className="h-8 w-8 rounded-lg border border-[#DDE5EA] bg-white hover:border-[#C82828] inline-flex items-center justify-center text-[#526470] hover:text-[#C82828] cursor-pointer"
                      title="Hapus Admin"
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

      <CrudModal
        open={isCreateDialogOpen || isEditDialogOpen}
        onClose={() => {
          setIsCreateDialogOpen(false);
          setIsEditDialogOpen(false);
        }}
        badge={isEditDialogOpen ? 'EDIT ADMIN' : 'ADMIN BARU'}
        title={isEditDialogOpen ? 'Perbarui Akun Administrator' : 'Tambah Administrator'}
        onPrimary={isEditDialogOpen ? handleUpdateAdmin : handleCreateAdmin}
        primaryLabel={isEditDialogOpen ? 'Simpan Perubahan' : 'Buat Akun'}
        primaryLoading={saving}
      >
        <div>
          <label className={enterpriseLabelClass} htmlFor="adm-username">
            Username
          </label>
          <input
            id="adm-username"
            className={enterpriseInputClass}
            value={formState.username}
            onChange={(e) => setFormState((p) => ({ ...p, username: e.target.value }))}
            required
          />
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="adm-email">
            Email
          </label>
          <input
            id="adm-email"
            type="email"
            className={enterpriseInputClass}
            value={formState.email}
            onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
            required
          />
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="adm-role">
            Peran Akses
          </label>
          <select
            id="adm-role"
            className={enterpriseSelectClass}
            value={formState.role}
            onChange={(e) => setFormState((p) => ({ ...p, role: e.target.value }))}
          >
            <option value="superadmin">Superadmin</option>
            <option value="admin">Admin</option>
            <option value="visitor">Visitor</option>
          </select>
        </div>
        <div>
          <label className={enterpriseLabelClass} htmlFor="adm-pass">
            {isEditDialogOpen ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi'}
          </label>
          <PasswordInput
            id="adm-pass"
            className={enterpriseInputClass}
            placeholder={isEditDialogOpen ? 'Kosongkan bila tidak ingin mengubah' : 'Minimal 8 karakter'}
            value={formState.password}
            onChange={(e) => setFormState((p) => ({ ...p, password: e.target.value }))}
          />
        </div>
      </CrudModal>

      <CrudModal
        open={isViewDialogOpen && Boolean(selectedAdmin)}
        onClose={() => setIsViewDialogOpen(false)}
        badge="DETAIL ADMIN"
        title={selectedAdmin?.username || 'Detail Admin'}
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
        {selectedAdmin ? (
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[#526470]">Email</div>
              <div className="font-bold text-[#24333C] mt-1">{selectedAdmin.email}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[#526470]">Role</div>
              <div className="font-bold text-[#24333C] mt-1 uppercase">{selectedAdmin.role}</div>
            </div>
          </div>
        ) : null}
      </CrudModal>

      <CrudModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        badge="HAPUS ADMIN"
        title={`Hapus akun "${deleteTarget?.username}"?`}
        onPrimary={handleDeleteAdmin}
        primaryLabel="Hapus Admin"
        primaryVariant="danger"
        primaryLoading={saving}
      >
        <p className="text-sm text-[#526470]">
          Akun administrator yang dihapus tidak akan lagi dapat mengakses panel ini.
        </p>
      </CrudModal>
    </div>
  );
}
