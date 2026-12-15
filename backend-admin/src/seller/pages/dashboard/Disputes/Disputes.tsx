import React, { useEffect, useRef, useState } from 'react';
import { Scale, Send, RefreshCw, AlertTriangle } from 'lucide-react';
import { showSuccess, showError } from '../../../ui/SwetAlert';

const APP_URL = process.env.NEXT_PUBLIC_API_URL || '';
const API_KEY = process.env.NEXT_PUBLIC_API_KEY || '';

function sellerHeaders() {
  const token = localStorage.getItem('seller_token') || localStorage.getItem('token') || '';
  return {
    'x-api-key': API_KEY,
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export default function SellerDisputes() {
  const [disputes, setDisputes] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<'accept_full_refund' | 'propose_partial_refund' | 'reject_and_appeal'>(
    'reject_and_appeal'
  );
  const [sellerResponse, setSellerResponse] = useState('');
  const [proposedAmount, setProposedAmount] = useState('');
  const [chatText, setChatText] = useState('');
  const wsRef = useRef<WebSocket | null>(null);

  const loadList = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${APP_URL}/seller/V1/disputes`, {
        headers: sellerHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      setDisputes(Array.isArray(data?.disputes) ? data.disputes : []);
    } catch {
      showError('Gagal memuat daftar dispute toko');
    } finally {
      setLoading(false);
    }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await fetch(`${APP_URL}/seller/V1/disputes/${id}`, {
        headers: sellerHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (data?.dispute) setSelected(data.dispute);
    } catch {
      showError('Gagal membuka detail dispute');
    }
  };

  useEffect(() => {
    loadList();
  }, []);

  useEffect(() => {
    if (!selected?.id) return;
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const token = encodeURIComponent(localStorage.getItem('seller_token') || localStorage.getItem('token') || '');
    const ws = new WebSocket(`${proto}://${window.location.host}/ws-dispute?dispute_id=${selected.id}&role=seller&token=${token}`);
    wsRef.current = ws;
    ws.onmessage = (e) => {
      try {
        const p = JSON.parse(e.data);
        if (p.action === 'new_dispute_message' && p.dispute_id === selected.id) {
          setSelected((prev: any) =>
            prev
              ? {
                  ...prev,
                  messages: [...(prev.messages || []).filter((m: any) => m.id !== p.message.id), p.message],
                }
              : prev
          );
        } else if (p.action === 'dispute_updated' && p.dispute?.id === selected.id) {
          openDetail(selected.id);
          loadList();
        }
      } catch {
        // ignore
      }
    };
    return () => ws.close();
  }, [selected?.id]);

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected?.id || !sellerResponse.trim()) {
      showError('Tanggapan wajib diisi');
      return;
    }
    try {
      const res = await fetch(`${APP_URL}/seller/V1/disputes/${selected.id}/respond`, {
        method: 'POST',
        headers: sellerHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          decision,
          seller_response: sellerResponse.trim(),
          proposed_refund_amount: decision === 'propose_partial_refund' ? Number(proposedAmount || 0) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengirim respon');
      showSuccess('Tanggapan dispute berhasil dikirim');
      setSellerResponse('');
      await openDetail(selected.id);
      await loadList();
    } catch (err: any) {
      showError(err.message);
    }
  };

  const handleSendChat = async () => {
    if (!selected?.id || !chatText.trim()) return;
    const res = await fetch(`${APP_URL}/seller/V1/disputes/${selected.id}/messages`, {
      method: 'POST',
      headers: sellerHeaders(),
      credentials: 'include',
      body: JSON.stringify({ body: chatText.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setChatText('');
      if (data?.message) {
        setSelected((prev: any) => ({
          ...prev,
          messages: [...(prev.messages || []).filter((m: any) => m.id !== data.message.id), data.message],
        }));
      }
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-[#24333C] flex items-center gap-2">
            <Scale className="h-6 w-6 text-[#F47321]" /> Pusat Resolusi Dispute Seller
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Tanggapi komplain pembeli, usulkan solusi atau banding ke Admin Mediator (dana escrow dibekukan selama proses).
          </p>
        </div>
        <button
          onClick={loadList}
          className="inline-flex items-center px-3 py-2 rounded-lg border text-sm font-medium hover:bg-gray-50"
        >
          <RefreshCw className="h-4 w-4 mr-1.5" /> Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 p-4 space-y-3">
          <h2 className="font-semibold text-[#24333C]">Komplain Masuk ({disputes.length})</h2>
          {loading ? (
            <p className="text-sm text-gray-500">Memuat komplain...</p>
          ) : !disputes.length ? (
            <p className="text-sm text-gray-500 py-8 text-center">Tidak ada komplain atau dispute saat ini.</p>
          ) : (
            disputes.map((d) => (
              <button
                key={d.id}
                onClick={() => openDetail(d.id)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${
                  selected?.id === d.id ? 'border-[#F47321] bg-[#FFEEB3]/30' : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex justify-between items-center text-sm font-semibold">
                  <span>Order #{String(d.order_id || '').slice(0, 8)}</span>
                  <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-800">{d.status}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Kategori: {d.reason_category}</p>
                <p className="text-xs text-gray-700 line-clamp-2 mt-1">{d.description}</p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          {!selected ? (
            <div className="py-20 text-center text-sm text-gray-500">
              Pilih kasus komplain di panel kiri untuk merespon atau berdiskusi dengan Pembeli & Admin Mediator.
            </div>
          ) : (
            <>
              <div className="p-3 rounded-lg bg-[#FFFDF7] border border-[#FFEEB3] flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-[#24333C]">
                    Order #{String(selected.order_id || '').slice(0, 8)} (Total Rp{' '}
                    {Number(selected.order?.total_price || 0).toLocaleString('id-ID')})
                  </p>
                  <p className="text-xs text-gray-600">{selected.description}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                  {selected.status}
                </span>
              </div>

              <div className="border rounded-lg p-3 bg-gray-50 h-60 overflow-y-auto space-y-2">
                {(selected.messages || []).map((m: any) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-lg text-xs ${
                      m.sender_role === 'seller'
                        ? 'bg-[#24333C] text-white ml-8'
                        : m.sender_role === 'system'
                          ? 'bg-amber-50 border border-amber-200 text-amber-900 text-center'
                          : 'bg-white border text-[#24333C] mr-8'
                    }`}
                  >
                    <div className="font-bold uppercase text-[10px] opacity-75 mb-0.5">{m.sender_role}</div>
                    <div>{m.body}</div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  placeholder="Balas di ruang mediasi 3-pihak..."
                  className="flex-1 rounded-lg border px-3 py-2 text-sm"
                />
                <button
                  onClick={handleSendChat}
                  className="px-4 py-2 rounded-lg bg-[#24333C] text-white text-sm font-medium inline-flex items-center"
                >
                  <Send className="h-4 w-4 mr-1" /> Kirim
                </button>
              </div>

              {!String(selected.status).startsWith('resolved_') && (
                <form onSubmit={handleSubmitDecision} className="border-t pt-4 space-y-3">
                  <h3 className="text-sm font-semibold flex items-center gap-1.5 text-[#24333C]">
                    <AlertTriangle className="h-4 w-4 text-[#F47321]" /> Kirim Respon Resmi Seller
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      { id: 'reject_and_appeal', label: 'Banding ke Admin' },
                      { id: 'propose_partial_refund', label: 'Tawarkan Refund Sebagian' },
                      { id: 'accept_full_refund', label: 'Setujui Refund Penuh' },
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setDecision(opt.id as any)}
                        className={`p-2 rounded-lg border text-xs font-medium ${
                          decision === opt.id ? 'border-[#F47321] bg-[#FFEEB3]/40 text-[#24333C]' : 'border-gray-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {decision === 'propose_partial_refund' && (
                    <input
                      type="number"
                      value={proposedAmount}
                      onChange={(e) => setProposedAmount(e.target.value)}
                      placeholder="Nominal usulan refund sebagian (Rp)"
                      className="w-full rounded-lg border px-3 py-2 text-sm"
                    />
                  )}
                  <textarea
                    rows={2}
                    value={sellerResponse}
                    onChange={(e) => setSellerResponse(e.target.value)}
                    placeholder="Jelaskan kronologi atau pembelaan toko Anda..."
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#F47321] hover:bg-[#d96116] text-white text-sm font-semibold"
                  >
                    Kirim Respon & Bukti
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

