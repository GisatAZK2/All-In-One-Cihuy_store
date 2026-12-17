import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MessageSquare, X } from 'lucide-react';
import { getChatList } from '../api/ChatGet';
import ChatModal from '../pages/content/StatusPesanan/ChatModal';

const normalizeChats = (response) =>
  (Array.isArray(response) ? response : Array.isArray(response?.chats) ? response.chats : [])
    .filter((chat) => chat.type === 'seller');

const hasBuyerSession = () =>
  localStorage.getItem('isLoggedIn') === 'true' && Boolean(localStorage.getItem('buyer_token') || localStorage.getItem('token'));

export default function ChatFloating() {
  const [isLoggedIn, setIsLoggedIn] = useState(hasBuyerSession);
  const [chats, setChats] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const syncLoginState = () => setIsLoggedIn(hasBuyerSession());
    window.addEventListener('buyer-auth-change', syncLoginState);
    window.addEventListener('storage', syncLoginState);
    return () => {
      window.removeEventListener('buyer-auth-change', syncLoginState);
      window.removeEventListener('storage', syncLoginState);
    };
  }, []);

  const refreshChats = useCallback(async () => {
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (localStorage.getItem('isLoggedIn') !== 'true' || !token) {
      setChats([]);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      setChats(normalizeChats(await getChatList()));
    } catch (loadError) {
      setError(loadError.message || 'Chat belum dapat dimuat.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) refreshChats();
  }, [isOpen, refreshChats]);

  if (!isLoggedIn) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setActiveChat(null);
          setIsOpen((open) => !open);
        }}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Tutup daftar chat' : 'Buka chat'}
        className="fixed bottom-4 right-4 z-40 hidden h-12 items-center gap-2 rounded-xl border border-[#24333C] bg-[#FFEEB3] px-4 text-sm font-bold text-[#24333C] shadow-md transition-colors hover:bg-[#ffe38a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] md:inline-flex"
      >
        {isOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <MessageSquare className="h-5 w-5" aria-hidden="true" />}
        <span>{isOpen ? 'Tutup' : 'Chat'}</span>
      </button>

      {isOpen && (
        <section
          aria-label="Percakapan dengan penjual"
          className="fixed bottom-[76px] right-4 z-40 hidden h-[min(520px,calc(100dvh-100px))] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-xl border border-[#DDE5EA] bg-white shadow-xl md:flex"
        >
          <header className="flex items-center justify-between border-b border-[#DDE5EA] bg-[#24333C] px-4 py-3 text-white">
            <div>
              <h2 className="text-sm font-bold">Pesan</h2>
              <p className="mt-0.5 text-xs text-white/70">Percakapan dengan toko</p>
            </div>
            <Link
              to="/chat"
              onClick={() => setIsOpen(false)}
              aria-label="Buka chat layar penuh"
              title="Buka layar penuh"
              className="rounded-md p-2 text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFEEB3]"
            >
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </header>

          {activeChat ? (
            <ChatModal
              isOpen
              onClose={() => setActiveChat(null)}
              chatId={activeChat.id}
              sellerId={activeChat.seller_id}
              storeName={activeChat.store_name}
              storeImage={activeChat.store_image_url}
              userId={localStorage.getItem('userId')}
              showAlert={(_type, _title, message) => setError(message)}
              embedded
              onOpenFullPage={() => setIsOpen(false)}
            />
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto">
              {isLoading ? (
                <div className="space-y-3 p-4" aria-label="Memuat percakapan">
                  {[0, 1, 2].map((item) => <div key={item} className="h-14 animate-pulse rounded-lg bg-[#F1F4F6]" />)}
                </div>
              ) : error ? (
                <div className="p-4 text-sm text-[#9F2D22]" role="alert">
                  <p>{error}</p>
                  <button type="button" className="mt-3 font-bold underline" onClick={refreshChats}>Coba lagi</button>
                </div>
              ) : chats.length ? (
                <ul className="divide-y divide-[#E8EDF0]">
                  {chats.map((chat) => (
                    <li key={chat.id}>
                      <button
                        type="button"
                        onClick={() => setActiveChat(chat)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FFF9E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
                      >
                        <img
                          src={chat.store_image_url || '/placeholder-store.png'}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full border border-[#DDE5EA] object-cover"
                          onError={(event) => { event.currentTarget.src = '/placeholder-store.png'; }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-[#24333C]">{chat.store_name || 'Toko UMKM'}</span>
                          <span className="mt-0.5 block text-xs text-[#526470]">Buka percakapan</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                  <MessageSquare className="h-8 w-8 text-[#8EA8C3]" aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-bold text-[#24333C]">Belum ada percakapan</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#526470]">Chat penjual dari halaman produk atau pesanan untuk memulai.</p>
                </div>
              )}
            </div>
          )}

          {!activeChat && (
            <Link
              to="/chat"
              onClick={() => setIsOpen(false)}
              className="border-t border-[#DDE5EA] px-4 py-3 text-center text-sm font-bold text-[#24333C] transition-colors hover:bg-[#FFF9E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
            >
              Buka semua chat
            </Link>
          )}
        </section>
      )}
    </>
  );
}