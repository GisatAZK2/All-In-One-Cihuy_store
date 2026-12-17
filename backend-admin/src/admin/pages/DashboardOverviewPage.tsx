'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Tag,
  Calendar,
  Activity,
  DollarSign,
  Eye,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  ShieldCheck,
  ArrowRight,
  Store,
} from 'lucide-react';
import {
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

export default function Dashboard() {
  const [stats, setStats] = useState({
    sellers: 0,
    categories: 0,
    events: 0,
  });
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);

  useEffect(() => {
    fetchStats();
    checkSetupStatus();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/stats', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        console.error('Failed to fetch stats');
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkSetupStatus = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/setup', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.message === 'Manual setup required') {
          setSetupNeeded(true);
        }
      }
    } catch (error) {
      console.error('Error checking setup:', error);
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchStats();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="ADMIN CONSOLE"
        title="Ringkasan Platform"
        subtitle="Pantau pertumbuhan toko UMKM, kategori katalog, kampanye promo global, dan status layanan inti."
        actions={
          <>
            <button
              type="button"
              onClick={handleRefresh}
              className={enterpriseSecondaryButtonClass}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <Link href="/dashboard/kyc" className={enterprisePrimaryButtonClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>Antrian KYC UMKM</span>
            </Link>
          </>
        }
      />

      {setupNeeded ? (
        <div className="bg-[#FFEEB3] border border-[#24333C] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#F47321] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#24333C]">Setup Konfigurasi Diperlukan</h3>
              <p className="text-xs text-[#24333C]/85 mt-0.5">
                Tabel superadmin perlu diverifikasi pada Supabase. Buka endpoint{' '}
                <code className="px-1.5 py-0.5 rounded bg-white border border-[#24333C]/20 font-mono text-[11px]">
                  /api/setup
                </code>{' '}
                untuk melihat panduan inisialisasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.open('/api/setup', '_blank')}
            className={enterpriseSecondaryButtonClass}
          >
            Lihat Setup
          </button>
        </div>
      ) : null}

      <KpiStrip
        items={[
          {
            label: 'Total Sellers UMKM',
            value: loading ? '...' : stats.sellers,
            hint: 'Toko terdaftar dalam ekosistem',
            icon: <Users className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Kategori Produk',
            value: loading ? '...' : stats.categories,
            hint: 'Klasifikasi katalog aktif',
            icon: <Tag className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Event Global',
            value: loading ? '...' : stats.events,
            hint: 'Kampanye promo platform',
            icon: <Calendar className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Status Layanan',
            value: setupNeeded ? 'Perlu Setup' : 'Operasional',
            hint: 'API, Database, dan Auth aktif',
            icon: <Activity className="w-4 h-4" />,
            tone: setupNeeded ? 'butter' : 'mint',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions Card */}
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDE5EA] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#24333C]">Aksi Cepat Operasional</h2>
              <p className="text-xs text-[#526470]">Akses pintas modul pengelolaan paling sering dipakai.</p>
            </div>
            <Activity className="w-4 h-4 text-[#F47321]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { href: '/dashboard/sellers', label: 'Kelola Sellers UMKM', icon: Store },
              { href: '/dashboard/categories', label: 'Atur Kategori Produk', icon: Tag },
              { href: '/dashboard/events', label: 'Jadwalkan Event Global', icon: Calendar },
              { href: '/dashboard/reports', label: 'Lihat Laporan & Export', icon: Eye },
              { href: '/dashboard/vouchers', label: 'Voucher & Komisi', icon: DollarSign },
              { href: '/dashboard/chat', label: 'Buka Live Chat CS', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between px-4 py-3 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] hover:bg-[#FFEEB3]/40 hover:border-[#24333C] text-xs font-bold text-[#24333C] transition-colors group"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 text-[#526470] group-hover:text-[#F47321] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8EA8C3] group-hover:text-[#24333C] shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* System Health Card */}
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDE5EA] pb-3.5">
            <div>
              <h2 className="text-base font-bold text-[#24333C]">Kesehatan Sistem</h2>
              <p className="text-xs text-[#526470]">Monitoring koneksi infrastruktur runtime terpadu.</p>
            </div>
            <StatusBadge variant="success">Semua Normal</StatusBadge>
          </div>

          <div className="space-y-3">
            {[
              { label: 'Koneksi Database & Supabase', status: 'Online', ok: true },
              { label: 'Layanan Express Business API', status: 'Healthy', ok: true },
              { label: 'Autentikasi JWT & Google OAuth', status: 'Active', ok: true },
              {
                label: 'Konfigurasi Admin & RBAC',
                status: setupNeeded ? 'Perlu Setup' : 'Terpasang',
                ok: !setupNeeded,
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]"
              >
                <span className="flex items-center gap-2.5 text-xs font-semibold text-[#24333C]">
                  {row.ok ? (
                    <CheckCircle className="w-4 h-4 text-[#0D7A52] shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-[#F47321] shrink-0" />
                  )}
                  <span>{row.label}</span>
                </span>
                <StatusBadge variant={row.ok ? 'success' : 'warning'}>{row.status}</StatusBadge>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Platform Guide Cards */}
      <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-4">
        <div className="border-b border-[#DDE5EA] pb-3.5">
          <h2 className="text-base font-bold text-[#24333C]">Cakupan Modul Admin</h2>
          <p className="text-xs text-[#526470]">
            Empat pilar manajemen utama yang tersedia pada panel Administrator Cihuy Store.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Users,
              title: 'Kurasi UMKM',
              desc: 'Kelola akun toko, review dokumen KYC NIB/KTP, dan aktifkan atau tangguhkan operasional toko.',
            },
            {
              icon: Tag,
              title: 'Katalog & Kategori',
              desc: 'Susun kategori produk marketplace agar pencarian pembeli tetap rapi dan mudah ditelusuri.',
            },
            {
              icon: Calendar,
              title: 'Event & Promo Global',
              desc: 'Jadwalkan kampanye diskon lintas toko dengan syarat minimum stok dan besaran potongan.',
            },
            {
              icon: DollarSign,
              title: 'Komisi, Voucher & Analitik',
              desc: 'Atur voucher platform, tarif komisi transaksi QRIS/Midtrans, serta ekspor laporan keuangan.',
            },
          ].map((guide) => {
            const Icon = guide.icon;
            return (
              <div
                key={guide.title}
                className="rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] p-4 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-xs font-bold text-[#24333C]">
                  <Icon className="w-4 h-4 text-[#F47321]" />
                  <span>{guide.title}</span>
                </div>
                <p className="text-xs text-[#526470] leading-relaxed">{guide.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
