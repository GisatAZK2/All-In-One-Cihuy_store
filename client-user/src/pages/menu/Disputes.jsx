import React, { useEffect, useRef, useState } from 'react';
import { Scale, Send, PlusCircle } from 'lucide-react';

export default function Disputes() {
  const [disputes, setDisputes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [orders, setOrders] = useState([]);
  const [showNewForm, setShowNewForm] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [reasonCategory, setReasonCategory] = useState('damaged_item');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [chatText, setChatText] = useState('');
  const [feedback, setFeedback] = useState('');
  const wsRef = useRef(null);

  const authHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const loadDisputes = async () => {
    const res = await fetch('/disputes', { headers: authHeaders(), credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setDisputes(Array.isArray(data?.disputes) ? data.disputes : []);
    }
  };

  const openDetail = async (id) => {
    const res = await fetch(`/disputes/${id}`, { headers: authHeaders(), credentials: 'include' });
    if (res.ok) {
      const data = await res.json();
      setSelected(data.dispute || null);
    }
  };

  useEffect(() => {
    loadDisputes();
    const apiKey = import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY || '';
    fetch('/order/all', {
      headers: { ...authHeaders(), ...(apiKey ? { 'x-api-key': apiKey } : {}) },
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.orders)) setOrders(data.orders);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selected?.id) return;
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const token = encodeURIComponent(localStorage.getItem('token') || '');
    const ws = new WebSocket(`${proto}://${window.location.host}/ws-dispute?dispute_id=${selected.id}&role=buyer&token=${token}`);
    wsRef.current = ws;
    ws.onmessage = (evt) => {
      try {
        const p = JSON.parse(evt.data);
        if (p.action === 'new_dispute_message' && p.dispute_id === selected.id) {
          setSelected((prev) =>
            prev
              ? {
                  ...prev,
                  messages: [...(prev.messages || []).filter((m) => m.id !== p.message.id), p.message],
                }
              : prev
          );
        } else if (p.action === 'dispute_updated' && p.dispute?.id === selected.id) {
          openDetail(selected.id);
          loadDisputes();
        }
      } catch {
        // ignore
      }
    };
    return () => ws.close();
  }, [selected?.id]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFeedback('');
    if (!orderId || description.trim().length < 10) {
      setFeedback('Pilih pesanan dan isi kronologi minimal 10 karakter.');
      return;
    }
    const fd = new FormData();
    fd.append('order_id', orderId);
    fd.append('reason_category', reasonCategory);
    fd.append('description', description.trim());
    for (const f of files) fd.append('evidence', f);

    const res = await fetch('/disputes', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'include',
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Gagal mengajukan dispute');
      return;
    }
    setShowNewForm(false);
    setDescription('');
    setFiles([]);
    await loadDisputes();
    if (data?.dispute?.id) openDetail(data.dispute.id);
  };

  const handleSend = async () => {
    if (!selected?.id || !chatText.trim()) return;
    const res = await fetch(`/disputes/${selected.id}/messages`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ body: chatText.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setChatText('');
      if (data?.message) {
        setSelected((prev) => ({
          ...prev,
          messages: [...(prev.messages || []).filter((m) => m.id !== data.message.id), data.message],
        }));
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF7] py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-[#FFEEB3] p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#24333C] flex items-center gap-2">
              <Scale className="w-6 h-6 text-[#F47321]" /> Pusat Komplain & Mediasi Pembeli
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Ajukan komplain order bermasalah. Dana escrow dibekukan otomatis sampai ada solusi bersama Seller & Admin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm(!showNewForm)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F47321] text-white text-sm font-semibold hover:bg-[#d96116]"
          >
            <PlusCircle className="w-4 h-4" /> Ajukan Komplain Baru
          </button>
        </div>

        {showNewForm && (
          <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-sm">
            <h2 className="font-bold text-[#24333C]">Form Pengajuan Dispute & Perlindungan Escrow</h2>
            {feedback && <p className="text-xs text-red-600 font-medium">{feedback}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Pilih Pesanan</label>
                <select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="">-- Pilih Order --</option>
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.id.slice(0, 8)} — Rp {Number(o.total_price || 0).toLocaleString('id-ID')} ({o.status})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Kategori Masalah</label>
                <select
                  value={reasonCategory}
                  onChange={(e) => setReasonCategory(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                >
                  <option value="damaged_item">Barang Rusak / Cacat</option>
                  <option value="wrong_item">Barang Salah Kirim</option>
                  <option value="incomplete_order">Pesanan Kurang / Tidak Lengkap</option>
                  <option value="not_received">Pesanan Belum Diterima</option>
                  <option value="other">Lainnya</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Kronologi Komplain</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Jelaskan detail masalah produk/pengiriman..."
                  className="w-full rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Upload Foto Bukti (Opsional, maks 4)</label>
                <input type="file" accept="image/*" multiple onChange={(e) => setFiles(Array.from(e.target.files || []))} className="text-xs" />
              </div>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#24333C] text-white text-sm font-semibold">
              Kirim Komplain & Bekukan Escrow
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border p-4 space-y-2.5">
            <h2 className="font-semibold text-[#24333C]">Riwayat Dispute ({disputes.length})</h2>
            {!disputes.length ? (
              <p className="text-sm text-gray-500 py-6 text-center">Belum ada komplain yang diajukan.</p>
            ) : (
              disputes.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => openDetail(d.id)}
                  className={`w-full text-left p-3 rounded-xl border ${
                    selected?.id === d.id ? 'border-[#F47321] bg-[#FFEEB3]/35' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex justify-between text-sm font-semibold">
                    <span>Order #{String(d.order_id || '').slice(0, 8)}</span>
                    <span className="px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-800">{d.status}</span>
                  </div>
                  <p className="text-xs text-gray-600 line-clamp-2 mt-1">{d.description}</p>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border p-5 space-y-4">
            {!selected ? (
              <div className="py-16 text-center text-sm text-gray-500">
                Pilih kasus dispute untuk berdiskusi langsung dengan Seller & Admin Mediator.
              </div>
            ) : (
              <>
                <div className="border-b pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="font-bold text-[#24333C]">Ruang Mediasi Order #{String(selected.order_id || '').slice(0, 8)}</h3>
                    <p className="text-xs text-gray-500">Status Escrow: {selected.order?.escrow_status || 'frozen'}</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                    {selected.status}
                  </span>
                </div>
                <div className="h-64 overflow-y-auto bg-gray-50 rounded-xl p-3 space-y-2 border">
                  {(selected.messages || []).map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg text-xs ${
                        m.sender_role === 'buyer'
                          ? 'bg-[#24333C] text-white ml-8'
                          : m.sender_role === 'system'
                            ? 'bg-amber-50 border border-amber-200 text-amber-900 text-center'
                            : 'bg-white border text-[#24333C] mr-8'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-75 mb-0.5">{m.sender_role}</div>
                      <div>{m.body}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Kirim pesan ke ruang mediasi 3-pihak..."
                    className="flex-1 rounded-xl border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    className="px-4 py-2 rounded-xl bg-[#F47321] text-white text-sm font-semibold inline-flex items-center gap-1"
                  >
                    <Send className="w-4 h-4" /> Kirim
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

