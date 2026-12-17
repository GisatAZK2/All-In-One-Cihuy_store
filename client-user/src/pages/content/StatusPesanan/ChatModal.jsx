import React, { useState, useEffect, useRef } from 'react';
import { FaArrowLeft, FaPaperclip, FaSmile, FaTimes, FaTrashAlt } from 'react-icons/fa';
import { ArrowUpRight, MessageCircle, Package, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getStickers, sendMessage, deleteChat, requestChatSocketTicket, chatSocketUrl } from '../../../api/ChatGet';
import { formatDate, formatPrice, slugify } from '../../../utils/StatusOrderUtils';

const ChatModal = ({ isOpen, onClose, chatId, sellerId, storeName, storeImage, userId, showAlert, embedded = false, onOpenFullPage }) => {
  const navigate = useNavigate();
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
    <div className={embedded ? 'flex min-h-0 flex-1 flex-col overflow-hidden bg-white' : 'fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-3 sm:p-5'}>
      <div className={embedded ? 'flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white' : 'flex h-[min(90dvh,760px)] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#DDE5EA] bg-white shadow-2xl'}>
        <div className="p-4 bg-[#24333C] text-white flex items-center gap-3 border-b border-[#DCE3E9]">
          <button type="button" onClick={onClose} aria-label="Kembali ke daftar chat" className="rounded-md p-1 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFEEB3] transition-colors">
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
            <p className="text-xs text-white/70">Percakapan dengan toko</p>
          </div>
          {onOpenFullPage && (
            <button type="button" onClick={onOpenFullPage} aria-label="Buka chat layar penuh" title="Layar penuh" className="rounded-md p-2 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFEEB3]">
              <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleDeleteChat}
            aria-label="Hapus percakapan"
            title="Hapus percakapan"
            className="text-white hover:text-gray-200 transition-colors"
            disabled={isLoading}
          >
            <FaTrashAlt className="text-lg" aria-hidden="true" />
          </button>
        </div>
        <div
          ref={messageContainerRef}
          className="relative min-h-0 flex-1 overflow-y-auto bg-[#F4F6F7] p-4"
        >
          {isChatLoading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-50/80">
                <div className="flex flex-col items-center">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#F47321] border-t-transparent"></div>
                <p className="mt-2 text-sm text-[#526470]">Memuat chat...</p>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex max-w-xs flex-col items-center py-12 text-center">
              <MessageCircle className="h-8 w-8 text-[#8EA8C3]" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-[#24333C]">Mulai percakapan</p>
              <p className="mt-1 text-xs leading-relaxed text-[#526470]">Tanyakan ketersediaan, ukuran, atau detail produk kepada penjual.</p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`mb-4 flex ${msg.sender_type === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                    className={`max-w-[88%] p-3 rounded-xl ${
                    msg.sender_type === 'user'
                      ? 'bg-yellow-100 text-gray-900 rounded-br-none'
                      : 'bg-white text-gray-900 rounded-bl-none shadow-sm'
                  }`}
                >
                  {msg.type === 'text' && <p className="whitespace-pre-wrap break-words text-sm">{msg.body}</p>}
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
                    <div className="w-[min(270px,65vw)] overflow-hidden rounded-lg border border-[#DDE5EA] bg-white text-[#24333C]">
                      <div className="flex items-center gap-2 border-b border-[#E8EDF0] px-3 py-2">
                        <Package className="h-4 w-4 text-[#F47321]" aria-hidden="true" />
                        <span className="text-xs font-bold">Pesanan #{String(msg.body).slice(0, 8)}</span>
                      </div>
                      {(msg.meta?.items || []).slice(0, 2).map((item, index) => (
                        <div key={`${item.product_name}-${index}`} className="flex items-center gap-2 border-b border-[#E8EDF0] p-2">
                          <img src={item.product_image_url || '/placeholder-image.png'} alt="" className="h-10 w-10 rounded-md bg-[#F4F6F7] object-cover" onError={(event) => { event.currentTarget.src = '/placeholder-image.png'; }} />
                          <span className="min-w-0 flex-1 truncate text-xs">{item.product_name || 'Produk'}</span>
                          {item.quantity > 1 && <span className="text-[11px] text-[#526470]">x{item.quantity}</span>}
                        </div>
                      ))}
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <span className="text-[#526470]">Total pesanan</span>
                        <strong>Rp {formatPrice(msg.meta?.total_price || 0)}</strong>
                      </div>
                    </div>
                  )}
                  {msg.type === 'product' && (
                    <button
                      type="button"
                      onClick={() => msg.meta?.id && navigate(`/detail/produk/${slugify(msg.meta.product_name)}/${msg.meta.id}`)}
                      className="flex w-[min(270px,65vw)] items-center gap-3 rounded-lg border border-[#DDE5EA] bg-white p-2 text-left text-[#24333C] transition-colors hover:bg-[#FFF9E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
                    >
                      <img src={msg.meta?.product_image_url || '/placeholder-image.png'} alt="" className="h-14 w-14 shrink-0 rounded-md bg-[#F4F6F7] object-cover" onError={(event) => { event.currentTarget.src = '/placeholder-image.png'; }} />
                      <span className="min-w-0">
                        <span className="block line-clamp-2 text-xs font-bold">{msg.meta?.product_name || 'Produk'}</span>
                        <span className="mt-1 block text-xs text-[#F47321]">Rp {formatPrice(msg.meta?.product_price || 0)}</span>
                      </span>
                      <ShoppingBag className="h-4 w-4 shrink-0 text-[#526470]" aria-hidden="true" />
                    </button>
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
        <div className="border-t border-[#DDE5EA] bg-white p-3 sm:p-4">
          <form onSubmit={handleSendMessage} className="flex flex-col gap-2">
            {messageType === 'sticker' ? (
                <div className="relative flex items-center rounded-lg border border-[#DDE5EA] bg-white">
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
                <div className="relative flex h-12 items-center rounded-lg border border-[#DDE5EA] bg-white">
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
              <div className="flex items-center rounded-lg border border-[#DDE5EA] bg-white">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Tulis pesan untuk penjual..."
                  aria-label="Pesan untuk penjual"
                  className="min-w-0 flex-1 rounded-l-lg bg-transparent p-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F47321]"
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
              className={`min-h-11 rounded-lg bg-[#F47321] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#D96218] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24333C] focus-visible:ring-offset-2 cursor-pointer ${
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
