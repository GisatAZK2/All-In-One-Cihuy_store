import { useState, useEffect, useRef } from 'react';
import { showError } from '../../ui/SwetAlert';
import { loadChats, fetchStickers, connectWebSocket, handleSendMessage } from '../../utils/ChatUtils';
import { translations } from '../../translations/ChatTranslate';

// Custom hook for managing chat functionality
const useMessages = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [messageType, setMessageType] = useState('text');
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedSticker, setSelectedSticker] = useState('');
  const [stickers, setStickers] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatListOpen, setIsChatListOpen] = useState(true);
  const [newMessageChats, setNewMessageChats] = useState(new Set());
  const [currentTheme, setCurrentTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [currentLanguage, setCurrentLanguage] = useState(() => localStorage.getItem('language') || 'id');
  const [selectedImage, setSelectedImage] = useState(null);
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const stickerPickerRef = useRef(null);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(currentTheme);
  }, [currentTheme]);

  // Initialize chat data and maintain one authenticated socket per hook lifetime.
  const disconnectRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      setIsLoading(true);
      try {
        const settings = await loadChats(setChats, setCurrentTheme, setCurrentLanguage);
        localStorage.setItem('theme', settings.theme || 'light');
        await fetchStickers(setStickers);
        if (!cancelled) disconnectRef.current = connectWebSocket(socketRef, selectedChat, setMessages, setChats, setNewMessageChats);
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
    if (selectedChat && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({ action: 'subscribe', chat_id: selectedChat.id }));
      socketRef.current.send(JSON.stringify({ action: 'history', chat_id: selectedChat.id }));
      setNewMessageChats((prev) => {
        const updated = new Set(prev);
        updated.delete(selectedChat.id);
        return updated;
      });
    }
  }, [selectedChat]);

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
