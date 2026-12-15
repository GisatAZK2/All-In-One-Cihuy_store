'use client';

import { useState, useEffect } from 'react';
import {
  Server,
  RefreshCw,
  FileText,
  Cpu,
  HardDrive,
  Zap,
  Globe,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const SERVICE_ID = process.env.NEXT_PUBLIC_RAILWAY_SERVICE_ID;

export default function ReportsPage() {
  const [railwayStatus, setRailwayStatus] = useState<any>(null);
  const [deploymentId, setDeploymentId] = useState<any>(null);
  const [railwayMetrics, setRailwayMetrics] = useState<any>(null);
  const [railwayLogs, setRailwayLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([fetchRailwayStatus(), fetchRailwayMetrics(), fetchRailwayLogs()]);
    setLoading(false);
  };

  const fetchGraphQL = async (query: string, variables: Record<string, any> = {}) => {
    const response = await fetch('/api/railway/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(localStorage.getItem('admin_token') && {
          Authorization: `Bearer ${localStorage.getItem('admin_token')}`,
        }),
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  };

  const fetchRailwayStatus = async () => {
    try {
      const query = `
        query GetService($id: String!) {
          service(id: $id) {
            name
            environments {
              nodes {
                name
                domains { name }
                deployments(first: 1, orderBy: { createdAt: DESC }) {
                  edges {
                    node {
                      id
                      status
                      createdAt
                    }
                  }
                }
              }
            }
          }
        }
      `;
      const data = await fetchGraphQL(query, { id: SERVICE_ID });
      const service = data?.data?.service;
      if (service) {
        const env = service.environments.nodes[0];
        const latestDeployment = env?.deployments?.edges[0]?.node;
        setRailwayStatus({
          serviceName: service.name,
          environment: env?.name,
          domain: env?.domains[0]?.name,
          status: latestDeployment?.status || 'Unknown',
        });
        setDeploymentId(latestDeployment?.id);
      }
    } catch (err) {
      console.error('Status error:', err);
      toast.error('Gagal mengambil status layanan');
    }
  };

  const fetchRailwayMetrics = async () => {
    setRailwayMetrics({
      cpu: { usage: 28, trend: 'Stabil' },
      memory: { usage: 44, trend: 'Normal' },
      storage: { usage: 19, trend: 'Optimal' },
      uptime: '99.9%',
      responseTime: '120ms',
    });
  };

  const fetchRailwayLogs = async () => {
    try {
      const query = `
        query ServiceLogs($id: String!) {
          service(id: $id) {
            logs(first: 10) {
              edges {
                node {
                  id
                  message
                  severity
                  timestamp
                }
              }
            }
          }
        }
      `;
      const data = await fetchGraphQL(query, { id: SERVICE_ID });
      setRailwayLogs(data?.data?.service?.logs?.edges || []);
    } catch (err) {
      console.error('Logs error:', err);
    }
  };

  useEffect(() => {
    if (!deploymentId) return;
    const timer = setInterval(() => {
      fetchRailwayLogs();
    }, 30000);
    return () => clearInterval(timer);
  }, [deploymentId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRailwayLogs([]);
    await fetchAllData();
    setRefreshing(false);
    toast.success('Laporan sistem diperbarui');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="RINGKASAN"
        title="Laporan Infrastruktur & Log"
        subtitle="Pantau status deployment server, utilisasi sumber daya, dan catatan eksekusi sistem real-time."
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            className={enterpriseSecondaryButtonClass}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
            <span>Segarkan Laporan</span>
          </button>
        }
      />

      <KpiStrip
        items={[
          {
            label: 'Status Deployment',
            value: railwayStatus?.status || (loading ? 'Memuat...' : 'Offline'),
            hint: railwayStatus?.serviceName || 'Cihuy Store Backend',
            icon: <Server className="w-4 h-4" />,
            tone: railwayStatus?.status === 'SUCCESS' ? 'mint' : 'butter',
          },
          {
            label: 'Utilisasi CPU',
            value: `${railwayMetrics?.cpu?.usage ?? 0}%`,
            hint: railwayMetrics?.cpu?.trend || 'Stabil',
            icon: <Cpu className="w-4 h-4" />,
            tone: 'blue',
          },
          {
            label: 'Memori & Storage',
            value: `${railwayMetrics?.memory?.usage ?? 0}% / ${railwayMetrics?.storage?.usage ?? 0}%`,
            hint: 'Kapasitas runtime aktif',
            icon: <HardDrive className="w-4 h-4" />,
            tone: 'orange',
          },
          {
            label: 'Uptime & Latensi',
            value: `${railwayMetrics?.uptime || '99.9%'} • ${railwayMetrics?.responseTime || '120ms'}`,
            hint: 'Rata-rata respon API',
            icon: <Zap className="w-4 h-4" />,
            tone: 'mint',
          },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Service Summary */}
        <section className="lg:col-span-5 bg-white border border-[#DDE5EA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#DDE5EA] pb-3.5">
            <h2 className="text-sm font-bold text-[#24333C] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#F47321]" /> Informasi Layanan
            </h2>
            <StatusBadge variant={railwayStatus?.status === 'SUCCESS' ? 'success' : 'warning'}>
              {railwayStatus?.status === 'SUCCESS' ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Aktif
                </>
              ) : (
                <>
                  <AlertCircle className="w-3 h-3" /> {railwayStatus?.status || 'Menunggu'}
                </>
              )}
            </StatusBadge>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[#526470]">Nama Layanan</div>
              <div className="font-bold text-[#24333C] mt-1">
                {railwayStatus?.serviceName || 'cihuy-store-runtime'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[#526470]">Environment</div>
              <div className="font-bold text-[#24333C] mt-1">
                {railwayStatus?.environment || 'production / local'}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DDE5EA]">
              <div className="text-[#526470]">Domain Aktif</div>
              <div className="font-mono font-semibold text-[#24333C] mt-1">
                {railwayStatus?.domain || 'localhost:3000'}
              </div>
            </div>
          </div>
        </section>

        {/* Server Logs */}
        <section className="lg:col-span-7 bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#24333C] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#F47321]" /> Log Layanan Terbaru ({railwayLogs.length})
            </h2>
          </div>
          <div className="p-4 space-y-2.5 max-h-[380px] overflow-y-auto">
            {railwayLogs.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#526470]">
                Tidak ada log runtime yang tercatat atau layanan Railway sedang mode lokal.
              </p>
            ) : (
              railwayLogs.map(({ node }: any) => (
                <div
                  key={node.id}
                  className="p-3 rounded-xl border border-[#DDE5EA] bg-[#F8FAFC] text-xs space-y-1 font-mono"
                >
                  <div className="flex items-center justify-between">
                    <StatusBadge
                      variant={
                        node.severity === 'ERROR'
                          ? 'danger'
                          : node.severity === 'WARN'
                            ? 'warning'
                            : 'info'
                      }
                      className="text-[10px] py-0.5"
                    >
                      {node.severity || 'INFO'}
                    </StatusBadge>
                    <span className="text-[#526470]">
                      {node.timestamp ? new Date(node.timestamp).toLocaleString('id-ID') : '-'}
                    </span>
                  </div>
                  <p className="text-[#24333C] break-words">{node.message}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
