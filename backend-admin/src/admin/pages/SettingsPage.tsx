'use client';

import { useState } from 'react';
import { Database, Shield, Bell, Server, Save, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  DataToolbar,
  PageHeader,
  StatusBadge,
  TogglePill,
  enterpriseInputClass,
  enterpriseLabelClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

export default function SettingsPage() {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'system' | 'security' | 'notifications' | 'infra'>('system');

  const [systemSettings, setSystemSettings] = useState({
    siteName: 'Cihuy Store Admin Console',
    siteDescription: 'Platform manajemen terpadu UMKM Cihuy Store',
    maintenanceMode: false,
    registrationEnabled: true,
    maxFileSize: 10,
    allowedFileTypes: 'jpg,jpeg,png,webp,pdf',
    sessionTimeout: 24,
  });

  const [notificationSettings, setNotificationSettings] = useState({
    newUserRegistration: true,
    systemAlerts: true,
    deploymentAlerts: true,
    errorAlerts: true,
  });

  const [securitySettings, setSecuritySettings] = useState({
    passwordComplexity: true,
    rateLimitEnabled: true,
    rateLimitRequests: 100,
    rateLimitWindow: 15,
    corsOrigins: '*',
  });

  const [railwayInfo, setRailwayInfo] = useState({
    publicDomain: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
    serviceId: process.env.NEXT_PUBLIC_RAILWAY_SERVICE_ID || 'local-runtime',
  });

  const handleSaveSection = async (sectionLabel: string) => {
    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 400));
      toast.success(`Pengaturan ${sectionLabel} tersimpan`);
    } finally {
      setLoading(false);
    }
  };

  const testRailwayConnection = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('/api/railway/status', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.ok) {
        toast.success('Koneksi infrastruktur & API terhubung');
      } else {
        toast.error('Endpoint status layanan belum dikonfigurasi pada mode lokal');
      }
    } catch {
      toast.error('Gagal menguji koneksi layanan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="DUKUNGAN & SISTEM"
        title="Pengaturan Platform"
        subtitle="Konfigurasi kebijakan operasional, batas unggahan, keamanan API, dan preferensi notifikasi Admin."
        actions={
          <StatusBadge variant="success">
            <CheckCircle className="w-3.5 h-3.5" /> Konfigurasi Aktif
          </StatusBadge>
        }
      />

      <DataToolbar
        activeTab={activeTab}
        onTabChange={(k) => setActiveTab(k as any)}
        tabs={[
          { key: 'system', label: 'Umum & Unggahan' },
          { key: 'security', label: 'Keamanan & Akses' },
          { key: 'notifications', label: 'Notifikasi Admin' },
          { key: 'infra', label: 'Infrastruktur & Runtime' },
        ]}
      />

      {activeTab === 'system' ? (
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#DDE5EA] pb-3.5">
            <Database className="w-4 h-4 text-[#F47321]" />
            <h2 className="text-base font-bold text-[#24333C]">Identitas &amp; Batas File</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={enterpriseLabelClass} htmlFor="sys-name">
                Nama Console
              </label>
              <input
                id="sys-name"
                className={enterpriseInputClass}
                value={systemSettings.siteName}
                onChange={(e) => setSystemSettings((p) => ({ ...p, siteName: e.target.value }))}
              />
            </div>
            <div>
              <label className={enterpriseLabelClass} htmlFor="sys-maxsize">
                Maksimum File Upload (MB)
              </label>
              <input
                id="sys-maxsize"
                type="number"
                className={enterpriseInputClass}
                value={systemSettings.maxFileSize}
                onChange={(e) =>
                  setSystemSettings((p) => ({ ...p, maxFileSize: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div>
            <label className={enterpriseLabelClass} htmlFor="sys-desc">
              Deskripsi Platform
            </label>
            <textarea
              id="sys-desc"
              rows={2}
              className={enterpriseInputClass}
              value={systemSettings.siteDescription}
              onChange={(e) =>
                setSystemSettings((p) => ({ ...p, siteDescription: e.target.value }))
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div>
                <div className="text-xs font-bold text-[#24333C]">Mode Pemeliharaan</div>
                <div className="text-[11px] text-[#526470]">Batasi transaksi saat pemeliharaan</div>
              </div>
              <TogglePill
                checked={systemSettings.maintenanceMode}
                onChange={() =>
                  setSystemSettings((p) => ({ ...p, maintenanceMode: !p.maintenanceMode }))
                }
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div>
                <div className="text-xs font-bold text-[#24333C]">Pendaftaran Seller Baru</div>
                <div className="text-[11px] text-[#526470]">Izinkan UMKM membuka toko baru</div>
              </div>
              <TogglePill
                checked={systemSettings.registrationEnabled}
                onChange={() =>
                  setSystemSettings((p) => ({ ...p, registrationEnabled: !p.registrationEnabled }))
                }
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleSaveSection('Umum')}
              disabled={loading}
              className={enterprisePrimaryButtonClass}
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan Umum</span>
            </button>
          </div>
        </section>
      ) : null}

      {activeTab === 'security' ? (
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#DDE5EA] pb-3.5">
            <Shield className="w-4 h-4 text-[#F47321]" />
            <h2 className="text-base font-bold text-[#24333C]">Kebijakan Keamanan &amp; Rate Limit</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div>
                <div className="text-xs font-bold text-[#24333C]">Kata Sandi Kuat</div>
                <div className="text-[11px] text-[#526470]">Wajib huruf besar, angka, simbol</div>
              </div>
              <TogglePill
                checked={securitySettings.passwordComplexity}
                onChange={() =>
                  setSecuritySettings((p) => ({
                    ...p,
                    passwordComplexity: !p.passwordComplexity,
                  }))
                }
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div>
                <div className="text-xs font-bold text-[#24333C]">Rate Limiting API</div>
                <div className="text-[11px] text-[#526470]">Cegah brute-force pada endpoint login</div>
              </div>
              <TogglePill
                checked={securitySettings.rateLimitEnabled}
                onChange={() =>
                  setSecuritySettings((p) => ({
                    ...p,
                    rateLimitEnabled: !p.rateLimitEnabled,
                  }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={enterpriseLabelClass} htmlFor="sec-req">
                Maksimal Permintaan / Window
              </label>
              <input
                id="sec-req"
                type="number"
                className={enterpriseInputClass}
                value={securitySettings.rateLimitRequests}
                onChange={(e) =>
                  setSecuritySettings((p) => ({ ...p, rateLimitRequests: Number(e.target.value) }))
                }
              />
            </div>
            <div>
              <label className={enterpriseLabelClass} htmlFor="sec-cors">
                CORS Allowed Origins
              </label>
              <input
                id="sec-cors"
                className={enterpriseInputClass}
                value={securitySettings.corsOrigins}
                onChange={(e) =>
                  setSecuritySettings((p) => ({ ...p, corsOrigins: e.target.value }))
                }
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSaveSection('Keamanan')}
            disabled={loading}
            className={enterprisePrimaryButtonClass}
          >
            <Save className="w-4 h-4" />
            <span>Simpan Pengaturan Keamanan</span>
          </button>
        </section>
      ) : null}

      {activeTab === 'notifications' ? (
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#DDE5EA] pb-3.5">
            <Bell className="w-4 h-4 text-[#F47321]" />
            <h2 className="text-base font-bold text-[#24333C]">Preferensi Peringatan Sistem</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                key: 'newUserRegistration',
                label: 'Pendaftaran Mitra Baru',
                desc: 'Kirim notifikasi saat ada pengajuan KYC baru',
              },
              {
                key: 'systemAlerts',
                label: 'Peringatan Sistem',
                desc: 'Pemberitahuan kesehatan server dan database',
              },
              {
                key: 'deploymentAlerts',
                label: 'Status Deployment',
                desc: 'Info pembaruan layanan produksi',
              },
              {
                key: 'errorAlerts',
                label: 'Log Kesalahan Kritis',
                desc: 'Notifikasi cepat saat API mengembalikan 5xx',
              },
            ].map((item) => {
              const checked = (notificationSettings as any)[item.key];
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]"
                >
                  <div>
                    <div className="text-xs font-bold text-[#24333C]">{item.label}</div>
                    <div className="text-[11px] text-[#526470]">{item.desc}</div>
                  </div>
                  <TogglePill
                    checked={checked}
                    onChange={() =>
                      setNotificationSettings((p: any) => ({ ...p, [item.key]: !p[item.key] }))
                    }
                  />
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleSaveSection('Notifikasi')}
            disabled={loading}
            className={enterprisePrimaryButtonClass}
          >
            <Save className="w-4 h-4" />
            <span>Simpan Preferensi</span>
          </button>
        </section>
      ) : null}

      {activeTab === 'infra' ? (
        <section className="bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#DDE5EA] pb-3.5">
            <Server className="w-4 h-4 text-[#F47321]" />
            <h2 className="text-base font-bold text-[#24333C]">Runtime &amp; Koneksi Layanan</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={enterpriseLabelClass} htmlFor="infra-domain">
                Public Endpoint URL
              </label>
              <input
                id="infra-domain"
                className={enterpriseInputClass}
                value={railwayInfo.publicDomain}
                onChange={(e) => setRailwayInfo((p) => ({ ...p, publicDomain: e.target.value }))}
              />
            </div>
            <div>
              <label className={enterpriseLabelClass} htmlFor="infra-svc">
                Service Identifier
              </label>
              <input
                id="infra-svc"
                className={enterpriseInputClass}
                value={railwayInfo.serviceId}
                onChange={(e) => setRailwayInfo((p) => ({ ...p, serviceId: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={testRailwayConnection}
              disabled={loading}
              className={enterpriseSecondaryButtonClass}
            >
              Uji Koneksi API
            </button>
            <button
              type="button"
              onClick={() => handleSaveSection('Infrastruktur')}
              disabled={loading}
              className={enterprisePrimaryButtonClass}
            >
              <Save className="w-4 h-4" />
              <span>Simpan Konfigurasi</span>
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
