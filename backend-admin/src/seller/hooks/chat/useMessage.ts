import { useState, useEffect, useRef } from 'react';
import { showError } from '../../ui/SwetAlert';
import { loadChats, fetchStickers, connectWebSocket, handleSendMessage } from '../../utils/ChatUtils';
import { getChatHistory } from '../../api/ChatGet';
import { translations } from '../../translations/ChatTranslate';

// Custom hook for managing chat functionality
const useMessages = () => {
  const [chats, setChats] = useState<any[]>([]);
  const [selectedChat, setSelectedChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [messageType, setMessageType] = useState('text');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [selectedSticker, setSelectedSticker] = useState('');
  const [stickers, setStickers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatListOpen, setIsChatListOpen] = useState(true);
  const [newMessageChats, setNewMessageChats] = useState(new Set<any>());
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(() => localStorage.getItem('language') || 'id');
  const [selectedImage, setSelectedImage] = useState<any>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyReloadKey, setHistoryReloadKey] = useState(0);
  const socketRef = useRef<any>(null);
  const selectedChatRef = useRef(selectedChat);
  const messagesEndRef = useRef<any>(null);
  const stickerPickerRef = useRef<any>(null);
  selectedChatRef.current = selectedChat;

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  // Initialize chat data and maintain one authenticated socket per hook lifetime.
  const disconnectRef = useRef<any>(null);
  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      setIsLoading(true);
      try {
        const settings = await loadChats(setChats, setCurrentTheme, setCurrentLanguage);
        localStorage.setItem('theme', settings.theme || 'light');
        const lastChatId = sessionStorage.getItem('seller-selected-chat-id');
        const lastChat = settings.chats.find((chat) => chat.id === lastChatId);
        if (lastChat && !cancelled) {
          setSelectedChat(lastChat);
          setIsChatListOpen(false);
        } else if (!cancelled) {
          sessionStorage.removeItem('seller-selected-chat-id');
        }
        await fetchStickers(setStickers);
        if (!cancelled) disconnectRef.current = connectWebSocket(socketRef, selectedChatRef, setMessages, setChats, setNewMessageChats);
      } catch (err) {
        showError({ title: translations[currentLanguage].errorMessage, text: err.message || translations[currentLanguage].errorLoadChats });
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    initialize();
    return () => {
      cancelled = true;
      disconnectRef.current?.();
      disconnectRef.current = null;
    };
  }, [currentLanguage]);

  // Subscribe to WebSocket for selected chat
  useEffect(() => {
    if (!selectedChat) {
      setIsHistoryLoading(false);
      setHistoryError('');
      return undefined;
    }

    const chatId = selectedChat.id;
    let cancelled = false;
    sessionStorage.setItem('seller-selected-chat-id', chatId);
    setMessages([]);
    setIsHistoryLoading(true);
    setHistoryError('');

    getChatHistory(chatId)
      .then((history) => {
        if (!cancelled) setMessages(history);
      })
      .catch((error) => {
        if (!cancelled) setHistoryError(error.message || translations[currentLanguage].errorLoadMessages);
      })
      .finally(() => {
        if (!cancelled) setIsHistoryLoading(false);
      });

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ action: 'subscribe', chat_id: selectedChat.id }));
      socketRef.current.send(JSON.stringify({ action: 'history', chat_id: selectedChat.id }));
      setNewMessageChats((prev) => {
        const updated = new Set<any>(prev);
        updated.delete(selectedChat.id);
        return updated;
      });
    }

    return () => {
      cancelled = true;
    };
  }, [selectedChat?.id, historyReloadKey, currentLanguage]);

  // Scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle clicks outside sticker picker
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (stickerPickerRef.current && !stickerPickerRef.current.contains(event.target)) {
        setMessageType('text');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close chat and reset state
  const handleCloseChat = () => {
    sessionStorage.removeItem('seller-selected-chat-id');
    setSelectedChat(null);
    setMessages([]);
    setIsChatListOpen(true);
    setSelectedImage(null);
  };

  return {
    chats,
    setChats,
    selectedChat,
    setSelectedChat,
    messages,
    setMessages,
    newMessage,
    setNewMessage,
    messageType,
    setMessageType,
    selectedFile,
    setSelectedFile,
    selectedSticker,
    setSelectedSticker,
    stickers,
    isLoading,
    setIsLoading,
    isChatListOpen,
    setIsChatListOpen,
    newMessageChats,
    setNewMessageChats,
    currentTheme,
    currentLanguage,
    selectedImage,
    isHistoryLoading,
    historyError,
    retryHistory: () => setHistoryReloadKey((current) => current + 1),
    setSelectedImage,
    socketRef,
    messagesEndRef,
    stickerPickerRef,
    handleCloseChat,
    handleSendMessage: (e) =>
      handleSendMessage(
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
      ),
  };
};

export default useMessages;
