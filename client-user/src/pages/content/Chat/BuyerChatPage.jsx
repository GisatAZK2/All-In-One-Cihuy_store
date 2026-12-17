import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, LogOut, MessageSquare, RefreshCw } from 'lucide-react';
import { getChatList, sendMessage } from '../../../api/ChatGet';
import ChatModal from '../StatusPesanan/ChatModal';

const normalizeChats = (response) =>
  (Array.isArray(response) ? response : Array.isArray(response?.chats) ? response.chats : [])
    .filter((chat) => chat.type === 'seller');

function clearBuyerSession() {
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('userId');
  localStorage.removeItem('user_id');
  localStorage.removeItem('buyer_token');
  if (!localStorage.getItem('seller_token')) localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('avatar');
  localStorage.removeItem('isSeller');
  document.cookie = 'buyer_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  document.cookie = 'user_info=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
  fetch('/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
}

export default function BuyerChatPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingContext, setIsSendingContext] = useState(false);
  const [error, setError] = useState('');
  const handledContext = useRef('');
  const isMounted = useRef(false);

  const loadChats = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const nextChats = normalizeChats(await getChatList());
      setChats(nextChats);
      return nextChats;
    } catch (loadError) {
      setError(loadError.message || 'Percakapan belum dapat dimuat.');
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  useEffect(() => {
    const orderId = searchParams.get('order');
    const productId = searchParams.get('product');
    const type = orderId ? 'order' : productId ? 'product' : '';
    const resourceId = orderId || productId;
    const contextKey = type && resourceId ? `${type}:${resourceId}` : '';
    if (!contextKey || handledContext.current === contextKey) return;

    handledContext.current = contextKey;
    setIsSendingContext(true);
    setError('');
    sendMessage({ sender_type: 'user', body: resourceId, type })
      .then(async (message) => {
        const nextChats = await loadChats();
        if (!isMounted.current) return;
        setSelectedChat(nextChats.find((chat) => chat.id === message.chat_id) || {
          id: message.chat_id,
          type: 'seller',
          store_name: 'Toko UMKM',
        });
        setSearchParams({}, { replace: true });
      })
      .catch((sendError) => {
        if (isMounted.current) setError(sendError.message || 'Konteks chat gagal dikirim.');
      })
      .finally(() => {
        if (isMounted.current) setIsSendingContext(false);
      });
  }, [loadChats, searchParams, setSearchParams]);

  const showChatAlert = useCallback((_type, _title, message) => setError(message), []);

  const handleLogout = () => {
    clearBuyerSession();
    navigate('/login', { replace: true });
  };

  return (
    <main className="flex h-[100dvh] min-h-0 flex-1 flex-col bg-[#F1F4F5] text-[#24333C]">
      <header className="flex min-h-16 items-center justify-between border-b border-[#1B272E] bg-[#24333C] px-4 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/home?sort=Semua" aria-label="Kembali ke beranda" className="rounded-md p-2 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFEEB3]">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold">Pesan</h1>
            <p className="truncate text-xs text-white/70">Cihuy Store</p>
          </div>
        </div>
        <button type="button" onClick={handleLogout} aria-label="Keluar" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFEEB3]">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 overflow-hidden bg-white shadow-sm">
        <aside className={`${selectedChat ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-[#DDE5EA] md:w-[320px] lg:w-[360px]`}>
          <div className="flex items-center justify-between border-b border-[#E8EDF0] px-4 py-4">
            <div>
              <h2 className="text-sm font-extrabold">Chat penjual</h2>
              <p className="mt-1 text-xs text-[#526470]">{chats.length} percakapan</p>
            </div>
            <button type="button" onClick={loadChats} aria-label="Muat ulang percakapan" title="Muat ulang" className="rounded-md p-2 text-[#526470] hover:bg-[#F1F4F6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {error && !selectedChat && (
            <div role="alert" className="mx-4 mt-4 rounded-lg border border-[#E7B8B3] bg-[#FEF3F1] p-3 text-sm text-[#8F2B22]">
              <p>{error}</p>
              <button type="button" onClick={loadChats} className="mt-2 font-bold underline">Coba lagi</button>
            </div>
          )}
          {isSendingContext && !selectedChat && (
            <div className="mx-4 mt-4 flex items-center gap-2 rounded-lg border border-[#E8D58A] bg-[#FFF9E7] p-3 text-xs font-semibold text-[#526470]" role="status">
              <RefreshCw className="h-4 w-4 animate-spin text-[#F47321]" aria-hidden="true" />
              Mengirim produk atau pesanan...
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="space-y-2 p-3" aria-label="Memuat percakapan">
                {[0, 1, 2, 3].map((item) => <div key={item} className="h-[68px] animate-pulse rounded-lg bg-[#F1F4F6]" />)}
              </div>
            ) : chats.length ? (
              <ul className="divide-y divide-[#E8EDF0]">
                {chats.map((chat) => (
                  <li key={chat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setSelectedChat(chat);
                      }}
                      aria-current={selectedChat?.id === chat.id ? 'true' : undefined}
                      className={`flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321] ${selectedChat?.id === chat.id ? 'bg-[#FFF6D8]' : 'hover:bg-[#F8FAFB]'}`}
                    >
                      <img src={chat.store_image_url || '/placeholder-store.png'} alt="" className="h-11 w-11 shrink-0 rounded-full border border-[#DDE5EA] object-cover" onError={(event) => { event.currentTarget.src = '/placeholder-store.png'; }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold text-[#24333C]">{chat.store_name || 'Toko UMKM'}</span>
                        <span className="mt-1 block text-xs text-[#526470]">Lihat pesan</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : !error ? (
              <div className="flex h-full flex-col items-center justify-center px-7 text-center">
                <MessageSquare className="h-9 w-9 text-[#8EA8C3]" aria-hidden="true" />
                <h3 className="mt-4 text-sm font-bold">Belum ada chat penjual</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#526470]">Mulai dari halaman produk atau pilih Chat Seller dari pesanan Anda.</p>
                <Link to="/home?sort=Semua" className="mt-4 rounded-lg bg-[#F47321] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#D96218] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] focus-visible:ring-offset-2">Jelajahi katalog</Link>
              </div>
            ) : null}
          </div>
        </aside>

        <section className={`${selectedChat ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col`} aria-label="Isi percakapan">
          {selectedChat ? (
            <>
              {error && <div role="alert" className="border-b border-[#E7B8B3] bg-[#FEF3F1] px-4 py-2 text-sm text-[#8F2B22]">{error}</div>}
              <ChatModal
                key={selectedChat.id}
                isOpen
                embedded
                onClose={() => setSelectedChat(null)}
                chatId={selectedChat.id}
                sellerId={selectedChat.seller_id}
                storeName={selectedChat.store_name}
                storeImage={selectedChat.store_image_url}
                userId={localStorage.getItem('userId')}
                showAlert={showChatAlert}
              />
            </>
          ) : isSendingContext ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-[#526470]" role="status">
              <RefreshCw className="h-6 w-6 animate-spin text-[#F47321]" aria-hidden="true" />
              Mengirim produk atau pesanan ke chat...
            </div>
          ) : (
            <div className="hidden flex-1 flex-col items-center justify-center px-8 text-center md:flex">
              <MessageSquare className="h-10 w-10 text-[#8EA8C3]" aria-hidden="true" />
              <h2 className="mt-4 text-base font-bold">Pilih percakapan</h2>
              <p className="mt-1 max-w-sm text-sm leading-relaxed text-[#526470]">Pilih nama toko di samping untuk melihat riwayat dan mengirim pesan.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}