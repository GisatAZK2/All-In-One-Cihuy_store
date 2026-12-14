import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, X, Image, Smile } from 'lucide-react';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import { showError } from '../../../ui/SwetAlert';
import { translations } from '../../../translations/ChatTranslate';
import useMessages from '../../../hooks/chat/useMessage';
import { normalizeImageUrl, getButtonStyles } from '../../../utils/ChatUtils';
import { sendMessage } from '../../../api/ChatGet';

// Component for rendering individual chat messages
const Message = ({ msg, currentLanguage, setSelectedImage, currentTheme }) => {
  const [isLoading, setIsLoading] = useState(false);

  // Format price for display
  const formatPrice = (price) => (price == null ? '0' : price.toLocaleString('id-ID'));

  // Parse message metadata
  const meta = React.useMemo(() => {
    try {
      return msg.meta ? (typeof msg.meta === 'string' ? JSON.parse(msg.meta) : msg.meta) : null;
    } catch (error) {
      console.error('Error parsing meta:', error, { msg });
      return null;
    }
  }, [msg]);

  // Render message content based on type
  const renderContent = () => {
    if (msg.type === 'sticker') {
      if (!meta?.sticker_image_url) {
        return (
          <div className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].stickerNotAvailable || 'Stiker tidak tersedia'}
          </div>
        );
      }
      const stickerImage = normalizeImageUrl(meta.sticker_image_url);
      return (
        <img
          src={stickerImage}
          alt={meta.sticker_name || translations[currentLanguage].sticker}
          className="w-20 h-20 object-contain rounded-md"
          onError={(e) => {
            e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
          }}
          loading="lazy"
        />
      );
    } else if (msg.type === 'order' && meta) {
      const orderId = meta.id || msg.body || 'N/A';
      const totalPrice = meta.total_price || 0;
      const orderStatus = meta.status || translations[currentLanguage].unknownStatus;
      const productImage = normalizeImageUrl(meta.items?.[0]?.product_image_url);
      const productName = meta.items?.[0]?.product_name;
      const quantity = meta.items?.[0]?.quantity;

      return (
        <div className={`p-4 rounded-xl shadow-md border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {productImage ? (
            <img
              src={productImage}
              alt={productName || translations[currentLanguage].product}
              className="w-16 h-16 object-cover rounded-md mb-3 cursor-pointer transition-transform hover:scale-105"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
              }}
              onClick={() => setSelectedImage({ url: productImage, title: productName || translations[currentLanguage].product })}
              loading="lazy"
            />
          ) : (
            <div className={`w-16 h-16 rounded-md mb-3 flex items-center justify-center ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <span className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No Image</span>
            </div>
          )}
          <p className={`font-semibold text-sm ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>Order ID: {orderId}</p>
          {productName && (
            <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              {translations[currentLanguage].product}: {productName} (x{quantity || 1})
            </p>
          )}
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].total}: Rp {formatPrice(totalPrice)}
          </p>
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].status}: {orderStatus}
          </p>
          <Link
            to="/orders"
            className={`${getButtonStyles(currentTheme, 'yellow', false)} mt-3 text-xs`}
            aria-label={translations[currentLanguage].viewDetails}
          >
            {translations[currentLanguage].viewDetails}
          </Link>
        </div>
      );
    } else if (msg.type === 'image') {
      const imageUrl = normalizeImageUrl(meta?.url || msg.body);
      return (
        <img
          src={imageUrl}
          alt={translations[currentLanguage].chatImage}
          className="max-w-full h-auto rounded-md max-h-48 cursor-pointer transition-transform hover:scale-105"
          onError={(e) => {
            e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
          }}
          onClick={() => setSelectedImage({ url: imageUrl, title: translations[currentLanguage].chatImage })}
          loading="lazy"
        />
      );
    } else if (msg.type === 'product' && meta) {
      const productImages = Array.isArray(meta.product_image_url) 
        ? meta.product_image_url 
        : typeof meta.product_image_url === 'string' 
          ? [meta.product_image_url] 
          : [];
      const cleanedProductImage = normalizeImageUrl(productImages[0]);

      return (
        <div className={`p-4 rounded-xl shadow-md border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          {cleanedProductImage ? (
            <img
              src={cleanedProductImage}
              alt={meta.product_name}
              className="w-16 h-16 object-cover rounded-md mb-3 cursor-pointer transition-transform hover:scale-105"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
              }}
              onClick={() => setSelectedImage({ url: cleanedProductImage, title: meta.product_name })}
              loading="lazy"
            />
          ) : (
            <div className={`w-16 h-16 rounded-md mb-3 flex items-center justify-center ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
              <span className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No Image</span>
            </div>
          )}
          <p className={`font-semibold text-sm ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>{meta.product_name}</p>
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].price}: Rp {formatPrice(meta.product_price)}
          </p>
        </div>
      );
    } else if (msg.type === 'variant' && meta) {
      const imagesHtml = Array.isArray(meta.variant_image_url) 
        ? meta.variant_image_url 
        : [meta.variant_image_url].filter(Boolean);

      return (
        <div className={`p-4 rounded-xl shadow-md border ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <div className="flex flex-wrap">
            {imagesHtml.map((url, index) => {
              const cleanedUrl = normalizeImageUrl(url);
              return cleanedUrl ? (
                <img
                  key={index}
                  src={cleanedUrl}
                  alt={meta.variant_name}
                  className="w-16 h-16 object-cover rounded-md m-1 cursor-pointer transition-transform hover:scale-105"
                  onError={(e) => {
                    e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
                  }}
                  onClick={() => setSelectedImage({ url: cleanedUrl, title: meta.variant_name })}
                  loading="lazy"
                />
              ) : (
                <div
                  key={index}
                  className={`w-16 h-16 rounded-md m-1 flex items-center justify-center ${currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}
                >
                  <span className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>No Image</span>
                </div>
              );
            })}
          </div>
          <p className={`font-semibold text-sm ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>{meta.variant_name}</p>
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].price}: Rp {formatPrice(meta.variant_price)}
          </p>
          <p className={`text-xs ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            {translations[currentLanguage].productId}: {meta.product_id}
          </p>
        </div>
      );
    }
    return <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-200' : 'text-gray-800'}`}>{msg.body}</p>;
  };

  return (
    <div className={`mb-4 flex ${msg.sender_type === 'seller' ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] sm:max-w-[70%] p-4 rounded-xl shadow-md transition-all duration-200 ${
          msg.sender_type === 'seller'
            ? 'bg-yellow-400 text-gray-800 rounded-br-none'
            : currentTheme === 'dark'
            ? 'bg-gray-700 border-gray-600 text-gray-200 rounded-bl-none'
            : 'bg-gray-100 border-gray-200 text-gray-800 rounded-bl-none'
        }`}
      >
        {renderContent()}
        <p className={`text-xs mt-2 opacity-70 ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
          {new Date(msg.created_at).toLocaleTimeString(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
};

// Main Messages component
const Messages = () => {
  const {
    chats,
    selectedChat,
    messages,
    newMessage,
    messageType,
    selectedFile,
    selectedSticker,
    stickers,
    isLoading,
    isChatListOpen,
    newMessageChats,
    currentTheme,
    currentLanguage,
    selectedImage,
    isHistoryLoading,
    historyError,
    retryHistory,
    setSelectedFile,
    setSelectedImage,
    setSelectedChat,
    setNewMessage,
    setMessageType,
    setSelectedSticker,
    setIsChatListOpen,
    setMessages,
    stickerPickerRef,
    messagesEndRef,
    handleCloseChat,
    handleSendMessage,
    setIsLoading,
  } = useMessages();

  // Chat header component
  const ChatHeader = () => (
    <div
      className={`sticky top-0 z-10 p-4 flex items-center justify-between shadow-md border-b ${
        currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}
    >
      <div className="flex items-center gap-3">
        <button
          className={`sm:hidden ${currentTheme === 'dark' ? 'text-gray-200 hover:text-yellow-400' : 'text-gray-800 hover:text-yellow-500'}`}
          onClick={() => setIsChatListOpen(true)}
          aria-label={translations[currentLanguage].backToChatList}
        >
          <MessageSquare className="h-5 w-5" />
        </button>
        <img
          src={normalizeImageUrl(selectedChat.avatar)}
          alt={selectedChat.username || translations[currentLanguage].customer}
          className="w-10 h-10 rounded-full object-cover"
          onError={(e) => {
            e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
          }}
          loading="lazy"
        />
        <div>
          <h2 className={`text-base font-semibold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
            {selectedChat.username || translations[currentLanguage].customer}
          </h2>
        </div>
      </div>
      <button
        onClick={handleCloseChat}
        disabled={isLoading}
        className={`p-2 ${currentTheme === 'dark' ? 'text-gray-200 hover:text-gray-400' : 'text-gray-800 hover:text-gray-600'}`}
        aria-label={translations[currentLanguage].closeChat}
      >
        <X className="h-5 w-5" />
      </button>
    </div>
  );

  // Chat list header component
  const ChatListHeader = () => (
    <div className="flex justify-between items-center mb-4">
      <h2 className={`text-lg font-bold ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'} flex items-center`}>
        <MessageSquare className="mr-2 h-5 w-5" /> {translations[currentLanguage].customerChat}
      </h2>
      {selectedChat && (
        <button
          className={`sm:hidden ${currentTheme === 'dark' ? 'text-gray-200 hover:text-yellow-400' : 'text-gray-800 hover:text-yellow-500'}`}
          onClick={handleCloseChat}
          aria-label={translations[currentLanguage].closeChat}
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );

  // Handle sticker selection and sending
  const handleStickerClick = async (stickerId) => {
    if (!selectedChat) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: translations[currentLanguage].noChatSelected || 'Chat tidak dipilih.',
      });
      return;
    }

    setIsLoading(true);
    const tempId = `temp-${Date.now()}`;
    const selectedStickerObj = stickers.find((s) => s.id === stickerId);
    if (!selectedStickerObj) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: translations[currentLanguage].invalidSticker || 'Stiker tidak valid.',
      });
      setIsLoading(false);
      return;
    }

    const label = selectedStickerObj.sticker_name || selectedStickerObj.name || translations[currentLanguage].sticker;
    const optimisticMessage = {
      id: tempId,
      chat_id: selectedChat.id,
      sender_type: 'seller',
      type: 'sticker',
      body: stickerId,
      meta: {
        sticker_id: stickerId,
        sticker_image_url: normalizeImageUrl(selectedStickerObj.image_url),
        sticker_name: label,
      },
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    const formData = new FormData();
    formData.append('chat_id', selectedChat.id);
    formData.append('sender_type', 'seller');
    formData.append('type', 'sticker');
    formData.append('body', stickerId);
    formData.append(
      'meta',
      JSON.stringify({
        sticker_id: stickerId,
        sticker_image_url: normalizeImageUrl(selectedStickerObj.image_url),
        sticker_name: label,
      })
    );

    try {
      const response = await sendMessage(formData);
      setMessages((prev) => {
        const alreadyExists = prev.some((m) => m.id === response.id);
        if (alreadyExists) return prev.filter((m) => m.id !== tempId);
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
      setSelectedSticker('');
      setMessageType('text');
    } catch (err) {
      showError({
        title: translations[currentLanguage].errorMessage,
        text: err.message || translations[currentLanguage].errorSendMessage || 'Gagal mengirim stiker.',
      });
      setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`flex h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Chat List Section */}
      <div
        className={`${
          isChatListOpen || !selectedChat ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'
        } sm:block w-full sm:w-80 max-w-[350px] ${
          currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
        } shadow-md p-4 flex flex-col absolute sm:static z-20 h-full transition-transform duration-300 border-r`}
      >
        <ChatListHeader />
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border animate-pulse ${
                    currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : chats.length === 0 ? (
            <div
              className={`rounded-lg border border-dashed p-6 text-center shadow-md ${
                currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
              }`}
            >
              <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-3 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
                <MessageSquare className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
              </div>
              <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {translations[currentLanguage].noChats}
              </p>
            </div>
          ) : (
            chats.map((chat) => (
              <div
                key={chat.id}
                className={`relative flex items-center p-3 rounded-lg cursor-pointer mb-2 border ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                } ${selectedChat?.id === chat.id ? 'bg-yellow-300' : 'hover:bg-yellow-100'}`}
                onClick={() => {
                  setSelectedChat(chat);
                  setIsChatListOpen(false);
                }}
                role="button"
                aria-label={`Open chat with ${chat.username || translations[currentLanguage].customer}`}
              >
                <img
                  src={normalizeImageUrl(chat.avatar)}
                  alt={chat.username || translations[currentLanguage].customer}
                  className="w-10 h-10 rounded-full object-cover mr-3"
                  onError={(e) => {
                    e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
                  }}
                  loading="lazy"
                />
                <div className="flex-1">
                  <p className={`font-semibold text-sm ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'} truncate`}>
                    {chat.username || translations[currentLanguage].customer}
                  </p>
                </div>
                {newMessageChats.has(chat.id) && (
                  <span className="absolute top-2 right-2 h-3 w-3 bg-red-500 rounded-full"></span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Messages Section */}
      {selectedChat && (
        <div className="flex-1 flex flex-col">
          <ChatHeader />
          <div
            className={`flex-1 overflow-y-auto p-4 ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}
            style={{
              backgroundImage: 'url("/chat-bg-pattern.png")',
              backgroundBlendMode: 'overlay',
              minHeight: '0',
              height: 'calc(100vh - 80px - 80px)',
            }}
          >
            {isHistoryLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, index) => (
                  <div key={index} className={`flex ${index % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                    <div
                      className={`max-w-[70%] p-4 rounded-xl shadow-md animate-pulse ${
                        index % 2 === 0
                          ? currentTheme === 'dark'
                            ? 'bg-gray-700 border-gray-600'
                            : 'bg-gray-100 border-gray-200'
                          : 'bg-yellow-400'
                      }`}
                    >
                      <div className="h-4 w-3/4 bg-gray-200 rounded"></div>
                      <div className="h-3 w-1/4 bg-gray-200 rounded mt-2"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : historyError && messages.length === 0 ? (
              <div className={`rounded-lg border p-6 text-center mt-10 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-200 text-gray-700'}`}>
                <p className="text-sm">{historyError}</p>
                <button
                  type="button"
                  onClick={retryHistory}
                  className="mt-3 text-sm font-medium text-blue-600 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {translations[currentLanguage].retry}
                </button>
              </div>
            ) : messages.length === 0 ? (
              <div
                className={`rounded-lg border border-dashed p-6 text-center shadow-md mt-10 ${
                  currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                }`}
              >
                <div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-3 ${currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'}`}>
                  <MessageSquare className={`h-6 w-6 ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
                </div>
                <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  {translations[currentLanguage].noMessages}
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <Message
                  key={msg.id}
                  msg={msg}
                  currentLanguage={currentLanguage}
                  setSelectedImage={setSelectedImage}
                  currentTheme={currentTheme}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Form */}
          <form
            className={`sticky bottom-0 z-10 p-4 ${
              currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
            } border-t flex items-center gap-3 shadow-md`}
            onSubmit={handleSendMessage}
          >
            <div className="relative flex-1">
              {messageType === 'sticker' && (
                <div
                  ref={stickerPickerRef}
                  className={`absolute bottom-16 left-0 w-full max-h-48 overflow-y-auto p-4 border rounded-xl shadow-md ${
                    currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-center mb-3">
                    <span className={`text-sm font-medium ${currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-800'}`}>
                      {translations[currentLanguage].selectSticker}
                    </span>
                    <button
                      type="button"
                      onClick={() => setMessageType('text')}
                      className={`p-1 ${currentTheme === 'dark' ? 'text-gray-200 hover:text-gray-400' : 'text-gray-600 hover:text-gray-800'}`}
                      aria-label={translations[currentLanguage].closeSticker}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {stickers.map((sticker) => (
                      <div
                        key={sticker.id}
                        className={`cursor-pointer p-1 rounded-md ${
                          selectedSticker === sticker.id ? 'border-2 border-yellow-400' : 'hover:bg-yellow-100'
                        }`}
                        onClick={() => handleStickerClick(sticker.id)}
                      >
                        <img
                          src={normalizeImageUrl(sticker.image_url)}
                          alt={sticker.sticker_name || sticker.name}
                          className="w-16 h-16 object-cover rounded-md"
                          onError={(e) => {
                            e.currentTarget.src = 'https://placehold.co/400x400?text=No+Image';
                          }}
                          loading="lazy"
                        />
                        <p className={`text-xs text-center mt-1 truncate ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                          {sticker.sticker_name || sticker.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {messageType === 'image' ? (
                <input
                  key="chat-file-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className={`w-full p-3 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${
                    currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-200' : 'bg-white border-gray-200 text-gray-800'
                  }`}
                  aria-label={translations[currentLanguage].uploadImage}
                />
              ) : (
                <input
                  key="chat-text-input"
                  type="text"
                  value={newMessage ?? ''}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder={translations[currentLanguage].typeMessage}
                  className={`w-full p-3 border rounded-full text-sm focus:ring-2 focus:ring-yellow-400 focus:border-yellow-400 ${
                    currentTheme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-200 placeholder-gray-500' : 'bg-white border-gray-200 text-gray-800 placeholder-gray-400'
                  }`}
                  aria-label={translations[currentLanguage].typeMessage}
                />
              )}
            </div>
            <button
              type="button"
              className={`p-2 ${currentTheme === 'dark' ? 'text-gray-200 hover:text-yellow-400' : 'text-gray-600 hover:text-yellow-500'}`}
              onClick={() => setMessageType(messageType === 'sticker' ? 'text' : 'sticker')}
              aria-label={messageType === 'sticker' ? translations[currentLanguage].closeSticker : translations[currentLanguage].selectSticker}
            >
              <Smile className="h-5 w-5" />
            </button>
            {messageType !== 'sticker' && (
              <button
                type="button"
                className={`p-2 ${currentTheme === 'dark' ? 'text-gray-200 hover:text-yellow-400' : 'text-gray-600 hover:text-yellow-500'}`}
                onClick={() => setMessageType(messageType === 'image' ? 'text' : 'image')}
                aria-label={messageType === 'image' ? translations[currentLanguage].typeMessage : translations[currentLanguage].uploadImage}
              >
                <Image className="h-5 w-5" />
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading || (!newMessage.trim() && !selectedFile && !selectedSticker)}
              className={getButtonStyles(currentTheme, 'yellow', isLoading || (!newMessage.trim() && !selectedFile && !selectedSticker))}
              aria-label={translations[currentLanguage].sendMessage}
            >
              {isLoading ? (
                <div className="animate-spin h-5 w-5 border-2 border-gray-800 border-t-transparent rounded-full"></div>
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Image Popup */}
      {selectedImage && (
        <ImagePopupZoom
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          theme={currentTheme}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </div>
  );
};

export default Messages;
