import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { getChatList } from '../api/ChatGet';

export default function ChatFloating() {
  const [chatCount, setChatCount] = useState(0);

  const refreshChatCount = useCallback(async () => {
    const token = localStorage.getItem('buyer_token') || localStorage.getItem('token');
    if (localStorage.getItem('isLoggedIn') !== 'true' || !token) {
      setChatCount(0);
      return;
    }

    try {
      const result = await getChatList();
      const chats = Array.isArray(result) ? result : Array.isArray(result?.chats) ? result.chats : [];
      setChatCount(chats.length);
    } catch {
      // Keep the last database count if chat is temporarily unavailable.
    }
  }, []);

  useEffect(() => {
    refreshChatCount();
    const intervalId = window.setInterval(refreshChatCount, 60_000);
    const handleFocus = () => refreshChatCount();
    window.addEventListener('focus', handleFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshChatCount]);

  return (
    <Link
      to="/contact"
      aria-label={`Chat${chatCount > 0 ? `, ${chatCount} percakapan` : ''}`}
      className="fixed bottom-4 right-4 z-40 hidden h-12 min-w-[104px] items-center gap-2 rounded-xl border border-[#24333C] bg-[#FFEEB3] px-3 text-sm font-bold text-[#24333C] shadow-md transition-colors hover:bg-[#ffe38a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] lg:inline-flex"
    >
      <MessageSquare className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>Chat</span>
      {chatCount > 0 && (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-[4px] border border-white bg-[#F47321] px-1 text-[9px] font-extrabold leading-none text-white">
          {chatCount > 99 ? '99+' : chatCount}
        </span>
      )}
    </Link>
  );
}
