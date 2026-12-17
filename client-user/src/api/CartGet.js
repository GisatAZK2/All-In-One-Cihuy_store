const APP_URL = ((import.meta.env.VITE_API_URL || import.meta.env.NEXT_PUBLIC_API_URL) || '');
const API_KEY = ((import.meta.env.VITE_API_KEY || import.meta.env.NEXT_PUBLIC_API_KEY) || '');

const HEADERS = {
  'x-api-key': API_KEY,
  'Content-Type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
};

export async function GetMenuKeranjang() {
  try {
    const response = await fetch(`${APP_URL}/cart/cart`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/cart/cart`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 403) {
        throw new Error('Autentikasi gagal: Cookie tidak valid atau tidak ada.');
      } else if (response.status === 500) {
        throw new Error('❌ Kesalahan server: Tidak dapat mengambil data keranjang.');
      } else {
        throw new Error(`Gagal mengambil data keranjang: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function AddToCart({ productId, variantId, qty }) {
  try {
    if (!productId) {
      throw new Error('productId tidak boleh kosong');
    }

    const body = {
      productId,
      qty,
      ...(variantId && { variantId }),
    };

    const response = await fetch(`${APP_URL}/cart/cart/add`, {
      method: 'POST',
      headers: HEADERS,
      credentials: 'include',
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/cart/cart/add`,
        errorData,
      };

      if (response.status === 400) {
        throw new Error('Permintaan tidak valid: productId atau variantId salah.');
      } else if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 403) {
        throw new Error('Autentikasi gagal: Cookie tidak valid atau tidak ada.');
      } else if (response.status === 500) {
        throw new Error('❌ Kesalahan server: Tidak dapat menambahkan produk ke keranjang.');
      } else {
        throw new Error(`Gagal menambahkan produk ke keranjang: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getProductById(id) {
  try {
    const response = await fetch(`${APP_URL}/product/${id}`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/product/${id}`,
        errorData,
      };

      if (response.status === 404) {
        throw new Error('Produk tidak ditemukan.');
      } else if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 500) {
        throw new Error('❌ Kesalahan server: Tidak dapat mengambil data produk.');
      } else {
        throw new Error(`Gagal mengambil produk dengan ID ${id}: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function DeleteCartItem({ productId, variantId }) {
  try {
    const endpoint = variantId
      ? `${APP_URL}/cart/cart/remove/${productId}?variantId=${variantId}`
      : `${APP_URL}/cart/cart/remove/${productId}`;

    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 403) {
        throw new Error('Autentikasi gagal: Cookie tidak valid atau tidak ada.');
      } else if (response.status === 404) {
        throw new Error('Cart kosong atau item tidak ditemukan.');
      } else if (response.status === 500) {
        throw new Error('❌ Kesalahan server.');
      } else {
        throw new Error(`Gagal menghapus item dari keranjang: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getAllOrders() {
  try {
    const response = await fetch(`${APP_URL}/order/all`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/all`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login untuk melihat daftar pesanan.');
      } else if (response.status === 500) {
        throw new Error('❌ Terjadi kesalahan server.');
      } else {
        throw new Error(`Gagal mengambil daftar pesanan: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    const validOrders = (data.orders || []).filter((order) => {
      const isValid = order.id && Array.isArray(order.order_items) && typeof order.total_price === 'number';
      return isValid;
    });

    return { ...data, orders: validOrders };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getOrderById(id) {
  try {
    const response = await fetch(`${APP_URL}/order/${id}`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/${id}`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login untuk melihat detail pesanan.');
      } else if (response.status === 404) {
        throw new Error('❌ Pesanan tidak ditemukan.');
      } else if (response.status === 500) {
        throw new Error('❌ Terjadi kesalahan server.');
      } else {
        throw new Error(`Gagal mengambil detail pesanan: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    if (!data.order || !data.order.id || !Array.isArray(data.order.order_items)) {
      throw new Error('Data pesanan tidak valid.');
    }

    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function refreshOrderPaymentStatus(id) {
  const response = await fetch(`${APP_URL}/order/orders/${id}/payment-status`, {
    method: 'POST',
    headers: HEADERS,
    credentials: 'include',
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Status pembayaran belum dapat diperiksa.');
  return data;
}

export async function confirmOrderReceipt(id) {
  try {
    const response = await fetch(`${APP_URL}/order/orders/${id}/confirm-receive`, {
      method: 'POST',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/orders/${id}/confirm-receive`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 403) {
        throw new Error('⚠️ Tidak punya akses ke order ini.');
      } else if (response.status === 404) {
        throw new Error('❌ Order tidak ditemukan.');
      } else if (response.status === 400) {
        throw new Error('⚠️ Hanya order yang sedang diantar atau siap diambil yang dapat dikonfirmasi.');
      } else {
        throw new Error('❌ Kesalahan server.');
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function deleteOrder(id) {
  try {
    const response = await fetch(`${APP_URL}/order/orders/${id}`, {
      method: 'DELETE',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/orders/${id}`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login.');
      } else if (response.status === 403) {
        throw new Error('⚠️ Tidak punya akses ke order ini.');
      } else if (response.status === 404) {
        throw new Error('❌ Order tidak ditemukan.');
      } else if (response.status === 400) {
        throw new Error('⚠️ Hanya pesanan yang diterima oleh pembeli yang dapat dihapus.');
      } else {
        throw new Error('❌ Kesalahan server.');
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getAllPendingPayments() {
  try {
    const response = await fetch(`${APP_URL}/order/allpendingpayments`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/allpendingpayments`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login untuk melihat daftar pembayaran tertunda.');
      } else if (response.status === 500) {
        throw new Error('❌ Terjadi kesalahan server.');
      } else {
        throw new Error(`Gagal mengambil daftar pembayaran tertunda: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    const validOrders = (data.data || []).filter((order) => {
      const isValid = order.id && order.status === 'pending' && order.payment_method;
      return isValid;
    });

    return { ...data, data: validOrders };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function submitRating(orderId, ratings, images) {
  try {
    const formData = new FormData();
    formData.append('data', JSON.stringify({ ratings }));
    images.forEach((image, index) => {
      formData.append('images', image, image.name);
    });

    const response = await fetch(`${APP_URL}/rating/${orderId}/rating`, {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY,
        'ngrok-skip-browser-warning': 'true',
      },
      credentials: 'include',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/rating/${orderId}/rating`,
        errorData,
      };

      if (response.status === 400) {
        throw new Error('⚠️ Rating tidak valid atau sudah ada rating untuk item ini.');
      } else if (response.status === 401) {
        throw new Error('❌ Harap login terlebih dahulu.');
      } else if (response.status === 403) {
        throw new Error('⚠️ Anda tidak memiliki akses ke pesanan ini.');
      } else if (response.status === 404) {
        throw new Error('❌ Order tidak ditemukan.');
      } else {
        throw new Error('❌ Kesalahan server.');
      }
    }

    const data = await response.json();
    return data;
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getCanceledOrders() {
  try {
    const response = await fetch(`${APP_URL}/order/canceled`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/canceled`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login untuk melihat daftar pesanan dibatalkan.');
      } else if (response.status === 500) {
        throw new Error('❌ Terjadi kesalahan server.');
      } else {
        throw new Error(`Gagal mengambil daftar pesanan dibatalkan: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    const validOrders = (data.orders || []).filter((order) => {
      const isValid = order.id && order.status === 'dibatalkan' && Array.isArray(order.order_items);
      return isValid;
    });

    return { ...data, orders: validOrders };
  } catch (error) {
    throw new Error(error.message);
  }
}

export async function getReceivedOrders() {
  try {
    const response = await fetch(`${APP_URL}/order/received`, {
      method: 'GET',
      headers: HEADERS,
      credentials: 'include',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorDetails = {
        status: response.status,
        statusText: response.statusText,
        endpoint: `${APP_URL}/order/received`,
        errorData,
      };

      if (response.status === 401) {
        throw new Error('❌ Harus login untuk melihat daftar pesanan diterima.');
      } else if (response.status === 500) {
        throw new Error('❌ Terjadi kesalahan server.');
      } else {
        throw new Error(`Gagal mengambil daftar pesanan diterima: ${response.status} ${response.statusText}`);
      }
    }

    const data = await response.json();
    const validOrders = (data.orders || []).filter((order) => {
      const isValid = order.id && order.status === 'diterima oleh pembeli' && Array.isArray(order.order_items);
      return isValid;
    });

    return { ...data, orders: validOrders };
  } catch (error) {
    throw new Error(error.message);
  }
}
