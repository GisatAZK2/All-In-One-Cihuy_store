'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { MessageSquare, Send, RefreshCw } from 'lucide-react';
import {
  PageHeader,
  enterpriseInputClass,
  enterprisePrimaryButtonClass,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

export default function AdminChatPage() {
  const [chats, setChats] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}`,
  });

  const fetchChats = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/chats', { headers: authHeaders(), credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setChats(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('Gagal memuat inbox CS Admin');
    } finally {
      setLoading(false);
    }
  };

  const openChat = async (chat: any) => {
    setSelected(chat);
    try {
      const res = await fetch(`/api/chats/${chat.id}/messages`, {
        headers: authHeaders(),
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('Gagal memuat riwayat pesan');
    }
  };

  useEffect(() => {
    fetchChats();
  }, []);

  const handleSend = async () => {
    if (!selected?.id || !text.trim()) return;
    try {
      const res = await fetch(`/api/chats/${selected.id}/messages`, {
        method: 'POST',
        headers: authHeaders(),
        credentials: 'include',
        body: JSON.stringify({ body: text.trim() }),
      });
      if (res.ok) {
        const created = await res.json();
        setText('');
        setMessages((prev) => [...prev, created]);
      }
    } catch {
      toast.error('Gagal mengirim balasan CS');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="DUKUNGAN & SISTEM"
        title="Live Chat Customer Service"
        subtitle="Tangani pertanyaan pembeli dan bantuan transaksi secara langsung dari dashboard Admin."
        actions={
          <button
            type="button"
            onClick={fetchChats}
            className={enterpriseSecondaryButtonClass}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Thread List */}
        <section className="lg:col-span-4 bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC]">
            <h2 className="text-sm font-bold text-[#24333C] flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#F47321]" /> Antrian Chat ({chats.length})
            </h2>
          </div>

          <div className="p-3 space-y-2 max-h-[560px] overflow-y-auto">
            {loading ? (
              <p className="p-4 text-xs text-[#526470]">Memuat daftar chat...</p>
            ) : chats.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#526470]">
                Belum ada sesi chat CS dari pembeli.
              </p>
            ) : (
              chats.map((c) => {
                const isSelected = selected?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openChat(c)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#24333C] bg-[#FFEEB3] text-[#24333C]'
                        : 'border-[#DDE5EA] bg-[#F8FAFC] hover:bg-white hover:border-[#24333C]/40'
                    }`}
                  >
                    <p className="font-bold text-xs text-[#24333C]">
                      {c.user?.username ||
                        c.buyer_username ||
                        `User ${String(c.user_id || '').slice(0, 8)}`}
                    </p>
                    <p className="text-[11px] text-[#526470] truncate mt-0.5">
                      {c.user?.email || c.buyer_email || c.id}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Active Conversation */}
        <section className="lg:col-span-8 bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC]">
            <h2 className="text-sm font-bold text-[#24333C]">
              {selected
                ? `Percakapan: ${selected.user?.username || selected.buyer_username || 'Pembeli'}`
                : 'Pilih Percakapan'}
            </h2>
          </div>

          <div className="p-5 flex-1 flex flex-col gap-4">
            {!selected ? (
              <div className="py-24 text-center text-xs text-[#526470]">
                Pilih salah satu percakapan di sebelah kiri untuk membalas pertanyaan pembeli.
              </div>
            ) : (
              <>
                <div className="border border-[#DDE5EA] rounded-2xl p-4 bg-[#F8FAFC] space-y-2.5 h-80 overflow-y-auto">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl text-xs max-w-[80%] border ${
                        m.sender_type === 'admin'
                          ? 'bg-[#24333C] text-white border-[#24333C] ml-auto'
                          : 'bg-white border-[#DDE5EA] text-[#24333C]'
                      }`}
                    >
                      <div className="text-[10px] opacity-70 font-bold uppercase mb-1">
                        {m.sender_type}
                      </div>
                      <div className="leading-relaxed">{m.body}</div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2.5">
                  <input
                    className={enterpriseInputClass}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Ketik balasan Customer Service..."
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  />
                  <button
                    type="button"
                    onClick={handleSend}
                    className={`${enterprisePrimaryButtonClass} shrink-0`}
                  >
                    <Send className="w-4 h-4" />
                    <span>Balas</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
