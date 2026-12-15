'use client';

import { useEffect, useState } from 'react';
import { Bell, History, CheckCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import {
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [lRes, nRes] = await Promise.all([
        fetch('/api/audit-logs', { headers: authHeaders(), credentials: 'include' }),
        fetch('/api/notifications', { headers: authHeaders(), credentials: 'include' }),
      ]);
      if (lRes.ok) setLogs(await lRes.json());
      if (nRes.ok) setNotifications(await nRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const markAllRead = async () => {
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
    });
    if (res.ok) {
      toast.success('Semua notifikasi ditandai terbaca');
      fetchData();
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="DUKUNGAN & SISTEM"
        title="Audit Log & Notifikasi Sistem"
        subtitle="Jejak permanen seluruh tindakan moderasi, verifikasi KYC UMKM, serta notifikasi peringatan sistem."
        actions={
          <>
            <button
              type="button"
              onClick={fetchData}
              className={enterpriseSecondaryButtonClass}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={markAllRead}
              className={enterprisePrimaryButtonClass}
            >
              <CheckCheck className="w-4 h-4" />
              <span>Tandai Semua Terbaca</span>
            </button>
          </>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Total Audit Trail',
            value: logs.length,
            hint: 'Aksi admin tercatat',
            icon: <History className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Total Notifikasi',
            value: notifications.length,
            hint: 'Pesan peristiwa sistem',
            icon: <Bell className="w-4 h-4" />,
            tone: 'mint',
          },
          {
            label: 'Belum Dibaca',
            value: unreadCount,
            hint: 'Notifikasi memerlukan perhatian',
            icon: <Bell className="w-4 h-4" />,
            tone: unreadCount > 0 ? 'orange' : 'neutral',
          },
          {
            label: 'Sudah Dibaca',
            value: notifications.length - unreadCount,
            hint: 'Telah ditinjau administrator',
            icon: <CheckCheck className="w-4 h-4" />,
            tone: 'neutral',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#24333C] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#F47321]" /> Notifikasi Sistem ({notifications.length})
            </h2>
          </div>
          <div className="p-4 space-y-2.5 max-h-[540px] overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#526470]">Belum ada notifikasi sistem.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 rounded-xl border text-xs ${
                    n.is_read
                      ? 'bg-white border-[#DDE5EA] opacity-70'
                      : 'bg-[#FFFDF7] border-[#24333C]/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 font-bold text-[#24333C]">
                    <span>{n.title}</span>
                    <StatusBadge variant={n.is_read ? 'neutral' : 'butter'} className="text-[10px] py-0.5">
                      {n.category || 'system'}
                    </StatusBadge>
                  </div>
                  <p className="text-[#526470] mt-1 leading-relaxed">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#24333C] flex items-center gap-2">
              <History className="w-4 h-4 text-[#F47321]" /> Jejak Audit Admin ({logs.length})
            </h2>
          </div>
          <div className="p-4 space-y-2.5 max-h-[540px] overflow-y-auto">
            {logs.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#526470]">
                Belum ada aktivitas audit terekam.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge variant="info">{log.action}</StatusBadge>
                    <span className="text-[#526470]">
                      {log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-'}
                    </span>
                  </div>
                  <p className="text-[#24333C] font-medium">
                    Target: {log.target_type || '-'}{' '}
                    <span className="font-mono text-[#526470]">
                      ({String(log.target_id || '').slice(0, 8)})
                    </span>
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
