import { getAllChats, getAllStickers, deleteChat, sendMessage, requestSellerChatSocketTicket, APP_URL } from '../api/ChatGet';
import { showError } from '../ui/SwetAlert';
import { translations } from '../translations/ChatTranslate';

// Normalize image URLs to handle invalid or malformed inputs
export const normalizeImageUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return 'https://placehold.co/400x400?text=No+Image';
  }

  try {
    let cleanedUrl = url.replace(/^"|"$/g, '').trim();

    // Handle JSON-encoded strings
    try {
      const parsed = JSON.parse(cleanedUrl);
      cleanedUrl = Array.isArray(parsed) && parsed.length > 0 
        ? parsed[0].startsWith('http://') || parsed[0].startsWith('https://') 
          ? parsed[0] 
          : 'https://placehold.co/400x400?text=No+Image'
        : typeof parsed === 'string' && (parsed.startsWith('http://') || parsed.startsWith('https://')) 
          ? parsed 
          : 'https://placehold.co/400x400?text=No+Image';
    } catch {
      // Not a JSON string, proceed with cleanedUrl
    }

    // Handle comma-separated URLs
    if (cleanedUrl.includes(',')) {
      const urls = cleanedUrl.split(',').map((u) => u.trim()).filter((u) => u);
      cleanedUrl = urls[0] || 'https://placehold.co/400x400?text=No+Image';
    }

    // Validate and adjust URL
    if (cleanedUrl.startsWith('http://') || cleanedUrl.startsWith('https://') || cleanedUrl.startsWith('/')) {
      if (cleanedUrl.includes('lh3.googleusercontent.com')) {
        cleanedUrl = cleanedUrl.replace(/=s\d+-c$/, '=s96-c');
      }
      return cleanedUrl;
    }

    return 'https://placehold.co/400x400?text=No+Image';
  } catch {
    return 'https://placehold.co/400x400?text=No+Image';
  }
};

// Load chat data and settings
export const loadChats = async (setChats, setCurrentTheme, setCurrentLanguage) => {
  try {
    const data = await getAllChats();
    setChats(data);
    const settings = {
      theme: localStorage.getItem('theme') || 'light',
      language: localStorage.getItem('language') || 'id',
    };
    setCurrentTheme(settings.theme);
    setCurrentLanguage(settings.language);
    return { ...settings, chats: Array.isArray(data) ? data : [] };
  } catch (err) {
    throw new Error(err.message || translations[localStorage.getItem('language') || 'id'].errorLoadChats);
  }
};

// Fetch available stickers
export const fetchStickers = async (setStickers) => {
  try {
    const data = await getAllStickers();
    setStickers(data || []);
  } catch (err) {
    showError({
      title: translations[localStorage.getItem('language') || 'id'].errorMessage,
      text: err.message || translations[localStorage.getItem('language') || 'id'].errorFetchStickers,
    });
  }
};

// Generate button styles based on theme and state
export const getButtonStyles = (theme, color, disabled) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all';
  const colorStyles = {
    yellow: theme === 'dark' ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500' : 'bg-yellow-500 text-white hover:bg-yellow-600',
    gray: theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600' : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100 border',
    blue: theme === 'dark' ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-blue-500 text-white hover:bg-blue-600',
    red: theme === 'dark' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-red-500 text-white hover:bg-red-600',
  };
  return `${baseStyles} ${colorStyles[color] || colorStyles.yellow} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

// Establish WebSocket connection
export const connectWebSocket = (socketRef, selectedChatRef, setMessages, setChats, setNewMessageChats) => {
  let stopped = false;
  let retryTimer;
  const connect = async () => {
    try {
      const ticket = await requestSellerChatSocketTicket();
      if (stopped) return;
      const base = APP_URL || window.location.origin;
      const socketURL = new URL('/ws-seller', base);
      socketURL.protocol = socketURL.protocol === 'https:' ? 'wss:' : 'ws:';
      socketURL.searchParams.set('ticket', ticket);
      const socket = new WebSocket(socketURL.toString());
      socketRef.current = socket;
      socket.onopen = () => {
        const selectedChat = selectedChatRef.current;
        if (selectedChat) {
          socket.send(JSON.stringify({ action: 'subscribe', chat_id: selectedChat.id }));
          socket.send(JSON.stringify({ action: 'history', chat_id: selectedChat.id }));
        }
      };
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.action === 'history') {
            setMessages((previous) => {
              const messagesById = new Map<any, any>((data.messages || []).map((message) => [message.id, message]));
              previous.forEach((message) => {
                if (message.chat_id !== data.chat_id) return;
                if (String(message.id).startsWith('temp-')) messagesById.set(message.id, message);
                else if (!messagesById.has(message.id)) messagesById.set(message.id, message);
              });
              return [...messagesById.values()].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            });
          }
          else if (data.action === 'new_chat') {
            setChats((previous) => previous.some((chat) => chat.id === data.chat.id) ? previous : [...previous, data.chat]);
            setNewMessageChats((previous) => new Set<any>(previous).add(data.chat.id));
          } else if (data.action === 'new_message') {
            setMessages((previous) => previous.some((message) => message.id === data.id) ? previous : [...previous, data]);
            if (data.chat_id !== selectedChatRef.current?.id) setNewMessageChats((previous) => new Set<any>(previous).add(data.chat_id));
          }
        } catch { /* Ignore malformed server events. */ }
      };
      socket.onclose = () => { if (!stopped) retryTimer = setTimeout(connect, 5000); };
    } catch (error) {
      if (!stopped) retryTimer = setTimeout(connect, 5000);
    }
  };
  connect();
  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    socketRef.current?.close();
  };
};

// Handle sending messages
export const handleSendMessage = async (
  e,
  selectedChat,
  newMessage,
  messageType,
  selectedFile,
  selectedSticker,
  stickers,
  setMessages,
  setNewMessage,
  setSelectedFile,
  setSelectedSticker,
  setIsLoading,
  setMessageType,
  currentLanguage
) => {
  e.preventDefault();
  if (!selectedChat) {
    showError({
      title: translations[currentLanguage].errorMessage,
      text: translations[currentLanguage].noChatSelected || 'Chat tidak dipilih.',
    });
    return;
  }
  if (!newMessage.trim() && !selectedFile && !selectedSticker) {
    showError({
      title: translations[currentLanguage].errorMessage,
      text: translations[currentLanguage].errorSendMessage || 'Pesan tidak boleh kosong.',
    });
    return;
  }

  setIsLoading(true);
  const tempId = `temp-${Date.now()}`;
  const optimisticMessage = {
    id: tempId,
    chat_id: selectedChat.id,
    sender_type: 'seller',
    type: messageType,
    body: messageType === 'text' ? newMessage : selectedSticker || '',
    meta:
      messageType === 'sticker' && selectedSticker
        ? {
            sticker_id: selectedSticker,
            sticker_image_url: stickers.find((s) => s.id === selectedSticker)?.image_url || 'https://placehold.co/400x400?text=No+Image',
            sticker_name: stickers.find((s) => s.id === selectedSticker)?.sticker_name || stickers.find((s) => s.id === selectedSticker)?.name || translations[currentLanguage].sticker,
          }
        : messageType === 'image' && selectedFile
        ? { url: URL.createObjectURL(selectedFile) }
        : null,
    created_at: new Date().toISOString(),
  };
  setMessages((prev) => [...prev, optimisticMessage]);

  const formData = new FormData();
  formData.append('chat_id', selectedChat.id);
  formData.append('sender_type', 'seller');

  if (messageType === 'sticker' && selectedSticker) {
    const selectedStickerObj = stickers.find((s) => s.id === selectedSticker);
    if (!selectedStickerObj) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: translations[currentLanguage].invalidSticker || 'Stiker tidak valid.',
      });
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setIsLoading(false);
      return;
    }
    formData.append('type', 'sticker');
    formData.append('body', selectedSticker);
    formData.append(
      'meta',
      JSON.stringify({
        sticker_id: selectedSticker,
        sticker_image_url: normalizeImageUrl(selectedStickerObj.image_url),
        sticker_name: selectedStickerObj.sticker_name || selectedStickerObj.name || translations[currentLanguage].sticker,
      })
    );
  } else if (messageType === 'image' && selectedFile) {
    if (!selectedFile.type.startsWith('image/')) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: translations[currentLanguage].invalidImage || 'Hanya file gambar yang diperbolehkan.',
      });
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setIsLoading(false);
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: translations[currentLanguage].imageTooLarge || 'Ukuran gambar maksimal 5MB.',
      });
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
      setIsLoading(false);
      return;
    }
    formData.append('type', 'image');
    formData.append('file', selectedFile);
  } else {
    formData.append('type', 'text');
    formData.append('body', newMessage);
  }

  try {
    const response = await sendMessage(formData);
    setMessages((prev) => {
      const hasReal = response?.id && prev.some((msg) => msg.id === response.id);
      if (hasReal) {
        return prev.filter((msg) => msg.id !== tempId);
      }
      return prev.map((msg) =>
        msg.id === tempId
          ? {
              ...response,
              sender_type: 'seller',
              created_at: response.created_at || new Date().toISOString(),
              meta: response.meta || optimisticMessage.meta,
            }
          : msg
      );
    });
    setNewMessage('');
    setSelectedFile(null);
    setSelectedSticker('');
    setMessageType('text');
  } catch (err) {
    showError({
      title: translations[currentLanguage].errorMessage,
      text: err.message || translations[currentLanguage].errorSendMessage || 'Gagal mengirim pesan.',
    });
    setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
  } finally {
    setIsLoading(false);
  }
};

// Handle chat deletion
export const handleDeleteChat = async (
  selectedChat,
  setChats,
  setSelectedChat,
  setMessages,
  setIsChatListOpen,
  setNewMessageChats,
  setIsLoading,
  currentLanguage
) => {
  if (!selectedChat) return;

  const confirm = await showError({
    title: translations[currentLanguage].confirmDeleteTitle,
    text: translations[currentLanguage].confirmDeleteText,
    showCancelButton: true,
    confirmButtonText: translations[currentLanguage].confirmButton,
    cancelButtonText: translations[currentLanguage].cancelButton,
  });
  if (!confirm.isConfirmed) return;

  setIsLoading(true);
  try {
    await deleteChat(selectedChat.id);
    setChats((prev) => prev.filter((chat) => chat.id !== selectedChat.id));
    setSelectedChat(null);
    setMessages([]);
    setIsChatListOpen(true);
    setNewMessageChats((prev) => {
      const updated = new Set<any>(prev);
      updated.delete(selectedChat.id);
      return updated;
    });
  } catch (err) {
    showError({
      title: translations[currentLanguage].errorMessage,
      text: err.message || translations[currentLanguage].errorDeleteChat || 'Gagal menghapus chat.',
    });
  } finally {
    setIsLoading(false);
  }
};
