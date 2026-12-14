import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllOrders, getOrderById, submitRating, confirmOrderReceipt, deleteOrder, getAllPendingPayments } from '../../api/CartGet';
import { getChatList, sendMessage } from '../../api/ChatGet';
import { debounce } from '../../utils/Menu/MenustatusPesananUtils';

export const useStatusPesanan = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState({
    orderId: null,
    details: null,
    loading: false,
    showRating: false,
    showChat: false,
    chatId: null,
    sellerId: null,
    storeName: null,
    storeImage: null,
    alert: null,
    hasSeenModal: localStorage.getItem('hasSeenOrderDetailsModal') === 'true',
  });
  const [ratingState, setRatingState] = useState({
    data: [],
    loading: false,
    error: null,
    success: false,
  });
  const [buttonLoading, setButtonLoading] = useState({});
  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [countdown, setCountdown] = useState(null);

  const showAlert = useCallback((type, title, message) => {
    setModalState((prev) => ({ ...prev, alert: { type, title, message } }));
  }, []);

  const clearAlert = useCallback(() => {
    setModalState((prev) => ({ ...prev, alert: null }));
  }, []);

  const loadOrders = useCallback(async () => {
    const userId = localStorage.getItem('userId');
    if (!userId) {
      showAlert('error', 'Gagal', 'Harap login untuk melihat pesanan.');
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      const [allOrdersResponse, pendingPaymentsResponse] = await Promise.all([
        getAllOrders(),
        getAllPendingPayments(),
      ]);

      const validOrders = (allOrdersResponse.orders || []).filter((order) => {
        const isValid = order.id && Array.isArray(order.order_items) && order.order_items.length > 0 && typeof order.total_price === 'number';
        return isValid && ['pending', 'sedang di kemas', 'sedang di antar', 'siap di ambil', 'diterima', 'diterima oleh pembeli'].includes(order.status);
      });

      const validPendingPayments = (pendingPaymentsResponse.data || []).filter((order) => {
        const isValid = order.id && Array.isArray(order.order_items) && order.order_items.length > 0 && typeof order.total_price === 'number' && order.status === 'pending';
        return isValid;
      });

      const combinedOrders = [...validOrders, ...validPendingPayments].reduce((acc, order) => {
        if (!acc.find((o) => o.id === order.id)) {
          acc.push(order);
        }
        return acc;
      }, []).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setOrders(combinedOrders);
      if (combinedOrders.length === 0 && (allOrdersResponse.orders?.length > 0 || pendingPaymentsResponse.data?.length > 0)) {
        showAlert('warning', 'Peringatan', 'Beberapa pesanan tidak valid dan telah difilter. Silakan hubungi dukungan jika masalah berlanjut.');
      }
    } catch (err) {
      showAlert('error', 'Gagal', err.message || 'Gagal memuat pesanan.');
    } finally {
      setLoading(false);
    }
  }, [navigate, showAlert]);

  const debouncedLoadOrders = useCallback(debounce(loadOrders, 300), [loadOrders]);

  useEffect(() => {
    const savedOrderId = localStorage.getItem('deletingOrderId');
    const savedCountdown = localStorage.getItem('countdown');
    if (savedOrderId && savedCountdown) {
      setDeletingOrderId(savedOrderId);
      setCountdown(parseInt(savedCountdown, 10));
    }
    debouncedLoadOrders();
  }, [debouncedLoadOrders]);

  useEffect(() => {
    let timer;
    if (deletingOrderId && countdown > 0) {
      timer = setInterval(() => {
        setCountdown((prev) => {
          const newCountdown = prev - 1;
          localStorage.setItem('countdown', newCountdown);
          return newCountdown;
        });
      }, 1000);
    } else if (deletingOrderId && countdown === 0) {
      handleDeleteOrder(deletingOrderId);
    }
    return () => clearInterval(timer);
  }, [deletingOrderId, countdown]);

  const cancelDelete = useCallback(() => {
    setDeletingOrderId(null);
    setCountdown(null);
    setButtonLoading((prev) => ({ ...prev, [deletingOrderId + '_delete']: false }));
    localStorage.removeItem('deletingOrderId');
    localStorage.removeItem('countdown');
  }, [deletingOrderId]);

  const openOrderDetails = useCallback(
    async (orderId) => {
      setModalState((prev) => ({ ...prev, orderId, loading: true, details: null }));
      try {
        const response = await getOrderById(orderId);
        const order = response.order;
        if (!order || !order.id || !Array.isArray(order.order_items) || order.order_items.length === 0) {
          throw new Error('Pesanan tidak valid atau data tidak lengkap.');
        }
        setModalState((prev) => ({
          ...prev,
          details: {
            ...order,
            payment_info: order.payment_info || { 
              channel_code: order.payment_method === 'cod' ? 'Bayar di Tempat' : 'Tidak Diketahui',
              status: order.payment_status || 'pending',
              expiry_date: order.confirm_deadline || null,
              channel_category: order.payment_method === 'cod' ? 'Cash on Delivery' : 'Tidak Diketahui',
              invoice_url: null,
            },
            buyer_address: order.buyer_address || {},
          },
          loading: false,
        }));
        setRatingState((prev) => ({
          ...prev,
          data: (order.order_items || []).map((item) => ({
            orderItemId: item.orderItemId,
            rating: 0,
            reviewText: '',
            images: [],
            hasRated: item.hasRated || order.is_rated || false,
          })),
        }));
      } catch (err) {
        showAlert('error', 'Gagal', err.message || 'Gagal memuat detail pesanan.');
        setModalState((prev) => ({ ...prev, loading: false, details: null }));
      }
    },
    [showAlert]
  );

  const openChatModal = useCallback(
    async (orderId) => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) {
        showAlert('error', 'Gagal', 'Pesanan tidak ditemukan.');
        return;
      }

      const userId = localStorage.getItem('userId');
      if (!userId) {
        showAlert('error', 'Gagal', 'Harap login untuk memulai chat.');
        navigate('/login');
        return;
      }

      setModalState((prev) => ({ ...prev, loading: true }));
      setButtonLoading((prev) => ({ ...prev, [orderId + '_chat']: true }));
      try {
        const chatList = await getChatList();
        const existingChat = chatList.find(
          (chat) => chat.seller_id === order.seller_id && chat.type === 'seller'
        );

        let chatId = existingChat?.id;
        let storeName = existingChat?.store_name || order.seller_full_address?.split(',')[0] || 'Penjual';
        let storeImage = existingChat?.store_image_url || '/placeholder-store.png';

        if (!chatId) {
          const response = await sendMessage({
            sender_type: 'user',
            body: order.id.toString(),
            type: 'order',
          });
          chatId = response.chat_id;
          const updatedChatList = await getChatList();
          const newChat = updatedChatList.find((chat) => chat.id === chatId);
          storeName = newChat?.store_name || storeName;
          storeImage = newChat?.store_image_url || storeImage;
        }

        setModalState((prev) => ({
          ...prev,
          showChat: true,
          chatId,
          sellerId: order.seller_id,
          storeName,
          storeImage,
          loading: false,
        }));
      } catch (err) {
        showAlert('error', 'Gagal', err.message || 'Gagal memulai chat.');
      } finally {
        setModalState((prev) => ({ ...prev, loading: false }));
        setButtonLoading((prev) => ({ ...prev, [orderId + '_chat']: false }));
      }
    },
    [orders, navigate, showAlert]
  );

  const closeModal = useCallback(() => {
    setModalState({
      orderId: null,
      details: null,
      loading: false,
      showRating: false,
      showChat: false,
      chatId: null,
      sellerId: null,
      storeName: null,
      storeImage: null,
      alert: null,
      hasSeenModal: localStorage.getItem('hasSeenOrderDetailsModal') === 'true',
    });
    setRatingState({ data: [], loading: false, error: null, success: false });
    setButtonLoading({});
  }, []);

  const handleRatingChange = useCallback((orderItemId, field, value) => {
    setRatingState((prev) => ({
      ...prev,
      data: prev.data.map((item) => (item.orderItemId === orderItemId ? { ...item, [field]: value } : item)),
    }));
  }, []);

  const handleImageUpload = useCallback((orderItemId, files) => {
    const validFiles = Array.from(files).filter((file) => {
      if (!file.type.startsWith('image/')) {
        setRatingState((prev) => ({ ...prev, error: 'Hanya file gambar yang diperbolehkan.' }));
        return false;
      }
      if (file.size > 5 * 1024 * 1024) {
        setRatingState((prev) => ({ ...prev, error: 'Ukuran gambar maksimal 5MB.' }));
        return false;
      }
      return true;
    });
    setRatingState((prev) => ({
      ...prev,
      data: prev.data.map((item) =>
        item.orderItemId === orderItemId ? { ...item, images: validFiles } : item
      ),
    }));
  }, []);

  const handleSubmitRating = useCallback(
    async () => {
      if (!modalState.details) return;

      if (modalState.details.status !== 'diterima oleh pembeli') {
        showAlert('error', 'Gagal', 'Rating hanya untuk pesanan yang sudah diterima oleh pembeli.');
        return;
      }

      if (modalState.details.is_rated || ratingState.data.every((item) => item.hasRated)) {
        showAlert('error', 'Gagal', 'Pesanan ini sudah dirating.');
        return;
      }

      const validRatings = ratingState.data.filter((item) => !item.hasRated && item.rating >= 1 && item.rating <= 5);
      if (!validRatings.length) {
        showAlert('error', 'Gagal', 'Berikan rating 1-5 untuk setidaknya satu item.');
        return;
      }

      setRatingState((prev) => ({ ...prev, loading: true }));
      try {
        const ratings = validRatings.map((item) => ({
          orderItemId: item.orderItemId,
          rating: item.rating,
          reviewText: item.reviewText || '',
          images: (item.images || []).map((img) => img.name),
        }));
        const imageFiles = validRatings.flatMap((item) => item.images || []);

        setOrders((prev) =>
          prev.map((order) =>
            order.id === modalState.orderId
              ? {
                  ...order,
                  is_rated: true,
                  order_items: order.order_items.map((item) => ({
                    ...item,
                    hasRated: ratings.some((r) => r.orderItemId === item.orderItemId) || item.hasRated,
                  })),
                }
              : order
          )
        );
        setModalState((prev) => ({
          ...prev,
          details: {
            ...prev.details,
            is_rated: true,
            order_items: prev.details.order_items.map((item) => ({
              ...item,
              hasRated: ratings.some((r) => r.orderItemId === item.orderItemId) || item.hasRated,
            })),
          },
        }));

        await submitRating(modalState.orderId, ratings, imageFiles);
        showAlert('success', 'Berhasil', 'Rating berhasil disimpan.');
        setRatingState((prev) => ({ ...prev, success: true, loading: false }));
      } catch (err) {
        setOrders((prev) =>
          prev.map((order) =>
            order.id === modalState.orderId
              ? {
                  ...order,
                  is_rated: false,
                  order_items: order.order_items.map((item) => ({
                    ...item,
                    hasRated: false,
                  })),
                }
              : order
          )
        );
        setModalState((prev) => ({
          ...prev,
          details: {
            ...prev.details,
            is_rated: false,
            order_items: prev.details.order_items.map((item) => ({
              ...item,
              hasRated: false,
            })),
          },
        }));

        const errorMessage =
          err.message === 'Harap login terlebih dahulu.'
            ? (navigate('/login'), 'Harap login terlebih dahulu.')
            : err.message === 'Anda tidak memiliki akses ke pesanan ini.'
            ? 'Anda tidak memiliki akses ke pesanan ini.'
            : err.message || 'Gagal mengirim rating.';
        showAlert('error', 'Gagal', errorMessage);
        setRatingState((prev) => ({ ...prev, loading: false }));
      }
    },
    [modalState, ratingState, showAlert, navigate]
  );

  const handleConfirmReceipt = useCallback(
    async (orderId) => {
      setButtonLoading((prev) => ({ ...prev, [orderId + '_confirm']: true }));
      try {
        const order = orders.find((o) => o.id === orderId);
        if (!order) throw new Error('Pesanan tidak ditemukan.');

        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'diterima oleh pembeli',
                  rating_deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                  confirm_by_buyers_deadline: null,
                }
              : o
          )
        );
        if (modalState.orderId === orderId) {
          setModalState((prev) => ({
            ...prev,
            details: {
              ...prev.details,
              status: 'diterima oleh pembeli',
              rating_deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
              confirm_by_buyers_deadline: null,
            },
          }));
        }

        const response = await confirmOrderReceipt(orderId);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: response.order.status,
                  rating_deadline: response.order.rating_deadline,
                  confirm_by_buyers_deadline: response.order.confirm_by_buyers_deadline,
                }
              : o
          )
        );
        if (modalState.orderId === orderId) {
          setModalState((prev) => ({
            ...prev,
            details: {
              ...prev.details,
              status: response.order.status,
              rating_deadline: response.order.rating_deadline,
              confirm_by_buyers_deadline: response.order.confirm_by_buyers_deadline,
            },
          }));
        }
        showAlert('success', 'Berhasil', 'Pesanan berhasil dikonfirmasi.');
      } catch (err) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: orders.find((o) => o.id === orderId)?.status || o.status,
                  rating_deadline: orders.find((o) => o.id === orderId)?.rating_deadline || o.rating_deadline,
                  confirm_by_buyers_deadline:
                    orders.find((o) => o.id === orderId)?.confirm_by_buyers_deadline ||
                    o.confirm_by_buyers_deadline,
                }
              : o
          )
        );
        if (modalState.orderId === orderId) {
          setModalState((prev) => ({
            ...prev,
            details: {
              ...prev.details,
              status: orders.find((o) => o.id === orderId)?.status || prev.details.status,
              rating_deadline:
                orders.find((o) => o.id === orderId)?.rating_deadline || prev.details.rating_deadline,
              confirm_by_buyers_deadline:
                orders.find((o) => o.id === orderId)?.confirm_by_buyers_deadline ||
                prev.details.confirm_by_buyers_deadline,
            },
          }));
        }

        const errorMessage = (() => {
          if (err.message === '❌ Harus login.') {
            navigate('/login');
            return 'Harap login terlebih dahulu.';
          }
          if (err.message === '⚠️ Tidak punya akses ke order ini.') return 'Anda tidak memiliki akses ke pesanan ini.';
          if (err.message === '❌ Order tidak ditemukan.') return 'Pesanan tidak ditemukan.';
          if (
            err.message === '⚠️ Hanya order yang sedang diantar atau siap diambil yang dapat dikonfirmasi.' ||
            err.message === '⚠️ Hanya order yang sudah diantar oleh penjual / sudah diambil.'
          ) {
            return 'Pesanan sudah dikonfirmasi.';
          }
          return err.message || 'Gagal mengkonfirmasi penerimaan.';
        })();
        showAlert('error', 'Gagal', errorMessage);
      } finally {
        setButtonLoading((prev) => ({ ...prev, [orderId + '_confirm']: false }));
      }
    },
    [orders, modalState, navigate, showAlert]
  );

  const handleDeleteOrder = useCallback(
    async (orderId) => {
      setButtonLoading((prev) => ({ ...prev, [orderId + '_delete']: true }));
      try {
        const order = orders.find((o) => o.id === orderId);
        if (!order) throw new Error('Pesanan tidak ditemukan.');
        if (order.status !== 'diterima oleh pembeli') {
          throw new Error('Hanya pesanan yang diterima oleh pembeli yang dapat dihapus.');
        }
        if (!order.is_rated) {
          throw new Error('Harap beri rating pada pesanan sebelum menghapus.');
        }

        setOrders((prev) => prev.filter((o) => o.id !== orderId));
        if (modalState.orderId === orderId) {
          setModalState((prev) => ({
            ...prev,
            orderId: null,
            details: null,
            loading: false,
            showRating: false,
            showChat: false,
            chatId: null,
            sellerId: null,
            storeName: null,
            storeImage: null,
            alert: null,
          }));
        }

        await deleteOrder(orderId);
        showAlert('success', 'Berhasil', 'Pesanan berhasil dihapus.');
      } catch (err) {
        const originalOrder = orders.find((o) => o.id === orderId);
        if (originalOrder) {
          setOrders((prev) => [...prev, originalOrder].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)));
        }
        if (modalState.orderId === orderId && originalOrder) {
          setModalState((prev) => ({
            ...prev,
            orderId,
            details: originalOrder,
            loading: false,
            showRating: false,
            showChat: false,
            chatId: null,
            sellerId: null,
            storeName: null,
            storeImage: null,
            alert: null,
          }));
        }

        const errorMessage = (() => {
          if (err.message === '❌ Harus login.') {
            navigate('/login');
            return 'Harap login terlebih dahulu.';
          }
          if (err.message === '⚠️ Tidak punya akses ke order ini.') return 'Anda tidak memiliki akses ke pesanan ini.';
          if (err.message === '❌ Order tidak ditemukan.') return 'Pesanan tidak ditemukan.';
          if (err.message === 'Harap beri rating pada pesanan sebelum menghapus.') {
            return 'Harap beri rating pada pesanan sebelum menghapus.';
          }
          if (err.message.includes('Hanya pesanan yang diterima oleh pembeli')) return err.message;
          return err.message || 'Gagal menghapus pesanan.';
        })();
        showAlert('error', 'Gagal', errorMessage);
      } finally {
        setButtonLoading((prev) => ({ ...prev, [orderId + '_delete']: false }));
        setDeletingOrderId(null);
        setCountdown(null);
        localStorage.removeItem('deletingOrderId');
        localStorage.removeItem('countdown');
      }
    },
    [orders, modalState, navigate, showAlert]
  );

  const initiateDelete = useCallback(
    (orderId) => {
      setDeletingOrderId(orderId);
      setCountdown(20);
      setButtonLoading((prev) => ({ ...prev, [orderId + '_delete']: true }));
      localStorage.setItem('deletingOrderId', orderId);
      localStorage.setItem('countdown', 20);
    },
    []
  );

  return {
    orders,
    loading,
    modalState,
    ratingState,
    buttonLoading,
    deletingOrderId,
    countdown,
    setModalState,
    openOrderDetails,
    openChatModal,
    closeModal,
    handleRatingChange,
    handleImageUpload,
    handleSubmitRating,
    handleConfirmReceipt,
    initiateDelete,
    cancelDelete,
  };
};