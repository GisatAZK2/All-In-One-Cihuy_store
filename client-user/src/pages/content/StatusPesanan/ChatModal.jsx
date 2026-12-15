import React, { useState, useEffect, useRef } from 'react';
import { FaArrowLeft, FaBox, FaPaperclip, FaSmile, FaTimes, FaTrashAlt } from 'react-icons/fa';
import { getStickers, sendMessage, deleteChat, requestChatSocketTicket, chatSocketUrl } from '../../../api/ChatGet';
import { formatDate } from '../../../utils/StatusOrderUtils';

const ChatModal = ({ isOpen, onClose, chatId, sellerId, storeName, storeImage, userId, showAlert }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [messageType, setMessageType] = useState('text');
  const [selectedFile, setSelectedFile] = useState(null);
  const [stickers, setStickers] = useState([]);
  const [selectedItem, setSelectedItem] = useState('');
  const [ws, setWs] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [zoomedImage, setZoomedImage] = useState(null);
  const messageContainerRef = useRef(null);
  const messageIds = useRef(new Set());
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchData = async () => {
      setIsChatLoading(true);
      try {
        const stickersData = await getStickers();
        setStickers(stickersData || []);
      } catch (err) {
        console.error('Error fetching stickers:', err);
        showAlert('error', 'Gagal', 'Gagal memuat stiker.');
      } finally {
        setIsChatLoading(false);
      }
    };
    if (isOpen) fetchData();
  }, [isOpen, showAlert]);

  useEffect(() => {
    if (!isOpen || !chatId) return;
    let cancelled = false;
    let websocket;
    setIsChatLoading(true);
    setMessages([]);
    messageIds.current.clear();

    const connect = async () => {
      try {
        const ticket = await requestChatSocketTicket('customer');
        if (cancelled) return;
        websocket = new WebSocket(chatSocketUrl('customer', ticket));
        setWs(websocket);
        websocket.onopen = () => {
          websocket.send(JSON.stringify({ action: 'subscribe', chat_id: chatId }));
          websocket.send(JSON.stringify({ action: 'history', chat_id: chatId }));
          setIsChatLoading(false);
        };
        websocket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.action === 'history') {
              const history = data.messages || [];
              history.forEach((message) => messageIds.current.add(message.id));
              setMessages(history);
            } else if (data.id && !messageIds.current.has(data.id)) {
              messageIds.current.add(data.id);
              setMessages((previous) => [...previous, data]);
            }
          } catch {
            showAlert('error', 'Gagal', 'Gagal memproses pesan chat.');
          }
        };
        websocket.onerror = () => {
          setIsChatLoading(false);
          showAlert('error', 'Gagal', 'Gagal terhubung ke chat.');
        };
        websocket.onclose = () => setIsChatLoading(false);
      } catch (error) {
        if (!cancelled) {
          setIsChatLoading(false);
          showAlert('error', 'Gagal', error.message || 'Gagal mendapatkan akses chat.');
        }
      }
    };
    connect();

    return () => {
      cancelled = true;
      websocket?.close();
      setWs(null);
      setMessages([]);
      messageIds.current.clear();
    };
  }, [isOpen, chatId, showAlert]);

  useEffect(() => {
    if (messageContainerRef.current) {
      messageContainerRef.current.scrollTop = messageContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    // Validate inputs
    if (messageType === 'text' && !newMessage.trim()) {
      showAlert('error', 'Gagal', 'Pesan teks tidak boleh kosong.');
      return;
    }
    if (messageType === 'image' && !selectedFile) {
      showAlert('error', 'Gagal', 'Pilih gambar terlebih dahulu.');
      return;
    }
    if (messageType === 'sticker' && !selectedItem) {
      showAlert('error', 'Gagal', 'Pilih stiker terlebih dahulu.');
      return;
    }
    if (!chatId) {
      console.error('Invalid chatId:', chatId);
      showAlert('error', 'Gagal', 'Chat ID tidak valid.');
      return;
    }

    setIsLoading(true);
    try {
      let response;
      if (messageType === 'image') {
        console.log('Sending image:', {
          chatId,
          file: { name: selectedFile.name, type: selectedFile.type, size: selectedFile.size },
        });
        const formData = new FormData();
        formData.append('chat_id', chatId);
        formData.append('sender_type', 'user');
        formData.append('file', selectedFile);
        formData.append('type', 'image');
        response = await sendMessage(formData, true);
      } else {
        const messageData = {
          chat_id: chatId,
          sender_type: 'user',
          body: messageType === 'text' ? newMessage : selectedItem,
          type: messageType,
        };
        response = await sendMessage(messageData);
      }
      if (!messageIds.current.has(response.id)) {
        messageIds.current.add(response.id);
        setMessages((prev) => [...prev, response]);
      }
      setNewMessage('');
      setSelectedFile(null);
      setSelectedItem('');
      setMessageType('text');
      if (fileInputRef.current) fileInputRef.current.value = ''; // Reset file input
    } catch (err) {
      console.error('Error sending message:', err.message);
      showAlert('error', 'Gagal', err.message || 'Gagal mengirim pesan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteChat = async () => {
    setIsLoading(true);
    try {
      await deleteChat(chatId, 'user');
      showAlert('success', 'Berhasil', 'Chat berhasil dihapus.');
      onClose();
    } catch (err) {
      console.error('Error deleting chat:', err);
      showAlert('error', 'Gagal', err.message || 'Gagal menghapus chat.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showAlert('error', 'Gagal', 'Hanya file gambar yang diperbolehkan.');
      setSelectedFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showAlert('error', 'Gagal', 'Ukuran gambar maksimal 5MB.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleImageClick = (url) => {
    setZoomedImage(url);
  };

  const handleCloseZoom = () => {
    setZoomedImage(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4 mt-15">
      <div className="bg-white rounded-2xl w-full max-w-md h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="p-4 bg-[#24333C] text-white flex items-center gap-3 border-b border-[#DCE3E9]">
          <button onClick={onClose} className="text-white hover:text-gray-200 transition-colors">
            <FaArrowLeft className="text-lg" aria-hidden="true" />
          </button>
          <img
            src={storeImage || '/placeholder-store.png'}
            alt={storeName}
            className="w-12 h-12 rounded-full object-contain border-2 border-white"
            onError={(e) => (e.target.src = '/placeholder-store.png')}
          />
          <div className="flex-1">
            <h2 className="text-lg font-poppins font-semibold">{storeName || 'Penjual'}</h2>
          </div>
          <button
            onClick={handleDeleteChat}
            className="text-white hover:text-gray-200 transition-colors"
            disabled={isLoading}
          >
            <FaTrashAlt className="text-lg" aria-hidden="true" />
          </button>
        </div>
        <div
          ref={messageContainerRef}
          className="flex-1 p-4 overflow-y-auto bg-gray-50 relative"
          style={{ backgroundImage: 'url("/chat-bg-pattern.png")', backgroundBlendMode: 'overlay' }}
        >
          {isChatLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80">
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-2 text-sm font-poppins text-gray-600">Memuat chat...</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8 font-poppins">Belum ada pesan.</p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`mb-4 flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[75%] p-3 rounded-xl ${
                    msg.sender_type === 'user'
                      ? 'bg-yellow-100 text-gray-900 rounded-br-none'
                      : 'bg-white text-gray-900 rounded-bl-none shadow-sm'
                  }`}
                >
                  {msg.type === 'text' && <p className="text-sm font-inter">{msg.body}</p>}
                  {msg.type === 'image' && (msg.meta?.url || msg.body) ? (
                    <img
                      src={msg.meta?.url || msg.body}
                      alt="Chat image"
                      className="max-w-full h-auto rounded-lg max-h-48 object-contain cursor-pointer"
                      onClick={() => handleImageClick(msg.meta?.url || msg.body)}
                      onError={(e) => {
                        e.target.src = '/placeholder-image.png';
                      }}
                    />
                  ) : msg.type === 'image' ? (
                    <p className="text-sm font-inter text-red-500">Gambar gagal dimuat</p>
                  ) : null}
                  {msg.type === 'sticker' && msg.meta?.sticker_image_url && (
                    <img
                      src={msg.meta.sticker_image_url}
                      alt={msg.meta.sticker_name || 'Sticker'}
                      className="w-24 h-24 object-contain"
                    />
                  )}
                  {msg.type === 'order' && (
                    <div className="flex gap-2 items-center">
                      <FaBox className="text-yellow-600" aria-hidden="true" />
                      <div>
                        <p className="text-sm font-semibold font-poppins">Pesanan ID: {msg.body}</p>
                      </div>
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-1 text-right font-inter">
                    {formatDate(msg.created_at)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
        {zoomedImage && (
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] p-4 shadow-lg">
              <img
                src={zoomedImage}
                alt="Zoomed chat image"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
                onError={(e) => {
                  e.target.src = '/placeholder-image.png';
                }}
              />
              <button
                className="absolute top-2 right-2 bg-[#F47321] text-white rounded-full p-2 hover:bg-[#D96218] transition-colors cursor-pointer"
                onClick={handleCloseZoom}
              >
                <FaTimes className="text-lg" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        <div className="p-4 bg-gray-100 border-t">
          <form onSubmit={handleSendMessage} className="flex flex-col gap-3">
            {messageType === 'sticker' ? (
              <div className="relative flex items-center bg-white rounded-full shadow-sm border border-gray-200">
                <select
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                  className="flex-1 p-3 pr-10 text-sm font-poppins bg-transparent focus:outline-none focus:ring-2 focus:ring-yellow-300 appearance-none"
                >
                  <option value="">Pilih Stiker</option>
                  {stickers.map((sticker) => (
                    <option key={sticker.id} value={sticker.id}>
                      {sticker.name}
                    </option>
                  ))}
                </select>
                {selectedItem && (
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <img
                      src={stickers.find((s) => s.id === selectedItem)?.image_url}
                      alt={stickers.find((s) => s.id === selectedItem)?.name}
                      className="w-8 h-8 object-contain mr-2"
                    />
                    <span className="text-sm font-poppins text-gray-700">
                      {stickers.find((s) => s.id === selectedItem)?.name}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-yellow-600"
                  onClick={() => setMessageType('text')}
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </div>
            ) : messageType === 'image' ? (
              <div className="relative flex items-center bg-white rounded-full shadow-sm border border-gray-200 h-12">
                {selectedFile ? (
                  <div className="flex items-center w-full pl-3 pr-10">
                    <img
                      src={URL.createObjectURL(selectedFile)}
                      alt="Selected image"
                      className="w-12 h-12 object-contain rounded-lg border border-yellow-300 mr-2"
                    />
                    <span className="text-sm font-poppins text-gray-700 truncate max-w-[150px]">
                      {selectedFile.name}
                    </span>
                  </div>
                ) : (
                  <label
                    htmlFor="file-input"
                    className="flex-1 p-3 text-sm font-poppins text-gray-600 cursor-pointer hover:text-yellow-600 transition-colors"
                  >
                    Pilih Gambar
                  </label>
                )}
                <input
                  id="file-input"
                  type="file"
                  accept="image/png,image/jpeg,image/gif"
                  onChange={handleImageSelect}
                  className="hidden"
                  ref={fileInputRef}
                />
                {selectedFile && (
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-600 hover:text-yellow-600"
                    onClick={() => {
                      setSelectedFile(null);
                      setMessageType('text');
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    <FaTimes aria-hidden="true" />
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center bg-white rounded-full shadow-sm border border-gray-200">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Ketik pesan..."
                  className="flex-1 p-3 text-sm font-poppins bg-transparent focus:outline-none focus:ring-2 focus:ring-yellow-300"
                />
                <button
                  type="button"
                  className="p-2 text-gray-600 hover:text-yellow-600"
                  onClick={() => setMessageType('image')}
                >
                  <FaPaperclip aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="p-2 text-gray-600 hover:text-yellow-600"
                  onClick={() => setMessageType('sticker')}
                >
                  <FaSmile aria-hidden="true" />
                </button>
              </div>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className={`py-2.5 px-4 rounded-[8px] bg-[#F47321] text-white text-xs font-bold hover:bg-[#D96218] transition-colors cursor-pointer ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? 'Mengirim...' : 'Kirim'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChatModal;
